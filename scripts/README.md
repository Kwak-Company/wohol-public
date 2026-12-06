# 실행 도구

`python scripts/execute.py <phase-name>`은 Phase step을 순서대로 독립 Claude Code CLI 세션(`claude -p`)에서 실행합니다. `--push`는 완료 후 브랜치를 origin에 푸시합니다. Python 3, Git, 로그인된 Claude Code CLI(`claude`)가 필요합니다. 실행기를 Codex에서 Claude Code로 바꾼 이유는 [ADR-016](../docs/개발/adr/0016-step-runner-claude-code.md)에 있습니다.

계획과 인덱스 형식은 [`phases/README.md`](../phases/README.md)를 참고합니다. 실행기는 Claude 응답 대신 `verify` 명령의 종료 코드로 완료를 결정합니다.

Claude Code CLI는 `--output-format stream-json --verbose`, `--permission-mode acceptEdits`와 [`claude-step-settings.json`](claude-step-settings.json)의 권한 목록으로 호출됩니다. 파일 읽기·수정과 `pnpm`·`node`·`git status/diff/log` 같은 명령은 허용하고, `git commit/push/switch/checkout/reset`과 Phase 인덱스 수정은 막습니다. 목록에 없는 명령은 비대화형 실행이라 자동으로 거절됩니다. 필요한 명령이 막히면 이 파일에 추가합니다. 세션은 저장하지 않습니다(`--no-session-persistence`).

검증 실패 시 오류를 포함해 최대 3번 시도하며, 이후 `error`로 기록하고 중단합니다. Claude가 `[HARNESS_BLOCKED] 사유`를 응답하면 `blocked`로 기록합니다. 전체 응답은 무시되는 `stepN-output.txt`에 로컬로 남고, 첫 줄 요약만 인덱스에 기록됩니다.

## 진행 상황 확인

실행 중에는 두 파일을 보면 됩니다. 둘 다 Git이 무시하는 로컬 파일입니다.

- `phases/<phase>/state.json`: 실행기가 상황이 바뀔 때마다 덮어씁니다. 지금 step·시도 번호, `stage`(`agent` 구현 중, `verify` 검증 명령 실행 중, `committing`, `done`, `error`, `blocked`, `phase-completed`), 마지막 도구 사용(`last_action`), 도구 사용 횟수, 지금까지 바뀐 파일, 실행 중인 검증 명령을 적습니다.
- `phases/<phase>/stepN-progress.jsonl`: `claude -p --output-format stream-json`의 이벤트를 한 줄씩 그대로 쌓습니다. 시도마다 새로 씁니다.

## 여러 세션이 함께 쓸 때

실행기는 step마다 바뀐 파일을 모두 커밋합니다. 다른 세션이 같은 폴더에서 브랜치를 바꾸거나 파일을 고치면 그 내용이 섞여 들어갈 수 있습니다. Phase는 `git worktree add ../<폴더> feat-<phase>`로 만든 전용 폴더에서 실행합니다. 실행 중 브랜치가 바뀌면 실행기는 상태 기록과 커밋 없이 멈춥니다.
