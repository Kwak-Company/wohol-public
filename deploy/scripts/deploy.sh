#!/usr/bin/env bash
# 서버에서 실행한다. 서비스 하나만 교체하며 실패하면 이전 이미지로 되돌린다.
#   deploy.sh proxy|db          Compose 서비스를 (재)적용한다. 이미지 인수 없음.
#   deploy.sh api|web <이미지>   ECR 이미지로 교체한다. api는 배포 전에 DB 마이그레이션을 1회 실행한다.
set -euo pipefail

SVC="${1:?usage: deploy.sh <proxy|db|api|web> [image]}"
IMAGE="${2:-}"
REGION="${AWS_REGION:-ap-northeast-2}"
ROOT=/opt/wohol
RELEASE_DIR="$(cd "$(dirname "$0")/.." && pwd)"
COMPOSE="$RELEASE_DIR/$SVC/compose.yml"
STATE="$ROOT/state"
# proxy·db는 설정 파일을 바인드 마운트한다. 오래된 릴리스 폴더를 지워도 재시작이 깨지지 않도록
# 고정 경로(/opt/wohol/stack/<svc>)로 복사해 그곳에서 실행한다. 내용이 같으면 컨테이너는 재생성되지 않는다.
STACK="$ROOT/stack"
HEALTH_TIMEOUT=150

case "$SVC" in
  proxy | db) ;;
  api | web) [[ -n "$IMAGE" ]] || { echo "image is required for $SVC" >&2; exit 2; } ;;
  *) echo "unknown service: $SVC" >&2; exit 2 ;;
esac
[[ -f "$COMPOSE" ]] || { echo "missing $COMPOSE" >&2; exit 2; }

mkdir -p "$STATE"
# 같은 서비스의 중복 배포만 직렬화한다. 다른 서비스와는 병렬로 진행된다.
exec 9>"/var/lock/wohol-deploy-$SVC.lock"
flock -w 600 9 || { echo "another $SVC deploy is running" >&2; exit 1; }

up() { # 이미지, 이 서비스만 재생성
  IMAGE="$1" docker compose -f "$COMPOSE" up -d --wait --wait-timeout "$HEALTH_TIMEOUT" --remove-orphans
}

"$RELEASE_DIR/scripts/render-env.sh"

if [[ "$SVC" == "proxy" || "$SVC" == "db" ]]; then
  mkdir -p "$STACK/$SVC"
  cp -a "$RELEASE_DIR/$SVC/." "$STACK/$SVC/"
  COMPOSE="$STACK/$SVC/compose.yml"
  if [[ "$SVC" == "db" ]]; then
    # 운영자 접속용 포트 게시에 쓰는 네트워크. 이미 있으면 그대로 둔다.
    docker network inspect wohol-dbadmin >/dev/null 2>&1 || docker network create wohol-dbadmin >/dev/null
  fi
  IMAGE=none docker compose -f "$COMPOSE" up -d --wait --wait-timeout "$HEALTH_TIMEOUT"
  if [[ "$SVC" == "db" ]]; then
    bash "$RELEASE_DIR/scripts/db-roles.sh"
  fi
  echo "$SVC deployed"
  exit 0
fi

# SKIP_REGISTRY=1 은 CI가 없는 최초 부트스트랩 배포에서 서버에 이미 있는 로컬 이미지를 쓸 때만 사용한다.
if [[ "${SKIP_REGISTRY:-0}" != "1" ]]; then
  aws ecr get-login-password --region "$REGION" | docker login --username AWS --password-stdin "${IMAGE%%/*}" >/dev/null
  docker pull "$IMAGE"
fi

PREV=""
[[ -f "$STATE/$SVC.image" ]] && PREV="$(cat "$STATE/$SVC.image")"

if [[ "$SVC" == "api" ]]; then
  # DB 마이그레이션은 API 배포에서 한 번만 실행한다. 실패하면 앱 배포를 중단한다.
  echo "running migrations with $IMAGE"
  docker run --rm --network wohol-db --env-file "$ROOT/env/migrate.env" "$IMAGE" node scripts/migrate.cjs
fi

echo "deploying $SVC: $IMAGE (previous: ${PREV:-none})"
if up "$IMAGE"; then
  echo "$IMAGE" >"$STATE/$SVC.image"
  [[ -n "$PREV" && "$PREV" != "$IMAGE" ]] && echo "$PREV" >"$STATE/$SVC.previous-image"
  docker image prune -af --filter "until=72h" >/dev/null || true
  echo "$SVC deployed"
else
  echo "health check failed for $IMAGE" >&2
  docker compose -f "$COMPOSE" logs --tail 40 >&2 || true
  if [[ -n "$PREV" ]]; then
    echo "rolling back to $PREV" >&2
    up "$PREV" || echo "rollback also failed" >&2
  fi
  exit 1
fi
