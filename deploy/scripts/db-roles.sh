#!/usr/bin/env bash
# 운영자 접속용 계정을 만들고 SSM의 비밀번호와 맞춘다. 여러 번 실행해도 안전하다(deploy.sh db 가 호출).
#   wohol_readonly: SELECT 전용. 로컬 DB 도구의 기본 연결
#   wohol_ops:      SELECT/INSERT/UPDATE/DELETE. 가끔 데이터를 고치거나 넣을 때만 사용
# 인증 토큰 해시(auth_refresh_tokens)와 카카오 식별자(user_oauth_accounts)는 두 계정 모두 볼 수 없다.
# 스키마 변경(DDL)은 이 계정들로 하지 않고 마이그레이션(wohol_migrator)으로만 한다.
set -euo pipefail

REGION="${AWS_REGION:-ap-northeast-2}"
PREFIX="${SSM_PREFIX:-/wohol/prod}"
CONTAINER="${PG_CONTAINER:-wohol-db-postgres-1}"

get() {
  aws ssm get-parameter --region "$REGION" --name "$PREFIX/$1" --with-decryption \
    --query Parameter.Value --output text
}

RO_PW="$(get DB_READONLY_PASSWORD)"
OPS_PW="$(get DB_OPS_PASSWORD)"
for v in "$RO_PW" "$OPS_PW"; do
  [[ "$v" =~ ^[A-Za-z0-9]{16,}$ ]] || { echo "DB_READONLY_PASSWORD/DB_OPS_PASSWORD must be alphanumeric, 16+ chars" >&2; exit 1; }
done

docker exec -i "$CONTAINER" psql -v ON_ERROR_STOP=1 -q -U postgres -d wohol \
  -v ro_pw="$RO_PW" -v ops_pw="$OPS_PW" <<'SQL'
SELECT format('CREATE ROLE wohol_readonly LOGIN PASSWORD %L', :'ro_pw')
  WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'wohol_readonly') \gexec
SELECT format('CREATE ROLE wohol_ops LOGIN PASSWORD %L', :'ops_pw')
  WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'wohol_ops') \gexec
SELECT format('ALTER ROLE wohol_readonly PASSWORD %L', :'ro_pw') \gexec
SELECT format('ALTER ROLE wohol_ops PASSWORD %L', :'ops_pw') \gexec

ALTER ROLE wohol_readonly SET default_transaction_read_only = on;
ALTER ROLE wohol_readonly CONNECTION LIMIT 5;
ALTER ROLE wohol_ops CONNECTION LIMIT 5;

GRANT CONNECT ON DATABASE wohol TO wohol_readonly, wohol_ops;
GRANT USAGE ON SCHEMA public TO wohol_readonly, wohol_ops;

GRANT SELECT ON ALL TABLES IN SCHEMA public TO wohol_readonly;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO wohol_ops;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO wohol_ops;

-- 이후 마이그레이션이 만드는 테이블에도 같은 권한을 부여한다.
ALTER DEFAULT PRIVILEGES FOR ROLE wohol_migrator IN SCHEMA public GRANT SELECT ON TABLES TO wohol_readonly;
ALTER DEFAULT PRIVILEGES FOR ROLE wohol_migrator IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO wohol_ops;
ALTER DEFAULT PRIVILEGES FOR ROLE wohol_migrator IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO wohol_ops;

REVOKE ALL ON auth_refresh_tokens, user_oauth_accounts FROM wohol_readonly, wohol_ops;
SQL

echo "operator roles synced (wohol_readonly, wohol_ops)"
