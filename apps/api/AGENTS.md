# API 작업 지침

## 시작할 때

- 제품 범위는 `docs/기획/PRD.md`, 저장소 경계는 `docs/개발/ARCHITECTURE.md`, 현재 API 계약은 `docs/개발/backend/API_AND_DATA_CONTRACT.md`에서 확인한다. 구현상 예외와 구조는 `docs/개발/backend/IMPLEMENTATION_NOTES.md`, 실행 방법은 `apps/api/README.md`를 읽는다.
- 인증, 사례·TXT 주입, DB, 배포 결정을 바꿀 때는 관련 `docs/개발/adr/`을 먼저 확인하고 결정 변경의 이유와 영향을 기록한다. 계약을 변경하면 API 코드와 `packages/contracts/`, 관련 문서를 함께 갱신한다.

## 코드 경계

- NestJS 도메인 모듈은 `src/auth`, `src/users`, `src/cases`, `src/status`, `src/imports`, `src/feedback`, `src/guides`, `src/second-visa-calculator`, `src/health`를 확인한다. 컨트롤러는 HTTP 요청·응답, 서비스는 도메인 규칙과 흐름, 저장소는 DB 조회와 트랜잭션을 담당한다. 한 가지 PostgreSQL 구현만 있는 저장소에는 별도 인터페이스와 주입 토큰을 추가하지 않는다.
- 공통 API·쿠키 경로는 `packages/contracts/src/index.ts`의 상수를 사용한다. HTTP 경로는 `/api/v1` 아래에 두고 성공·오류 본문, 204와 리다이렉트 예외는 API 계약을 따른다.
- DTO 타입은 런타임 검증을 대체하지 않는다. 알 수 없는 필드, 날짜, 상태, 권한과 버전을 실제 요청에서 검증한다. 회원 사례 응답은 허용된 필드만 명시적으로 매핑하고 소유자 ID·입력 출처·TXT 참조를 공개하지 않는다.
- 날짜 컬럼 `*_on`은 `YYYY-MM-DD` 달력 날짜, 시각 `*_at`은 UTC 타임스탬프다. 한국의 오늘은 `Asia/Seoul`로 계산한다. `pg`의 PostgreSQL `date` 문자열 파서와 120일 대기 유효 규칙을 유지한다.

## 데이터와 보안

- DB 모델과 마이그레이션은 `prisma/schema.prisma`, `prisma/migrations/`에서 관리한다. 단순 회원 조회는 Prisma Client, 행 잠금·집계·TXT 확정은 `pg` SQL을 사용한다. SQL 입력은 파라미터로 전달하고 스키마의 `CHECK` 제약과 앱 검증을 함께 유지한다.
- 마이그레이션은 DDL 권한 계정, API는 런타임 계정으로 실행한다. 기존 DB의 기준 마이그레이션 연결 절차와 변경 SQL 검토는 `apps/api/README.md`를 따른다.
- 회원 쓰기에는 카카오 세션·CSRF·소유권·차수별 한 건·버전 충돌 규칙을 적용한다. TXT CLI는 검수된 JSONL의 `preview`와 명시적 `confirm`만 처리하고, 확정 트랜잭션 전에 파일 해시·방별 체크포인트·갱신 대상 버전을 다시 확인한다. 원본 TXT·닉네임·카카오 토큰·비밀 값을 DB나 저장소에 기록하지 않는다.
- 공개 현황은 회원과 TXT 사례를 같은 규칙으로 집계한다. 철회 사례와 120일이 지난 미확인 대기는 제외하되 기록은 보존한다.

## 검증

- 변경 범위에 맞춰 루트에서 `pnpm lint`와 `pnpm build`를 실행한다. 응답만 바뀌면 `pnpm --filter api test:unit`을, DB·인증·사례·현황·TXT 동작이 바뀌면 전용 테스트 PostgreSQL에 마이그레이션을 적용한 뒤 `pnpm --filter api test`를 실행한다. 통합 테스트는 대상 DB의 앱 테이블을 초기화하므로 테스트 DB 연결을 먼저 확인한다.
- 문서나 Phase의 완료 상태에는 실제 실행한 명령과 종료 코드를 기록한다. 실행하지 못한 검증은 통과로 표시하지 않는다.
