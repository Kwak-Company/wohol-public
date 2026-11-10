#!/usr/bin/env bash
# 변경된 파일로 영향받는 서비스를 계산해 GITHUB_OUTPUT 에 기록한다(ADR-006).
#   apps/api/**  -> api            apps/web/**  -> web
#   packages/**, 잠금 파일, 루트 패키지 설정 -> api, web
#   deploy/proxy/** -> proxy       infra/** -> infra      *.md -> 앱 배포 없음
#   예외: apps/web/content/** 는 Markdown이어도 웹 화면 내용이므로 web 이다(ADR-013).
# 사용: detect-changes.sh <base-sha> <head-sha>
set -euo pipefail

BASE="${1:-}"
HEAD="${2:-HEAD}"

if [[ -z "$BASE" || "$BASE" =~ ^0+$ ]] || ! git cat-file -e "$BASE^{commit}" 2>/dev/null; then
  # 기준 커밋을 알 수 없으면(첫 push, 강제 push) 안전하게 앱 전체를 대상으로 한다.
  files=$'apps/api/x\napps/web/x\ndeploy/proxy/x\ninfra/x'
else
  files="$(git diff --name-only "$BASE" "$HEAD")"
fi

api=false web=false proxy=false infra=false
while IFS= read -r f; do
  case "$f" in
    apps/web/content/*) ;;
    *.md | *.MD) continue ;;
  esac
  case "$f" in
    apps/api/*) api=true ;;
    apps/web/*) web=true ;;
    packages/* | pnpm-lock.yaml | pnpm-workspace.yaml | package.json | .nvmrc | .dockerignore)
      api=true
      web=true
      ;;
    deploy/proxy/*) proxy=true ;;
    infra/*) infra=true ;;
  esac
done <<<"$files"

services=()
[[ "$api" == true ]] && services+=('"api"')
[[ "$web" == true ]] && services+=('"web"')
services_json="[$(IFS=,; echo "${services[*]:-}")]"

{
  echo "api=$api"
  echo "web=$web"
  echo "proxy=$proxy"
  echo "infra=$infra"
  echo "services=$services_json"
} | tee -a "${GITHUB_OUTPUT:-/dev/stdout}"
