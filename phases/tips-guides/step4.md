# Step 4 — guide-comments

## 읽을 자료

`docs/기획/proposals/PRD-tips-guides.md`의 G6, `docs/개발/adr/0015-guide-views-and-comments.md`, `docs/개발/adr/0011-admin-api.md`, `apps/api/AGENTS.md`, `apps/api/src/feedback/`(로그인 회원 쓰기 예시), Step 3 결과.

## 작업

1. Prisma 모델과 마이그레이션으로 `guide_comments`를 만든다. 본문 1~1,000자 `CHECK`, `(guide_slug, created_at)` 색인.
2. API
   - `GET /api/v1/guides/{slug}/comments`: 누구나. 최신순 또는 작성순 페이지 조회. 숨긴 댓글·탈퇴 회원 댓글은 본문·닉네임 없이 상태만 준다. 회원 삭제 댓글은 빠진다. 내 댓글 여부(`mine`)를 준다.
   - `POST /api/v1/guides/{slug}/comments`: 로그인·CSRF·속도 제한. 닉네임 없으면 409.
   - `DELETE /api/v1/guides/{slug}/comments/{id}`: 본인만.
   - `GET/POST /api/v1/admin/guide-comments`: 최근 댓글 목록, 숨김·숨김 해제(ADR-011 권한).
3. `packages/contracts`와 API 계약 문서를 갱신한다.
4. 웹
   - 상세 하단 댓글 영역: 목록, 입력창(로그인 안 했으면 로그인 버튼, 닉네임 없으면 마이페이지 안내), 글자 수, 내 댓글 삭제.
   - 본문은 평문으로 표시한다(줄바꿈만 유지).
   - `/admin`에 최근 댓글과 숨김 버튼을 추가한다.
5. 개인정보처리방침에 댓글 항목, 보관·삭제 방식, 탈퇴 시 처리를 추가한다.
6. 테스트: 비로그인 작성 401, 닉네임 없음 409, 1,001자 400, 남의 댓글 삭제 403, 숨김 댓글 응답에 본문 없음, 탈퇴 회원 댓글 응답에 닉네임 없음.

## 완료 조건

- 루트 `pnpm lint`, `pnpm build`가 종료 코드 0이다.
- 테스트 PostgreSQL에 마이그레이션을 적용한 뒤 `pnpm --filter api test`가 종료 코드 0이다. 테스트 DB를 쓸 수 없으면 통과로 적지 않고 `[HARNESS_BLOCKED]`로 반환한다.
- 모바일(700px 이하)과 데스크톱에서 댓글 영역을 확인한다.
