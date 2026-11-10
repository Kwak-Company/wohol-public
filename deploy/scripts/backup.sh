#!/usr/bin/env bash
# PostgreSQL 논리 백업을 S3로 스트리밍하고, 업로드와 아카이브 읽기 가능 여부를 확인한다(ADR-006).
# S3 수명 주기가 3일 뒤 자동 삭제한다. 실패하면 불완전한 객체를 지우고 종료 코드 1을 반환한다.
set -euo pipefail

REGION="${AWS_REGION:-ap-northeast-2}"
BUCKET="${BACKUP_BUCKET:-wohol-db-backups}"
CONTAINER="${PG_CONTAINER:-wohol-db-postgres-1}"
KEY="postgres/wohol-$(date -u +%Y%m%dT%H%M%SZ).dump"

cleanup_on_failure() {
  echo "backup failed, removing incomplete object $KEY" >&2
  aws s3 rm "s3://$BUCKET/$KEY" --region "$REGION" >/dev/null 2>&1 || true
}
trap cleanup_on_failure ERR

docker exec "$CONTAINER" pg_dump -U postgres -d wohol -Fc |
  aws s3 cp - "s3://$BUCKET/$KEY" --region "$REGION" --sse AES256

SIZE="$(aws s3api head-object --bucket "$BUCKET" --key "$KEY" --region "$REGION" --query ContentLength --output text)"
[[ "$SIZE" -gt 1024 ]] || { echo "backup too small: $SIZE bytes" >&2; false; }

# 다시 내려받아 아카이브 목차를 읽을 수 있는지 확인한다(손상·잘림 감지).
aws s3 cp "s3://$BUCKET/$KEY" - --region "$REGION" | docker exec -i "$CONTAINER" pg_restore -l >/dev/null

echo "backup ok: s3://$BUCKET/$KEY ($SIZE bytes)"
