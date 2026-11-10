#!/usr/bin/env bash
# 스크립트 파일을 SSM Run Command로 대상 인스턴스에서 실행하고 끝날 때까지 기다린다.
# 실패하면 서버 출력과 함께 종료 코드 1을 반환한다.
# 사용: ssm-run.sh <instance-id> <script-file> <comment> [timeout-seconds]
set -euo pipefail

INSTANCE_ID="${1:?instance id}"
SCRIPT_FILE="${2:?script file}"
COMMENT="${3:?comment}"
TIMEOUT="${4:-900}"
REGION="${AWS_REGION:-ap-northeast-2}"

params="$(mktemp)"
jq -n --rawfile cmd "$SCRIPT_FILE" --arg timeout "$TIMEOUT" \
  '{commands: [$cmd], executionTimeout: [$timeout]}' >"$params"

command_id="$(aws ssm send-command \
  --region "$REGION" \
  --instance-ids "$INSTANCE_ID" \
  --document-name AWS-RunShellScript \
  --comment "${COMMENT:0:100}" \
  --timeout-seconds 60 \
  --parameters "file://$params" \
  --query 'Command.CommandId' --output text)"
echo "SSM command: $command_id"

deadline=$((SECONDS + TIMEOUT + 60))
status=Pending
while ((SECONDS < deadline)); do
  sleep 10
  status="$(aws ssm get-command-invocation --region "$REGION" --command-id "$command_id" \
    --instance-id "$INSTANCE_ID" --query 'Status' --output text 2>/dev/null || echo Pending)"
  case "$status" in
    Success | Failed | Cancelled | TimedOut | Cancelling) break ;;
  esac
done

echo "----- status: $status -----"
aws ssm get-command-invocation --region "$REGION" --command-id "$command_id" --instance-id "$INSTANCE_ID" \
  --query '[StandardOutputContent, StandardErrorContent]' --output text || true

[[ "$status" == "Success" ]]
