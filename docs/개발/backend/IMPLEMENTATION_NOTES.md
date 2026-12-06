# 첫 공개 버전 구현 메모

DB 모델은 `apps/api/prisma/schema.prisma`, 변경 이력은 `apps/api/prisma/migrations/`에 둡니다. 기준 마이그레이션에는 기존 SQL 네 단계의 제약과 인덱스를 보존했습니다. `pnpm --filter api migrate`는 빈 DB에는 기준 마이그레이션을 적용하고, 기존 DB에는 `schema_migrations` 네 단계 완료를 확인한 뒤 기준 마이그레이션을 적용 완료로 등록합니다. 애플리케이션 코드는 런타임 계정으로 실행하고, DDL 권한은 마이그레이션 실행에만 제공합니다.

날짜는 PostgreSQL `date`와 `YYYY-MM-DD` 문자열로 다룹니다. `pg` 기본 `Date` 변환의 시간대 이동을 막기 위해 OID 1082 파서를 문자열로 설정했습니다. 한국의 오늘 날짜는 API와 CLI에서 `Asia/Seoul`로 계산합니다.

회원 쓰기 API는 같은 회원의 사례 변경을 직렬화하고 차수 간 상태·날짜를 다시 검사합니다. 회원 철회는 `deleted_at`을 기록하고 이벤트를 남깁니다. 공개 현황은 원본을 매번 조회해 저장 직후 반영하며, 출처 필터를 사용하지 않습니다. 공개 응답에는 출처·회원 ID·TXT 참조를 내보내지 않습니다.

TXT CLI의 입력과 오류 규칙은 `API_AND_DATA_CONTRACT.md`를 따릅니다. 미리보기 배치와 후보는 DB에 저장되고, 확정 전 공개 사례에는 반영되지 않습니다. 확정은 같은 방의 마지막 체크포인트, 파일 해시, 갱신 대상의 TXT 출처와 버전을 재검사합니다. 자동 신원 연결은 없습니다.

## 코드 경계와 공통 상수

`apps/api/src/`는 `auth`, `users`, `cases`, `status`, `imports`, `health` 도메인 모듈로 나뉩니다. HTTP 컨트롤러는 요청·응답을 처리하고, 서비스는 규칙과 흐름을 담당하며, PostgreSQL 쿼리와 트랜잭션은 저장소 구현에 둡니다. 서비스는 현재 한 가지 PostgreSQL 구현만 있는 저장소 클래스를 직접 주입받습니다. 별도 구현이나 대체가 실제로 필요해지기 전에는 저장소 인터페이스·주입 토큰을 두지 않습니다. `cases`의 트랜잭션 전용 클래스는 같은 소유자의 사례 변경을 한 DB 트랜잭션으로 묶기 위해 유지합니다.

API 상대 경로와 브라우저 URL, 인증 쿠키 경로는 `packages/contracts/src/index.ts`의 `API_PATHS`, `API_URLS`, `API_COOKIE_PATHS`를 사용합니다. 문자열 상태값은 도메인별 `as const` 객체를 사용하고, 계약에 명시된 `VisaStage`는 enum으로 유지합니다. 공통 패키지 빌드가 선행되도록 루트에서 `pnpm build`를 실행합니다.

## 모듈 구조 재검토

NestJS 공식 인증 예시처럼 로그인(`auth`)과 회원 조회·저장(`users`)를 별도 모듈로 둡니다. 인증은 카카오 코드 교환·세션 쿠키·CSRF를 담당하고, 회원 모듈은 선택적 성별과 카카오 계정 연결을 담당합니다. 공개 참고: [NestJS 공식 스타터](https://github.com/nestjs/typescript-starter), [NestJS 인증 예시](https://docs.nestjs.com/security/authentication), [NestJS RealWorld 예시](https://github.com/lujakob/nestjs-realworld-example-app). RealWorld 예시는 오래된 TypeORM/MySQL 설정이므로 폴더 경계만 참고했습니다. Next.js는 [공식 App Router 구조](https://nextjs.org/docs/app/getting-started/project-structure)에 따라 `app/`의 경로 파일을 유지합니다. 모듈당 정확히 한 파일씩 강제하지 않고 역할이 실제로 다른 경우에만 보조 파일을 둡니다.

## 엔티티와 DTO

Prisma 모델은 모든 테이블의 컬럼·관계·인덱스를 표현하고 빌드 시 클라이언트 타입을 생성합니다. PostgreSQL의 복잡한 `CHECK`는 기준 마이그레이션 SQL에 보존합니다. 단순 회원 조회는 Prisma Client를 사용하고, 행 잠금·집계·TXT 확정은 검증된 `pg` SQL을 유지합니다. `cases/entities/visa-case.entity.ts`와 `users/entities/user.entity.ts`는 기존 SQL 조회 행의 타입이지 Prisma 모델이 아닙니다. `cases/dto/`, `users/dto/`, `status/dto/`, `auth/dto/`에 API 요청·응답 형태를 명시했습니다. 사례 응답은 DB 행에서 허용된 필드만 `toCaseResponse`로 옮겨 소유자 ID와 출처가 노출되지 않도록 합니다. DTO 타입만으로 런타임 검증이 되지 않으므로 기존의 엄격한 필드·날짜·상태 검증은 계속 실행합니다.

## 상태 상수와 날짜 타입

`member`/`txt`, 대기/승인, TXT 판정·배치 상태, 카카오 제공자·성별은 도메인별 `as const` 객체를 사용합니다. 웹도 공통 계약 패키지의 `CASE_STATUS`를 사용합니다. SQL 마이그레이션의 `CHECK` 값은 PostgreSQL DDL이므로 SQL 리터럴로 유지하며, 애플리케이션 쿼리의 고정 값은 TypeScript 상수를 참조합니다. SQL에 보간하는 값은 코드에 선언된 고정 상수만 허용하고 사용자 입력은 계속 파라미터로 전달합니다.

DB 컬럼 규칙은 `*_on = date`, `*_at = timestamptz`입니다. `db.types.ts`의 `CalendarDate`는 `YYYY-MM-DD` 문자열, `DateTime`은 `pg`가 `timestamptz`에서 읽은 JavaScript `Date`의 의미 이름입니다. API 응답의 시각은 ISO 8601 문자열입니다.

## 공개 현황 보호 (2026-12-06)

`GET /status`와 `GET /status/cases`는 로그인 없이 열려 있지만, 예전에는 `@SkipRateLimit()` 때문에 요청 제한이 없어 스크립트로 반복 호출하면 운영 DB(t4g.small 한 대)에 그대로 부하가 갔습니다. 제한을 빼 둔 이유는 웹 서버가 홈 렌더링마다 내부망으로 `/status`를 부르기 때문에 IP별로 세면 웹 서버 IP 하나에 몰려 홈 전체가 막히기 때문이었습니다.

**내부 호출과 외부 호출 구분.** 외부 접속자는 반드시 Caddy를 거치고, Caddy는 `X-Forwarded-For`를 실제 접속 주소로 덮어써 넘깁니다(신뢰 프록시를 설정하지 않은 Caddy의 기본 동작). API는 `trust proxy 1`로 이 값을 읽으므로 외부 요청의 `req.ip`는 공인 주소입니다. 웹 컨테이너가 `API_INTERNAL_ORIGIN=http://api:3001`로 직접 부르는 서버 렌더링 호출만 Docker 내부 주소로 보입니다. `@RateLimit(limit, windowMs, { skipInternal: true })`는 사설 대역(10/8, 172.16/12, 192.168/16, fc00::/7)과 루프백에서 온 요청을 세지 않습니다.

| 경로 | 외부 IP당 제한 | 이유 |
|---|---|---|
| `GET /status` | 분당 30회 | 브라우저는 부르지 않고 웹 서버만 부른다. 외부 호출은 스크립트뿐이다. |
| `GET /status/cases` | 분당 60회 | 홈의 신청일 펼치기·더 보기를 브라우저가 직접 부른다(20건씩). 통신사 NAT로 여러 사용자가 IP를 나눠 쓰는 경우를 고려해 넉넉히 둔다. |

이 구분은 배포 구성에 기댑니다. API 컨테이너에 호스트 포트를 열거나, Caddy 앞에 다른 프록시를 두거나, Caddy에 `trusted_proxies`를 설정하면 외부 요청이 내부 주소로 보이거나 주소를 위조할 수 있으므로 이 절과 `main.ts`의 `trust proxy`를 함께 다시 검토합니다.

**API 키를 쓰지 않은 이유.** `/status/cases`는 브라우저가 직접 부르므로 키를 웹 코드에 넣어야 하고, 그러면 누구나 개발자도구로 키를 복사할 수 있어 막는 효과가 없습니다. 외부 호출을 완전히 막으려면 더 보기를 Next 서버 경유로 옮겨야 하지만, 그 경로가 새 공개 입구가 될 뿐 화면에 보이는 공개 데이터의 수집은 막을 수 없습니다. 목표는 수집 차단이 아니라 DB 부하 방지이므로 IP별 제한과 캐시로 정했습니다.

**짧은 메모리 캐시.** `status/status.cache.ts`의 `PublicStatusCache`가 집계 결과를 API 프로세스 메모리에 30초 보관합니다. 키에는 차수·한국 날짜(`asOfDate`)와 조회 조건·커서가 들어가므로 자정을 넘겨 캐시하지 않습니다(API 계약). 같은 키의 동시 요청은 진행 중인 조회 하나를 함께 기다리고, 실패한 조회는 보관하지 않으며, 항목은 최대 500개입니다. 응답의 `Cache-Control: public, max-age=0, must-revalidate`는 그대로 두어 브라우저·프록시에는 캐시하지 않습니다.

캐시는 다음 쓰기가 커밋된 뒤 비웁니다. 그래서 회원 저장은 즉시 공개 현황에 반영됩니다(PRD).

- 회원 사례 등록·수정·철회 (`CasesService`)
- 프로필 성별 변경, 카카오 로그인 때의 성별 갱신 (`UsersService`): 회원 사례의 공개 성별은 프로필 성별을 따릅니다.
- 관리자 API의 TXT 확정 (`TxtImportService.confirm`)

별도 프로세스로 도는 `import:txt`·`admin:rollback` CLI는 API 메모리를 비울 수 없어 최대 30초 뒤 반영됩니다. 운영자 작업이라 이 지연을 받아들입니다. 캐시와 제한은 모두 단일 인스턴스 기준이며, API를 여러 대로 늘리면 공유 저장소로 옮겨야 합니다. 서비스는 캐시 없이도 만들 수 있어(`@Optional()`) 통합 테스트와 CLI는 매번 DB를 조회합니다.

