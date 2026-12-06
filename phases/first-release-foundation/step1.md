# Step 1 — kakao-jwt-auth

상세 구현 계약: `docs/개발/backend/API_AND_DATA_CONTRACT.md`의 인증 경로·쿠키·CSRF·refresh family·성별 NULL 규칙을 따른다. 회원은 `users`, 카카오 연결은 `user_oauth_accounts`, 갱신 토큰 해시는 `auth_refresh_tokens`, 자기 정보 경로는 `/api/v1/users/me`로 명명한다. 기존 아래의 "API 계약을 기록" 지시는 이 문서 검토·구현으로 충족한다.

## 읽을 자료

Step 0 결과, `docs/기획/PRD.md`, `docs/개발/adr/0004-kakao-jwt-auth.md`, `apps/api/AGENTS.md`, `docs/개발/backend/README.md`.

## 작업

NestJS에 카카오 인가 코드 교환과 사용자 식별, 첫 로그인 시 트랜잭션 회원 생성, 자체 액세스 JWT(30분) 및 갱신 토큰 회전·해시 저장·폐기를 구현한다. 카카오 동의항목 권한이 있고 성별 값이 제공되면 저장하되, 값이 없어도 가입을 완료하고 별도 입력을 요구하지 않는다. 쿠키는 실제 배포 도메인에 맞춰 HttpOnly/Secure/SameSite 및 CSRF 보호를 검증한다. 공개 조회는 익명 허용, 자기 사례 쓰기는 인증 필수로 만든다. API 계약과 오류 응답을 `docs/개발/backend/`에 기록한다. 카카오 비밀 값은 `.env.local` 등 무시되는 로컬 환경 또는 배포 비밀 저장소에만 둔다.

## 완료 조건

API 테스트에서 로그인 콜백 실패, 성별 제공·미제공 시 가입, 30분 만료, 갱신 토큰 재사용 거부와 로그아웃을 확인한다. 타인 사례 수정 거부는 사례 경로가 생기는 Step 2에서 검증한다. API 빌드가 통과한다.
