# 아키텍처

## 저장소 경계

`pnpm` workspace 하나에 `apps/web`(Next.js)과 `apps/api`(NestJS)를 둡니다. NestJS는 `apps/api` 안의 독립 앱으로 관리합니다. 공통 코드가 실제로 필요해지면 `packages/`를 추가합니다.

## 예정된 요청 흐름

사용자 → 공개 HTTPS 프록시의 `/api` 경로 → `apps/api` → PostgreSQL이며, 웹 페이지는 `apps/web`이 제공한다. 카카오 로그인과 JWT 쿠키는 `docs/개발/adr/0004-kakao-jwt-auth.md`, 사례·TXT 주입은 `docs/개발/adr/0005-case-import.md`와 `docs/개발/backend/API_AND_DATA_CONTRACT.md`를 따릅니다.

## 문서 경계

- `PRD.md`: 사용자와 제품 범위
- `frontend/`: 화면·탐색·검색 노출 관련 설계
- `backend/`: API·도메인·데이터 관련 설계
- `adr/`: 변경 비용이 큰 기술 선택과 이유
- `phases/`: 특정 요구사항의 실행 단계와 결과

## 배포 원칙

한 저장소에서 web과 api를 별도 서비스로 빌드·배포합니다. 첫 배포는 단일 EC2와 서비스별 Docker Compose 프로젝트, `main` 변경 감지 후 웹·API 병렬 배포를 기준으로 합니다. 백업·배포는 `docs/개발/adr/0006-backup-deployment.md`, EC2 접근은 `docs/개발/operations/EC2_SECURITY.md`를 따릅니다. 환경 변수 이름은 서비스 구현 시 확정합니다.
