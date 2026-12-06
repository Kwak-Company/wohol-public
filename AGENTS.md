# Codex 프로젝트 지침

- 제품 범위는 `docs/기획/PRD.md`, 저장소 경계는 `docs/개발/ARCHITECTURE.md`에서 확인한다. 확정되지 않은 기능을 임의로 추가하지 않는다.
- 비자 규칙·정책·세금 기준처럼 외부 사실에 기대는 기능은 근거 링크와 확인일을 `docs/sources/`에 기록하고, 문서와 규칙 데이터에서 그 출처를 가리킨다. 사용자 화면에도 근거 링크와 확인일을 보여준다. 형식은 `docs/sources/README.md`를 따른다.
- 기술 선택을 바꾸기 전에 관련 `docs/개발/adr/` 기록을 확인하고 변경 이유와 영향을 기록한다.
- `apps/web/` 작업에는 `apps/web/AGENTS.md`와 `docs/개발/frontend/`를, `apps/api/` 작업에는 `apps/api/AGENTS.md`와 `docs/개발/backend/`를 함께 읽는다.
- 변경한 기능에 필요한 테스트와 빌드를 실행하고 실제 결과를 보고한다.
- 비밀 값은 저장소에 기록하지 않는다. 로컬 값은 무시되는 `.env.local`에 두고, 공유 가능한 예시는 `.env.example`에 둔다.
- `phases/`의 성공 상태는 실제 검증 명령의 종료 상태를 확인한 뒤 기록한다.
- 커밋할 때 `docs/개발/COMMIT_CONVENTION.md`의 `[AREA] type: 한글 요약` 형식을 따른다.
- 새 요구사항의 Phase 계획과 실행 흐름은 `.agents/skills/harness/SKILL.md`를 참고한다. Claude Code에서는 `/harness`, Codex에서는 `$harness`로 호출할 수 있다. 단계 실행기 `scripts/execute.py`는 Claude Code CLI를 쓴다(ADR-016).
