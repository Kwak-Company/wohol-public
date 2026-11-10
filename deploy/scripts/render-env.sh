#!/usr/bin/env bash
# SSM Parameter Store(/wohol/prod)의 값을 서버의 권한 600 환경 파일로 만든다.
# 값은 명령 인수나 로그에 출력하지 않는다. 배포마다 실행되므로 SSM 값을 바꾼 뒤 재배포하면 반영된다.
set -euo pipefail
umask 077

REGION="${AWS_REGION:-ap-northeast-2}"
PREFIX="${SSM_PREFIX:-/wohol/prod}"
ENV_DIR="${ENV_DIR:-/opt/wohol/env}"
DB_NAME=wohol

mkdir -p "$ENV_DIR"

declare -A P
while IFS=$'\t' read -r name value; do
  P["${name##*/}"]="$value"
done < <(aws ssm get-parameters-by-path --region "$REGION" --path "$PREFIX" --with-decryption \
  --query 'Parameters[].[Name,Value]' --output text)

for key in POSTGRES_PASSWORD DB_APP_PASSWORD DB_MIGRATOR_PASSWORD JWT_SECRET \
  KAKAO_CLIENT_ID PUBLIC_ORIGIN KAKAO_REDIRECT_URI; do
  [[ -n "${P[$key]:-}" ]] || { echo "missing SSM parameter: $PREFIX/$key" >&2; exit 1; }
done

# DB 비밀번호는 16진수로 생성하므로 URL 인코딩이 필요 없다.
for key in POSTGRES_PASSWORD DB_APP_PASSWORD DB_MIGRATOR_PASSWORD; do
  [[ "${P[$key]}" =~ ^[A-Za-z0-9]+$ ]] || { echo "$key must be alphanumeric" >&2; exit 1; }
done

write_env() { # 대상 파일, 내용은 stdin
  local target="$ENV_DIR/$1" tmp
  tmp="$(mktemp "$ENV_DIR/.tmp.XXXXXX")"
  cat >"$tmp"
  chmod 600 "$tmp"
  mv -f "$tmp" "$target"
}

write_env db.env <<EOF
POSTGRES_USER=postgres
POSTGRES_DB=$DB_NAME
POSTGRES_PASSWORD=${P[POSTGRES_PASSWORD]}
DB_APP_PASSWORD=${P[DB_APP_PASSWORD]}
DB_MIGRATOR_PASSWORD=${P[DB_MIGRATOR_PASSWORD]}
EOF

write_env api.env <<EOF
NODE_ENV=production
PORT=3001
DATABASE_URL=postgresql://wohol_app:${P[DB_APP_PASSWORD]}@postgres:5432/$DB_NAME
JWT_SECRET=${P[JWT_SECRET]}
KAKAO_CLIENT_ID=${P[KAKAO_CLIENT_ID]}
KAKAO_CLIENT_SECRET=${P[KAKAO_CLIENT_SECRET]:-}
KAKAO_REDIRECT_URI=${P[KAKAO_REDIRECT_URI]}
PUBLIC_ORIGIN=${P[PUBLIC_ORIGIN]}
EOF

# 마이그레이션 전용(DDL 권한). 배포 중 일회성 컨테이너에서만 쓰고 API에는 주지 않는다.
write_env migrate.env <<EOF
DATABASE_URL=postgresql://wohol_migrator:${P[DB_MIGRATOR_PASSWORD]}@postgres:5432/$DB_NAME
EOF

write_env web.env <<EOF
NODE_ENV=production
PORT=3000
HOSTNAME=0.0.0.0
API_INTERNAL_ORIGIN=http://api:3001
EOF

echo "env files rendered in $ENV_DIR"
