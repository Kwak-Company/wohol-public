# Step 2 — calculator-record-api

## 읽을 자료

`docs/기획/proposals/PRD-second-visa-calculator.md`의 F5, 6.5. `apps/api/AGENTS.md`, `docs/개발/backend/API_AND_DATA_CONTRACT.md`, `docs/개발/backend/IMPLEMENTATION_NOTES.md`, `docs/개발/adr/0007-prisma-schema.md`, `docs/개발/adr/0004-kakao-jwt-auth.md`, `packages/contracts/src/index.ts`. 기존 회원 탈퇴 흐름(`apps/api/src/users/`, `apps/web/app/account/withdraw/`). Step 1의 localStorage 저장 형식.

## 작업

1. Prisma 모델과 마이그레이션으로 회원당 1행인 계산기 기록 표를 만든다.
   - 열: 회원 ID(고유, 회원 삭제 시 함께 삭제), 형식 버전, 입력값 JSON(목표 차수, 비자 만료일, 근무 기간 목록), 행 버전(충돌 확인용), 생성·수정 시각
   - 계산 결과는 저장하지 않는다.
2. API 모듈을 만든다. 모두 로그인 회원 전용이고 기존 회원 쓰기 규칙(카카오 세션, CSRF, 소유권, 버전 충돌)을 따른다.
   - 내 기록 조회: 없으면 비어 있음을 알린다.
   - 내 기록 저장(만들기·덮어쓰기): 행 버전이 맞지 않으면 충돌 응답
   - 내 기록 삭제
   - 입력값을 실제로 검증한다: 알 수 없는 필드 거부, 날짜 `YYYY-MM-DD`, 우편번호 4자리, 업종은 10개 중 하나, 일한 날 수·풀타임 주 근무일 범위, 근무 기간 개수 상한, 본문 크기 상한
3. 회원 탈퇴 시 계산기 기록도 삭제되는지 확인한다(외래 키 삭제 연쇄 또는 탈퇴 서비스에서 삭제).
4. `packages/contracts`에 경로와 요청·응답 타입을 추가하고 `docs/개발/backend/API_AND_DATA_CONTRACT.md`를 갱신한다.
5. 테스트: 비로그인 401, 저장 후 조회, 덮어쓰기, 오래된 버전으로 저장 시 충돌, 삭제, 잘못된 입력 400, 다른 회원 기록 접근 불가, 탈퇴 후 기록 삭제.

## 완료 조건

- 루트 `pnpm lint`, `pnpm build`가 종료 코드 0이다.
- 테스트 PostgreSQL에 마이그레이션을 적용한 뒤 `pnpm --filter api test`가 종료 코드 0이다. 테스트 DB를 쓸 수 없으면 통과로 적지 않고 `[HARNESS_BLOCKED]`로 반환한다.
