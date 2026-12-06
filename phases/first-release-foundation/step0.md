# Step 0 — workspace-app-setup

## 읽을 자료

`docs/기획/PRD.md`, `docs/개발/ARCHITECTURE.md`, `docs/개발/adr/0001-frontend-framework.md`, `docs/개발/adr/0002-relational-database.md`, `apps/web/AGENTS.md`, `apps/api/AGENTS.md`, `docs/개발/frontend/UI_GUIDE.md`, `docs/개발/backend/README.md`.

## 작업

현재 README만 있는 `apps/web`와 `apps/api`를 pnpm workspace의 Next.js App Router 및 NestJS 앱으로 설정한다. 패키지 이름을 각각 `web`, `api`로 하고 두 앱에 실제 `build` 명령, API에 `test` 명령을 둔다. `.env.example`에는 이름과 설명만 넣고 비밀 값은 넣지 않는다. 초기 공개 웹 페이지는 PRD 문구와 UI 가이드를 따라 HTML에 현황 자리와 표본 한계 안내를 제공하되, 가짜 통계 숫자를 표시하지 않는다. API에는 health 경로를 둔다.

## 완료 조건

`pnpm --filter web build`와 `pnpm --filter api build`가 종료 코드 0으로 끝나고, 비밀 값이 저장소에 없다.
