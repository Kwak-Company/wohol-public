# ADR-016: 단계 실행기를 Codex CLI에서 Claude Code CLI로 변경

**상태:** 승인
**날짜:** 2026-12-06

## 맥락

`scripts/execute.py`는 Phase step마다 `codex exec`를 호출하도록 만들어졌다. 운영자의 개발 PC에는 Codex CLI가 없고 Claude Code CLI(`claude`)가 설치돼 있다. 운영자가 실행기를 Claude Code로 돌리기로 했다.

## 결정

- step마다 `claude -p --output-format text --permission-mode acceptEdits --no-session-persistence --settings scripts/claude-step-settings.json`을 새로 호출하고 프롬프트를 표준 입력으로 넘긴다. 표준 출력을 응답으로 쓰고 `stepN-output.txt`에 저장한다.
- 권한은 `scripts/claude-step-settings.json`에 둔다. 파일 읽기·수정, `pnpm`·`npx`·`node`·`python`, 읽기 전용 git 명령을 허용한다. 커밋·푸시·브랜치 변경·리셋과 Phase 인덱스 수정은 거부한다. 커밋과 상태 기록은 계속 실행기가 맡는다.
- 성공 판정(verify 명령 종료 코드), 재시도 3회, `[HARNESS_BLOCKED]` 처리, 커밋 방식은 바꾸지 않는다.
- Claude Code에서도 `/harness`로 계획 스킬을 쓰도록 `.claude/skills/harness/`에 원본을 가리키는 스킬을 둔다.

## 이유와 영향

- 설치된 도구로 바로 실행할 수 있다. 새 비밀 값은 없다(로그인된 `claude` 계정을 쓴다).
- Codex의 `workspace-write` 샌드박스와 달리 Claude Code는 OS 샌드박스가 아니라 도구 권한 목록으로 제한한다. 목록 밖 명령은 비대화형 실행에서 자동 거절된다. `--dangerously-skip-permissions`는 쓰지 않는다.
- 허용 목록이 좁으면 step이 필요한 명령을 못 돌려 실패할 수 있다. 그때는 설정 파일에 명령을 추가한다.
- 2026-12-06: `WebFetch`·`WebSearch`를 허용했다. 출처 확인이 필요한 step(가이드·브리핑)이 웹 도구 권한 거부로 막혔기 때문이다(weekly-briefing step 1). 자동 접속을 막는 사이트(HTTP 403)는 여전히 열리지 않으므로, 그런 step은 막힌 URL을 보고하고 사람이 대화형 세션의 브라우저로 확인한다. 사람 없이 돌아가는 실행기에 사용자 Chrome(Claude in Chrome)은 붙이지 않는다.

## 대안

- **Codex CLI 설치 후 기존 실행기 사용:** 코드 변경이 없지만 별도 도구 설치와 로그인이 필요하다.
- **`--dangerously-skip-permissions`로 모든 권한 허용:** 설정이 단순하지만 저장소 밖 파일과 임의 명령에 제한이 없다.
