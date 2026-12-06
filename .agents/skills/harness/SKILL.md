---
name: harness
description: Use when starting or continuing a requirement in this repository through the docs, phase plan, Claude Code step execution, and verification workflow.
---

# 워홀닷컴 하네스

이 스킬은 새 요구사항마다 사용한다. 프로젝트를 한 번 초기화하는 명령이 아니다. 현재 저장소의 `AGENTS.md`와 관련 앱의 `AGENTS.md`를 따른다.

1. `docs/기획/PRD.md`, `docs/개발/ARCHITECTURE.md`, 관련 ADR 및 FE/BE 문서를 읽고 요구사항과 현재 코드를 확인한다. 미결정 사항은 사용자와 논의한다.
2. 구현 범위를 검증 가능한 작은 step으로 나눈다. 각 step은 독립 Claude Code 세션이 읽어도 실행할 수 있게 관련 파일, 작업, 제약, 완료 조건을 `phases/<phase>/stepN.md`에 쓴다. 사용자와 계획을 조율한다.
3. `phases/index.json`과 `phases/<phase>/index.json`을 [스키마](../../../phases/README.md)에 맞게 작성한다. 각 step의 `verify`는 실제 실행할 명령을 인수 배열로 기록한다. 앱의 스크립트가 아직 없다면 이를 통과 기준으로 꾸며내지 말고 먼저 앱 설정 step을 둔다.
4. 사용자가 실행을 요청하면 `python scripts/execute.py <phase>`를 실행한다. 선택적으로 `--push`를 붙일 수 있다. 실행기는 step마다 Claude Code CLI(`claude -p`)를 새로 호출하고, 검증 명령의 종료 코드로 성공을 판정하며, 상태와 커밋을 기록한다.
5. 실행 결과, 실패 또는 차단 사유, 실제 검증 결과를 사용자에게 보고한다. `error`/`blocked` 단계는 원인을 해결한 후 상태를 `pending`으로 돌리고 다시 실행한다.

단순한 질문에는 필요한 설명만 한다. Phase 파일이나 실행이 불필요한 작업에는 이 절차를 강제하지 않는다.
