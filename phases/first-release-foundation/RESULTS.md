# 첫 공개 버전 앱 코드 실행 결과

2026-09-26에 Step 0 → 1 → 2 → 3 순서로 구현하고 검증했다. `scripts/execute.py`는 미커밋 변경이 없는 작업 트리를 요구하고 단계별 새 Codex 세션·커밋을 실행한다. 시작 시 사용자 미추적 `.idea/`, `docs/기획/research/`가 있었으므로 이를 보존하고 현재 세션에서 단계 순서대로 수동 실행했다. 두 경로는 변경하지 않았다.

| 단계 | 검증 | 실제 결과 |
| --- | --- | --- |
| 0 앱 설정 | `pnpm --filter web build`, `pnpm --filter api build` | 각각 종료 코드 0 |
| 1 카카오 인증 | `pnpm --filter api test`, `pnpm --filter api build` | 각각 종료 코드 0. 모의 카카오 코드 교환·성별 저장/NULL·콜백 실패·30분 JWT·갱신 재사용 거부·로그아웃 검증 |
| 2 사례·공개 현황 | `pnpm --filter api test`, `pnpm --filter api build`, `pnpm --filter web build` | 각각 종료 코드 0. 실제 PostgreSQL에서 회원 권한, 차수 87/88·178/179일 경계, 승인일, 120/121일 대기, 즉시 집계, 철회 이력 및 재등록 검증 |
| 3 TXT 주입 | `pnpm --filter api test`, `pnpm --filter api build` | 각각 종료 코드 0. 미리보기·멱등 확정·대기→승인·보류·회원 대상 변경 거부와 트랜잭션 롤백 검증 |

테스트 DB는 WSL의 로컬 PostgreSQL 18 전용 `wh_test` 데이터베이스였다. 네 SQL 마이그레이션을 순서대로 적용했고 모두 종료 코드 0이었다. API HTTP 스모크 테스트에서 `health`와 익명 `status`는 200, 비로그인 `cases/mine`은 401이었다. 실제 카카오 서비스와의 외부 통신은 자격 증명 없이 모의 응답으로 검증했다.

`Downloads`의 실제 동일 톡방 누적 TXT 3개를 파싱한 메시지 수는 3,522 → 3,633 → 4,719건이었다. 새 메시지는 각각 111건, 1,086건이며 닉네임을 제외한 정규화 접두열 해시는 두 비교 모두 일치했다. 다른 톡방 표본은 1,070건으로 별도 파싱했다. 실제 원문·닉네임은 저장소나 DB에 넣지 않았다.

Step 4·5는 이번 요청의 앱 코드 범위 밖이며 `pending`으로 유지했다. AWS 리소스·비밀 값은 생성하거나 기록하지 않았다. 운영 도메인, 카카오 앱 자격 증명, HTTPS 프록시 및 배포는 연결 후 실환경 검증이 필요하다.

## 구조·경로·린트 보완 검증 (2026-09-26)

API를 도메인별 Nest 모듈과 controller/service/repository로 분리하고 저장소 주입 토큰을 적용했다. API·웹 경로와 쿠키 경로를 `@whol/contracts` 상수로 공유했다. ESLint flat config와 TypeScript 권장 규칙을 API·웹·공통 패키지에 적용했다. `pnpm build` 종료 코드 0, `pnpm lint` 종료 코드 0, 로컬 PostgreSQL `wh_test`에 대해 `pnpm --filter api test` 종료 코드 0(1/1 테스트 통과)을 확인했다.

마지막 테스트 반복 중 WSL PostgreSQL 서비스가 중지돼 `ECONNREFUSED`가 1회 발생했다. 서비스를 실행한 상태에서 같은 명령을 재실행해 종료 코드 0과 1/1 통과를 확인했다.

## 코드 스타일 보완 검증 (2026-09-26)

기존 ESLint 설정은 들여쓰기와 줄바꿈을 검사하지 않아 한 줄에 붙은 TypeScript도 통과했다. Prettier(들여쓰기 2칸, 작은따옴표, 줄 너비 100)를 도입하고 API·웹·공통 계약 코드를 포맷했다. 루트 `pnpm lint`가 ESLint와 `prettier --check`를 모두 실행하도록 수정했다. ESLint에는 `eqeqeq`, `no-var`, `prefer-const`를 추가했다. 포맷 후 `pnpm lint`, `pnpm build`, PostgreSQL 통합 테스트 `pnpm --filter api test`가 모두 종료 코드 0이었다. Airbnb 설정 패키지는 현재 ESLint 9와 peer dependency 범위가 맞지 않아 직접 사용하지 않았다.

## 도메인 모듈 구조 정리 (2026-09-26)

NestJS 공식 스타터·인증 문서와 RealWorld 예시, Next.js 공식 App Router 구조를 확인했다. `users`를 `auth`와 분리하고 단일 구현 저장소의 인터페이스·Symbol 주입 토큰을 제거했다. `pnpm lint`, `pnpm build`, Nest application context 생성, PostgreSQL 통합 테스트(1/1) 모두 종료 코드 0이었다.

## 엔티티·DTO 경계 보완 (2026-09-26)

`visa_cases`·`users` DB 행 타입과 인증·사례·현황 요청/응답 DTO를 추가했다. 회원 사례 응답은 명시적 필드 매핑으로 변경하고 내부 출처·소유자 ID가 없음을 통합 테스트에서 확인했다. 수동 런타임 입력 검증은 유지했다. `pnpm lint`, 전체 `pnpm build`, 수정 후 `pnpm --filter api build`와 PostgreSQL 통합 테스트(1/1)가 모두 종료 코드 0이었다.

## 도메인 값·날짜 타입 정리 (2026-09-26)

`member`/`txt` 등 반복 도메인 리터럴을 `as const`로 모으고 API/웹의 사례 상태를 공유했다. `*_on`과 `*_at`에 각각 `CalendarDate`와 `DateTime` 의미 타입을 적용했다. `pnpm lint`, `pnpm build`, PostgreSQL 통합 테스트(1/1) 모두 종료 코드 0이었다.
