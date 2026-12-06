# 첫 공개 버전 API·데이터·주입 계약

이 문서는 `FIRST_RELEASE_DESIGN.md`를 구체화한다. 모든 API는 `/api/v1` 아래에 두며 HTTPS 443 프록시가 `/api`를 NestJS로 전달한다. API·DB 포트는 직접 공개하지 않는다. 날짜는 `YYYY-MM-DD` 달력 날짜, 타임스탬프는 UTC다. 오늘 날짜는 `Asia/Seoul`로 한 번 계산한다.

## 공통 응답·오류

요청 본문 크기 초과는 413 `PAYLOAD_TOO_LARGE`, JSON 형식 오류는 400 `VALIDATION_ERROR`다(기본 한도 100KB, 관리자 TXT 주입 경로만 4MB).

JSON 성공 응답은 `{ "success": true, "data": <경로별 응답> }`로 감싼다. 아래 경로 표의 성공 본문은 `data`의 내용이다. JSON 오류는 `{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [{ "field": "appliedOn", "reason": "..." }] }, "requestId": "..." }`이다. HTTP 상태 코드는 기존 200·201·4xx·5xx를 유지한다. 본문이 없는 204와 카카오 로그인 리다이렉트에는 JSON envelope를 적용하지 않는다. 코드와 상태: `VALIDATION_ERROR` 400, `UNAUTHENTICATED` 401, `FORBIDDEN` 403, `NOT_FOUND` 404, `CONFLICT` 409, `RATE_LIMITED` 429, `INTERNAL_ERROR` 500. 비밀 값·원문·스택은 응답에 담지 않는다. 알 수 없는 요청 필드와 잘못된 날짜·enum·자료형은 400. 공개 응답의 `data`는 `asOfDate`를 포함하고 자정을 넘겨 캐시하지 않는다. 인증 응답은 `private, no-store`.

## 인증 경로

| 경로 | 요청·성공 | 오류·권한 |
| --- | --- | --- |
| `GET /auth/kakao/start?returnTo=/...` | 허용된 상대 경로만 받고 state·PKCE verifier 쿠키 설정 뒤 카카오로 302 | 잘못된 복귀 경로 400 |
| `GET /auth/kakao/callback?code=...&state=...` | state·PKCE 검증 후 코드 교환, 회원 조회/생성, 쿠키 설정 뒤 303 | 취소·만료·교환 실패는 쿠키 없이 로그인 오류 화면으로 303 |
| `GET /auth/csrf` | 유효한 액세스 또는 갱신 쿠키로 세션 확인 후 `{token}`과 CSRF 쿠키 발급, `no-store` | 401 |
| `POST /auth/refresh` | 갱신 쿠키와 CSRF 헤더, 성공 시 쿠키 회전·204 | 없거나 만료·재사용 401, CSRF 403 |
| `POST /auth/logout` | 갱신 세션 폐기·쿠키 삭제·204 | CSRF 403 |
| `GET /users/me` | `{id, gender, livesInAustralia, nickname: string\|null, birthYear: number\|null, birthMonth: number\|null, birthDay: number\|null}` | 401 |
| `PATCH /users/me` | `{livesInAustralia?: boolean, nickname?: string, gender?: 'male'\|'female', birthYear?: number, birthMonth?: number, birthDay?: number}` (최소 한 필드; 생년월일은 세 필드 모두 함께), CSRF 헤더 → 200 위와 같은 본문 | 401, CSRF 403, 400, 닉네임 중복 409, 닉네임 최근 변경 409, 생년월일 이미 등록됨 409 |
| `GET /users/nickname-availability?nickname=...` | 200 `{available: boolean}` | 401, 400 |
| `DELETE /users/me` | CSRF 헤더 → 200 `{deleted: true}`, 모든 갱신 토큰 폐기·인증 쿠키 삭제 | 401, CSRF 403 |

`DELETE /users/me`는 `users.deleted_at`을 채우는 소프트 삭제다. 같은 트랜잭션에서 세컨 비자 계산기 기록(`second_visa_calculator_records`)만 삭제한다. 비자 사례·닉네임·성별·생년월일 등 다른 컬럼은 지우거나 익명화하지 않으며, `docs/기획/PRD.md`의 회원 탈퇴 절 결정에 따른다. 삭제된 계정으로 같은 카카오 계정에 다시 로그인을 시도하면 `userForKakao`가 `FORBIDDEN`을 던지고 콜백은 `/login?error=deleted`로 리다이렉트한다(재로그인으로 탈퇴가 되돌아가지 않음). 이미 발급된 액세스 JWT는 로그아웃과 동일하게 최대 30분간 유효할 수 있다.

카카오 `(provider, provider_subject)`로 식별한다. 제공된 성별 `male`/`female`만 저장한다. 성별은 가입 직후 `PATCH /users/me`로 회원이 직접 입력하는 필수 값이며, 카카오가 성별을 제공하면 그 값으로 덮어쓴다. 로그인 콜백은 성별이 비어 있으면 복귀 경로와 무관하게 `/welcome`으로 리다이렉트하고, `POST /cases`는 성별이 없으면 `GENDER_REQUIRED`(409)로 거부한다. 회원 사례의 `visa_cases.gender`는 등록·수정 시점의 회원 성별 스냅샷이지만, 공개 현황·집계는 회원 사례에 저장값이 아니라 **회원의 현재 성별**(`users.gender`)을 쓴다. 그래서 성별을 나중에 등록·변경해도 기존 사례에 자동 반영된다. TXT 사례는 사례에 기록된 `gender`를 쓴다. 생년월일은 카카오 동의항목 `birthday`(MMDD)·`birthyear`(YYYY)가 모두 제공될 때만 `birth_year`/`birth_month`/`birth_day`로 나눠 저장한다. 두 항목 모두 미제공·미동의면 신규 회원은 `NULL`로 가입하고 기존 값을 지우지 않는다. `livesInAustralia`와 `nickname`은 카카오가 제공하지 않는 회원 프로필 값으로, 로그인 뒤 회원이 `PATCH /users/me`로 선택 입력한다. 입력하지 않으면 `NULL`이며 회원가입·다른 기능에 지장이 없다. `nickname`은 2~20자의 한글·영문·숫자·밑줄만 허용하고 회원 간 중복될 수 없으며(DB 유니크 제약), `nickname_changed_at` 기준 **7일에 한 번만** 다시 `PATCH`로 바꿀 수 있다(최근 변경 이력이 없으면 즉시 최초 설정 가능). 생년월일이 카카오로 제공되지 않은 회원은 `birthYear`·`birthMonth`·`birthDay`를 한 번에 함께 `PATCH`로 입력할 수 있지만, 세 값 중 하나라도 이미 채워져 있으면 이후 같은 경로로 다시 바꿀 수 없다(운영자가 직접 정정). 카카오 토큰은 서비스 세션에 쓰지 않는다. 액세스 JWT는 30분이며 `sub`, `sid`, `iss`, `aud`, 서명·만료를 검증한다. 갱신 토큰은 난수 원본을 쿠키로, 해시만 DB에 저장한다. 회전된 해시 이력을 보존하여 재사용 시 해당 family 전체를 폐기한다. 갱신 절대 만료는 14일, 회전은 행 잠금으로 직렬화한다. host-only `Secure; HttpOnly; SameSite=Lax` 쿠키를 사용한다. 액세스 쿠키 `Path=/api`, 갱신 쿠키 `Path=/api/v1/auth`; 로그인 state 쿠키는 callback에 전달될 경로로 설정한다. 같은 출처 `/api` 프록시를 전제로 쓰기 요청의 `Origin`/`Referer`와 CSRF 토큰을 검사한다.

CSRF는 쿠키와 `X-CSRF-Token` 헤더의 이중 제출 값을 세션에 결합해 검사한다. `GET /auth/csrf` 응답의 token은 브라우저 메모리에서만 사용한다.

## 회원 사례 경로

| 경로 | 요청·성공 | 오류·권한 |
| --- | --- | --- |
| `POST /cases` | `CaseWrite` → 201 `{case: MemberCase}` | 401, 400 |
| `GET /cases/mine` | 200 `{cases: MemberCase[]}` | 401 |
| `PATCH /cases/:id` | `CaseWrite` 일부와 `version` → 200 `{case: MemberCase}` | 401, 타인·없는 ID 404, 버전 충돌 409, 400 |
| `DELETE /cases/:id` | 본인 사례 철회, CSRF 헤더 → 204 | 401, 타인·없는 ID 404, 이미 철회됨 409 |

`CaseWrite`: `visaStage` 1/2/3, `appliedOn`, `medicalWorkPlanned` boolean, `status` `pending|approved`. 대기 사례를 회원이 등록할 때 `lastPendingConfirmedOn`은 요청받지 않고 서버가 접수한 날의 한국 날짜로 기록하며 `approvedOn=null`이다. 승인 사례는 `approvedOn` 필수·`lastPendingConfirmedOn=null`이다. `appliedOn`과 승인일은 미래 불가; 상태 날짜는 신청일 이전 불가. 선택 값은 `jobConfirmed`, `jobStartOn`, `urgentRequest`, `healthExamDone`, `additionalDocuments`이며 모두 nullable이다. `jobStartOn`은 `jobConfirmed=true`일 때만 가능하다. `additionalDocuments`는 수정 제출 또는 추가 서류 여부다. PATCH에서 생략은 유지, 명시적 null은 선택 값 삭제다. `MemberCase`는 입력 값에 `id`, `version`, `createdAt`, `updatedAt`, `deletedAt: string|null`을 더한다. `GET /cases/mine`은 철회된 사례도 반환한다. 회원은 **활성 사례를 차수별 1건씩**, 최대 3건을 등록할 수 있다. 이미 같은 차수의 활성 본인 사례가 있으면 `CASE_STAGE_ALREADY_EXISTS`(409). 회원이 대기 사례에 `PATCH`로 `status='pending'`을 명시하면 재확인으로 보고 서버가 `lastPendingConfirmedOn`을 접수 당일 한국 날짜로 갱신한다. 다른 필드만 수정하면 확인일은 유지한다. 회원 요청의 `lastPendingConfirmedOn`은 거부한다. 승인에서 대기로 되돌리는 변경은 409로 막고 운영 정정으로 다룬다. 철회된 사례는 수정·재확인할 수 없고, 같은 차수의 새 활성 사례를 등록할 수 있다. 저장 성공 후 활성 회원 사례는 즉시 공개 집계에 반영한다.

회원 화면의 `승인됐어요` 흐름은 승인일 입력란에 오늘의 한국 날짜를 기본으로 제시하고 회원이 수정할 수 있게 한다. API는 `approvedOn`을 필수로 받아 신청일 이후·미래가 아닌지 검증하며, 화면 기본값이 아닌 서버 추정 날짜를 암묵적으로 저장하지 않는다.

## 피드백 경로

| 경로 | 요청·성공 | 오류·권한 |
| --- | --- | --- |
| `POST /feedback` | `{message: string}` (공백 제거 후 1~2000자), CSRF 헤더 → 201 `{feedback: {id, createdAt}}` | 401, CSRF 403, 400 |

`user_feedback`은 조회 API가 없다. 운영자가 DB에서 직접 확인하며, 공개 응답에는 포함하지 않는다.

회원 사례의 차수 간 신청일 검증은 법적 자격 심사가 아니라 명백한 입력 오류·어뷰징 차단 규칙이다. 구현 코드에 `VisaStage` enum(`FIRST=1`, `SECOND=2`, `THIRD=3`)과 `MIN_APPLICATION_GAP_DAYS` 상수(`FIRST_TO_SECOND=88`, `SECOND_TO_THIRD=179`)를 이름 붙여 정의한다. 같은 회원의 활성 퍼스트·세컨드가 모두 있으면 `second.appliedOn - first.appliedOn >= 88`, 활성 세컨드·서드가 모두 있으면 `third.appliedOn - second.appliedOn >= 179`을 달력 일수로 검사한다. 앞 차수의 활성 사례가 등록돼 있다면 `approved` 상태여야 다음 차수를 등록·유지할 수 있다. 앞 차수가 `pending`이면 `CASE_PREVIOUS_STAGE_PENDING`(409)로 거부하고, 사용자가 실제 승인일을 입력해 앞 사례를 승인으로 갱신하도록 안내한다. 서버가 앞 사례를 자동 승인하지 않는다. 출시 전 과거 비자를 받은 회원을 위해 앞 차수의 활성 사례가 없으면 등록을 강제하지 않고 간격·상태 비교도 건너뛴다. 생성뿐 아니라 기존 사례의 신청일·차수 수정 시에도 양쪽 인접 차수를 다시 검증한다. 간격 부족은 `CASE_STAGE_GAP_TOO_SHORT`(400), 날짜 순서 오류는 `CASE_STAGE_ORDER_INVALID`(400)로 반환한다. TXT 사례에는 이 회원별 제한을 적용하지 않는다. 근무 기간·비자 자격을 확인했다는 의미로 표시하지 않는다.

## 가이드 조회수·댓글 경로

결정 배경은 `docs/개발/adr/0015-guide-views-and-comments.md`다. `{slug}`는 영문 소문자·숫자·하이픈, 80자 이하이며 아니면 400이다. 가이드 목록은 웹 저장소에만 있으므로 API는 slug가 실제 글인지 확인하지 않는다.

| 경로 | 요청·성공 | 오류·권한 |
| --- | --- | --- |
| `GET /guides/views?slugs=a,b` | 최대 50개 → `{counts: {slug: number}}`(없는 글은 0), `no-store` | 400 |
| `POST /guides/{slug}/views` | 본문 없음 → 204. `wohol_vid` 쿠키(httpOnly, `/api/v1/guides`, 1년)가 없거나 형식이 틀리면 새로 발급한다. 쿠키 값의 SHA-256과 한국 날짜로 `guide_view_daily`에 한 번만 저장하고, User-Agent가 없거나 로봇으로 보이면 저장하지 않는다. 분당 60회 | 400, 429 |
| `GET /guides/{slug}/comments` | 누구나 → `{comments: [{id, body, nickname, state, mine, createdAt}], total}`. 최근 200개를 오래된 순으로 준다. `state`는 `visible`·`hidden`(운영자 숨김)·`withdrawn`(탈퇴 회원)이며 `visible`이 아니면 `body`는 null, `withdrawn`이면 `nickname`도 null이다. 회원 삭제 댓글은 빠진다. `mine`은 유효한 액세스 쿠키가 있을 때만 참일 수 있다 | 400 |
| `POST /guides/{slug}/comments` | `{body: string}`(줄바꿈 정규화·공백 제거 후 1~1000자), CSRF 헤더 → 201 `{comment}`. 분당 5회 | 401, CSRF 403, 400, 409 `NICKNAME_REQUIRED`, 429 |
| `DELETE /guides/{slug}/comments/{id}` | 본인 댓글만, CSRF 헤더 → 204(`deleted_at` 소프트 삭제) | 401, CSRF 403, 403, 404 |

댓글 본문은 평문이다. 웹은 HTML로 해석하지 않고 줄바꿈만 유지해 보여준다.

## 세컨 비자 계산기 기록 경로

결정 배경은 `docs/기획/proposals/PRD-second-visa-calculator.md` F5·6.5다. 로그인 회원 본인의 기록 한 건만 다루며, 경로에 회원·기록 ID를 받지 않으므로 남의 기록에 접근할 방법이 없다. 계산은 브라우저가 하고 서버는 입력값만 저장한다. 계산 결과 필드는 받지 않는다(알 수 없는 필드로 400). 모든 응답은 `private, no-store`다.

| 경로 | 요청·성공 | 오류·권한 |
| --- | --- | --- |
| `GET /second-visa-calculator/record` | 200 `{record: CalculatorRecord \| null}`(기록이 없으면 null). 분당 60회 | 401, 429 |
| `PUT /second-visa-calculator/record` | `{formatVersion: 1, input: CalculatorRecordInput, version: number \| null}`, CSRF 헤더 → 200 `{record: CalculatorRecord}`. `version: null`은 새로 만들기(이미 있으면 409), 숫자는 그 버전 기록 덮어쓰기(버전이 다르거나 기록이 없으면 409). 성공할 때마다 `version`이 1 오른다. 분당 60회 | 401(탈퇴 회원 포함), CSRF 403, 400, 409 `CONFLICT`, 413 `PAYLOAD_TOO_LARGE`, 429 |
| `DELETE /second-visa-calculator/record` | CSRF 헤더 → 204. 기록이 없어도 204. 분당 20회 | 401, CSRF 403, 429 |

`CalculatorRecord`는 `{formatVersion, input, version, createdAt, updatedAt}`이다. `CalculatorRecordInput`은 `{target: 'second'|'third', visaExpiry: 'YYYY-MM-DD'|null, periods: CalculatorPeriodInput[]}`이고, 근무 기간은 1~30개다. `CalculatorPeriodInput`의 필드는 모두 필수다.

| 필드 | 값 |
| --- | --- |
| `postcode` | `''`(아직 입력 전) 또는 4자리 숫자 문자열. 입력 중인 1~3자리는 받지 않으므로 웹은 4자리가 되기 전에는 `''`로 보낸다 |
| `industry` | `plant`·`animal`·`fishing`·`forestry`·`mining`·`construction`·`hospitality`·`support`·`disaster`·`unknown` 중 하나(웹 규칙 데이터 `apps/web/lib/second-visa/rules.ts`의 10개와 같아야 한다) |
| `startDate`, `endDate` | 실제 달력 날짜 `YYYY-MM-DD` 또는 null. 시작·종료 순서는 계산 엔진이 입력 오류로 보여주므로 저장 시 검사하지 않는다 |
| `daysMode` | `fullTime`(무급 휴무일을 빼서 계산) 또는 `manual`(일한 날 수 직접 입력) |
| `unpaidDaysOff`, `daysWorked` | 0~9999 정수 또는 null |
| `fullTimeDaysPerWeek` | 1~7 정수 |
| `payMethod` | `payslip`·`abn`·`cash` 중 하나 |

본문의 JSON 직렬화 길이가 16,384자를 넘으면 검증 전에 413으로 거부한다. 경로·상수·타입은 `packages/contracts`의 `API_URLS.secondVisaCalculator.record`, `CALCULATOR_*`, `CalculatorRecord*`를 쓴다. 브라우저 localStorage 형식(`apps/web/lib/second-visa/storage.ts`)의 `version`·`updatedAt`은 서버에서 각각 `formatVersion`·`updatedAt`에 대응하고, 서버 `version`은 덮어쓰기 충돌 확인용 행 버전이다. 회원 탈퇴(`DELETE /users/me`)는 회원 소프트 삭제와 같은 트랜잭션에서 이 기록을 지운다.

웹(`apps/web/app/second-visa-calculator/calculator.tsx`, 규칙은 `apps/web/lib/second-visa/sync.ts`)은 페이지에 들어올 때 `GET`으로 로그인 여부와 기록을 함께 확인한다(401이면 비로그인으로 보고 localStorage만 쓴다). 로그인 회원의 입력은 1초 멈춘 뒤 `PUT`하고, 409면 최신 `version`을 다시 읽어 한 번 더 덮어쓴다. 브라우저 기록만 있으면 자동으로 올리고, 서버 기록과 내용이 다르면 사용자에게 고르게 한 뒤 고른 쪽을 남긴다. 서버 저장에 성공하면 브라우저 기록을 지운다. 서버 기록의 `formatVersion`을 웹이 변환할 수 없으면 새로 시작하도록 안내하고 다음 저장에서 그 행 버전으로 덮어쓴다.

## 관리자 경로

`users.is_admin`인 계정만 접근한다(결정 배경은 `docs/개발/adr/0011-admin-api.md`, `docs/개발/adr/0014-admin-api-key.md`). 응답은 `private, no-store`다.

인증은 두 가지다.
- **관리자 API 키:** `Authorization: Bearer whk_…`. 형식이 틀리거나, 없는 키·폐기된 키·탈퇴한 주인의 키는 401 `Invalid API key`다. 주인이 관리자가 아니면 403이다. CSRF 검사를 하지 않는다. 키로 확정한 배치에는 `confirmed_by_key_id`가 남는다.
- **로그인 쿠키:** `Authorization` 헤더가 없을 때만 쓴다. 인증 실패 401, 관리자가 아니면 403, 쓰기(POST)에는 CSRF·Origin 검사를 한다.

| 경로 | 요청·성공 | 오류·권한 |
| --- | --- | --- |
| `GET /admin/stats` | 회원 수·오늘·최근 7일·성별/닉네임 입력 수와 14일 일별 가입, 회원/TXT 사례 수(승인·대기·오늘·최근 7일)와 14일 일별 회원 사례 등록, 피드백 수, 최근 가입·사례·피드백 각 8건 | 401, 403 |
| `GET /admin/imports/cases` | 활성 TXT 사례 `[{id, version, visaStage, medicalWorkPlanned, status, gender, appliedOn, approvedOn, lastPendingConfirmedOn}]`(갱신 대상 검수용) | 401, 403 |
| `POST /admin/imports/preview` | `{room, source, rows, since?}`(문자열 UTF-8, `since`는 `YYYY-MM-DD HH:mm`) → CLI `preview`와 같은 결과 | 401, 403, CSRF 403(쿠키 방식만), 400, 409 |
| `POST /admin/imports/confirm` | `{room, source, rows, batch}` → CLI `confirm`과 같은 결과 | 401, 403, CSRF 403(쿠키 방식만), 400, 404, 409 |
| `GET /admin/guide-comments` | 최근 가이드 댓글 50개(회원 삭제 제외) `{comments: [{id, guideSlug, body, nickname, hidden, createdAt}]}` | 401, 403 |
| `POST /admin/guide-comments/{id}/hidden` | `{hidden: boolean}`, CSRF 헤더 → 204. 로그인 쿠키 방식만(API 키 불가, 숨긴 회원을 남기므로). 숨기면 `hidden_at`·`hidden_by`를 채운다 | 401, 403, CSRF 403, 400, 404 |

`source`·`rows`는 파일의 바이트와 동일하게 UTF-8로 전달해 CLI와 같은 파일 해시가 나온다. 같은 원본에 다른 행 파일을 붙인 보충 배치는 허용되며, 이미 사례로 만든 줄을 `new`로 다시 넣으면 409다.

## 공개 조회

회원 사례 철회는 `visa_cases.deleted_at`에 서버 UTC 시각을 기록하고 `visa_case_events`에 변경 전후와 행위자를 남기는 soft delete다. 철회는 실제 승인·거절 상태를 바꾸지 않는다. 철회 직후 모든 공개 조회·집계에서 제외하며, `GET /cases/mine`에서는 철회된 기록을 표시한다. 철회된 사례는 회원이 PATCH할 수 없고 같은 차수의 새 활성 사례를 만들 수 있다. TXT 사례는 회원 철회 경로의 대상이 아니다. 공개 응답 캐시는 철회·수정·등록 직후 무효화한다.

`GET /status?visaStage=1`은 익명 조회이고 기본 차수는 1이다. 응답: `{asOfDate, visaStage, groups:[{medicalWorkPlanned, latestApprovedAppliedOn, latestApprovedOn, averageApprovalDays, approvalSampleCount, todayApprovals:[{appliedOn, count}], days:[{appliedOn, approvedCount, pendingCount, latestApprovedOn}]}], notice}`. `todayApprovals`는 `asOfDate`인 한국 날짜에 승인된 활성 사례를 신청일별로 묶은 건수이며 신청일 내림차순이다. 의료 true/false 그룹을 항상 반환하며 빈 날짜·평균은 null, 건수 0, days와 todayApprovals는 빈 배열이다. 날짜 묶음은 신청일 내림차순, 승인 또는 유효 대기가 있는 날짜만 포함한다. `GET /status/cases?visaStage=1&medicalWorkPlanned=false&appliedOn=YYYY-MM-DD&cursor=...&limit=20`은 해당 묶음의 `{id,status,appliedOn,approvedOn,lastPendingConfirmedOn}` 배열과 `nextCursor`, `asOfDate`를 반환한다. 제한 기본 20·최대 100, `(status,id)` 안정 정렬. 커서에는 `asOfDate`와 마지막 키를 인코딩한다. 회원 ID·TXT 참조·출처·성별·선택 값은 공개하지 않는다.

두 공개 현황 경로는 외부 IP당 `GET /status` 분당 30회, `GET /status/cases` 분당 60회로 제한하고 넘으면 429 `RATE_LIMITED`와 `Retry-After`를 반환한다. Docker 내부망·루프백에서 온 호출(웹 서버의 서버 렌더링)은 세지 않는다. 서버는 집계 결과를 30초까지 메모리에 보관하고 회원 사례 등록·수정·철회, 성별 변경, 관리자 TXT 확정 직후 비운다. 근거와 한계는 `IMPLEMENTATION_NOTES.md`의 "공개 현황 보호".

120일은 확인 당일을 0일째로 세어 120일째까지 포함, 121일째 제외한다. 동일한 `asOfDate`를 쿼리 전체에 전달한다. 대기 유효 조건은 `last_pending_confirmed_on BETWEEN :asOfDate::date - 120 AND :asOfDate::date`; 승인 사례는 모두 포함한다. 만료는 DB 상태를 변경하지 않는다. 핵심 신청일은 승인 사례의 `max(applied_on)`; 함께 보이는 승인일은 그 신청일 승인 사례의 `max(approved_on)`이다. 각 날짜의 최근 승인일도 `max(approved_on)`. 평균은 승인 전체의 `avg(approved_on - applied_on)`을 소수 첫째 자리로 반올림하고 `count(*)`을 함께 표시한다. 표본 0이면 평균 null. 모든 계산에서 `source`를 필터링하지 않는다.

```sql
WITH visible AS (
 SELECT * FROM visa_cases WHERE deleted_at IS NULL AND visa_stage = $1 AND
 (status = 'approved' OR (status = 'pending' AND
 last_pending_confirmed_on BETWEEN $2::date - 120 AND $2::date))
)
SELECT medical_work_planned, applied_on,
 count(*) FILTER (WHERE status='approved') AS approved_count,
 count(*) FILTER (WHERE status='pending') AS pending_count,
 max(approved_on) FILTER (WHERE status='approved') AS latest_approved_on
FROM visible GROUP BY medical_work_planned, applied_on
ORDER BY medical_work_planned, applied_on DESC;
```

## PostgreSQL

테이블 이름은 역할을 드러내도록 `users`, `user_oauth_accounts`, `auth_refresh_tokens`, `visa_cases`, `visa_case_events`, `txt_import_batches`, `txt_import_candidates`, `txt_visa_case_refs`, `user_feedback`, `guide_view_daily`, `guide_comments`, `second_visa_calculator_records`로 통일한다. `auth_refresh_tokens`에는 토큰 원문이 아니라 해시와 회전·폐기 이력만 저장한다. `source='member'`는 사례의 입력 경로를 나타내는 값이므로 테이블명 변경과 별개로 유지한다.

모든 ID는 UUID다. 주요 테이블에는 `created_at timestamptz NOT NULL DEFAULT now()`를 두고, 수정되는 `users`·`visa_cases`·TXT 미리보기 배치/후보에는 `updated_at timestamptz NOT NULL DEFAULT now()`를 둔다. 변경 이력처럼 추가만 하는 테이블은 사건별 `created_at`만 둔다. 날짜는 `date`, enum은 `text CHECK`다. 시간 경과에 따라 결과가 달라지는 `current_date` CHECK는 만들지 않고 입력 시 검증한다.

| 테이블 | 컬럼·제약 | 인덱스 |
| --- | --- | --- |
| `users` | `id` PK, `gender text NULL CHECK (gender IN ('male','female'))`, `lives_in_australia boolean NULL`, `nickname varchar(20) NULL UNIQUE CHECK (형식 2~20자 한글/영문/숫자/밑줄)`, `nickname_changed_at timestamptz NULL`(마지막 닉네임 변경 시각, 7일 쿨다운 판단용), `birth_year/birth_month/birth_day integer NULL` (범위 CHECK), `deleted_at timestamptz NULL`(소프트 삭제, 다른 컬럼은 유지), 타임스탬프 | PK·UNIQUE(nickname) |
| `user_oauth_accounts` | `user_id` FK, `provider='kakao'`, `provider_subject text NOT NULL`, `PRIMARY KEY(provider,provider_subject)`, `UNIQUE(user_id,provider)` | PK·UNIQUE |
| `auth_refresh_tokens` | `id` PK, `user_id` FK, `family_id` UUID, `token_hash bytea UNIQUE`, `issued_at`, `expires_at`, `used_at NULL`, `revoked_at NULL` | `(user_id,revoked_at)`, `(family_id)` |
| `visa_cases` | `id` PK, `source IN ('member','txt')`, `owner_user_id` FK nullable, `visa_stage IN (1,2,3)`, `applied_on`, `medical_work_planned boolean NOT NULL`, `status IN ('pending','approved')`, `approved_on`·`last_pending_confirmed_on` nullable, 5개 선택 필드, `gender text NULL CHECK (gender IN ('male','female'))`(TXT 주입 전용, 공개하지 않음), `version integer NOT NULL DEFAULT 1 CHECK (version>0)`, `deleted_at timestamptz NULL`, 타임스탬프. `member`만 owner 필수, `txt`는 owner null. 상태별 날짜 정확히 하나. 상태 날짜 >= 신청일. `job_start_on`은 `job_confirmed IS TRUE`일 때만 허용 | `(visa_stage,medical_work_planned,applied_on DESC)`, 승인 부분 `(visa_stage,medical_work_planned,applied_on DESC,approved_on DESC)`, 대기 부분 `(visa_stage,medical_work_planned,last_pending_confirmed_on,applied_on DESC)`, `UNIQUE(owner_user_id,visa_stage) WHERE source='member' AND deleted_at IS NULL`, `(source,id)` |
| `guide_view_daily` | `guide_slug varchar(80)`(slug 형식 CHECK), `view_on date`, `visitor_key bytea`(32바이트 CHECK, 방문자 쿠키 SHA-256), `PRIMARY KEY(guide_slug,view_on,visitor_key)`. 행 개수가 공개 조회수다 | PK |
| `guide_comments` | `id` PK, `guide_slug varchar(80)`(slug 형식 CHECK), `user_id` FK, `body text`(1~1000자 CHECK), `created_at`, `deleted_at NULL`(회원 삭제), `hidden_at NULL`·`hidden_by` FK NULL(운영자 숨김, 둘 다 있거나 둘 다 없음) | 부분 `(guide_slug,created_at) WHERE deleted_at IS NULL`, `(created_at)` |
| `second_visa_calculator_records` | `user_id` PK·FK(`users` 삭제 시 함께 삭제, 회원당 1행), `format_version integer`(>0), `input jsonb`(객체, 32KB 이하 CHECK. `{target, visaExpiry, periods}`이며 계산 결과는 저장하지 않음), `version integer DEFAULT 1`(>0, 덮어쓰기 충돌 확인), `created_at`, `updated_at`. 회원 탈퇴 소프트 삭제 시 서비스가 같은 트랜잭션에서 지운다 | PK |
| `visa_case_events` | `id` PK, `case_id` FK, `actor_kind IN ('member','operator')`, `import_batch_id` FK nullable, 변경 전후 비공개 `jsonb` 스냅샷, `created_at` | `(case_id,created_at)` |
| `txt_import_batches` | `id` PK, `source_room_key text NOT NULL`, `source_file_sha256 char(64)`, `normalized_file_sha256 char(64)`, `previous_batch_id` FK nullable, `processed_message_count integer NOT NULL`, `canonical_prefix_sha256 char(64)`, `status IN ('preview','confirmed')`, `created_at`, `confirmed_at`, 신규·갱신·보류 수, `UNIQUE(source_room_key,source_file_sha256,normalized_file_sha256)` | `UNIQUE(source_room_key,source_file_sha256) WHERE status='confirmed'`, `(source_room_key,confirmed_at)` |
| `txt_import_candidates` | `id` PK, `batch_id` FK, `row_number`, visa_cases와 같은 정규 필드(보류 행에서는 nullable), `message_refs text[] NOT NULL`, `gender text NULL CHECK (gender IN ('male','female'))`, `evidence_note`, `approval_date_basis IN ('explicit','message_date')` nullable, `decision IN ('new','update','hold')`, `target_case_id` FK nullable, `reason`, `UNIQUE(batch_id,row_number)`. new/update에만 사례 필수 필드와 상태 날짜를 강제한다. update만 target 필수, hold는 reason 필수이며 공개 사례를 바꾸지 않는다 | `(batch_id,decision)`, `(target_case_id)` |
| `txt_visa_case_refs` | `id` PK, `case_id` FK, `batch_id` FK, `candidate_id` FK, `message_ref`, `fingerprint char(64)`, `UNIQUE(batch_id,candidate_id,message_ref)` | `(message_ref)`, `(fingerprint)` |
| `user_feedback` | `id` PK, `user_id` FK NOT NULL, `message text NOT NULL CHECK (char_length(message) BETWEEN 1 AND 2000)`, `created_at` | `(created_at)` |

참조·지문 인덱스는 후보 탐색용이며 전역 UNIQUE가 아니다. 후보 대상이 TXT인지 FK만으로 검증할 수 없으므로 확정 트랜잭션에서 `SELECT FOR UPDATE` 후 `source='txt'`를 확인한다. 원문 TXT·닉네임·카카오 토큰은 저장하지 않는다. 앱 DB 계정과 DDL 마이그레이션 계정을 구분한다.

마이그레이션 순서는 (1) UUID 방식·회원·identity·refresh, (2) visa_cases 및 CHECK, (3) 배치·후보·참조·이벤트와 FK, (4) 집계 인덱스·EXPLAIN, (5) API 활성화다. 버전별 단일 실행, 실패 시 앱 배포 중단. 향후 변경은 nullable 추가→구·신 앱 호환→백필→제약 강화 순서이며 파괴적 변경은 별도 배포로 미룬다.

## 누적 TXT 정리와 확정

AI를 통한 문장 해석과 신규·갱신·보류 판단은 운영자가 Codex 대화에서 수행한다. NestJS·주입 CLI에는 AI 모델 호출, 자동 판정 점수, 자동 DB 반영을 구현하지 않는다. 백엔드는 운영자가 확정해 전달한 JSONL의 형식·필수 값·참조 대상·파일/방별 체크포인트를 검증하고, 미리보기 후 명시적 확정 명령에서만 트랜잭션으로 적용한다. `hold` 행은 공개 사례를 변경하지 않는다.

예시 JSONL 한 줄: `{"rowId":"001","messageRefs":["line:123"],"visaStage":1,"appliedOn":"2026-08-01","medicalWorkPlanned":false,"status":"approved","approvedOn":"2026-09-20","lastPendingConfirmedOn":null,"decision":"new","evidenceNote":"신청·승인 날짜 확인"}`. `line:123`은 **이번 원본 TXT에서만** 근거를 다시 찾기 위한 위치다. 누적 파일의 같은 메시지가 다음번에도 123번째 줄에 있다는 뜻이 아니다. 누적 파일마다 같은 rowId를 보장할 필요도 없다. 선택 필드가 없으면 null로 처리한다. TXT 주입 행은 선택적으로 `gender`(`male`/`female`)를 담을 수 있으며, 닉네임 등에서 성별이 명시된 경우에만 기록하고 공개 응답·집계에는 쓰지 않는다.

입력은 원본 TXT와 검수된 UTF-8 JSONL 두 파일이다. 첫 버전에는 관리자 업로드 API나 자동 폴링이 없다. JSONL 한 줄은 한 후보이며 공통 필수 값은 `rowId`(파일 내 고유), `messageRefs`(1개 이상), `decision`(`new|update|hold`)이다. `new`·`update` 행에는 `visaStage`, `appliedOn`, `medicalWorkPlanned`, `status`, 해당 상태 날짜가 필수다. `hold` 행은 이 값들이 불확실하면 생략하거나 null로 두고 `reason`을 반드시 쓴다. 선택 필드는 사례 API와 같다. `update`면 `targetCaseId`가 필수다. `evidenceNote`에는 동일성 판단의 날짜·메시지 근거만 적고 닉네임·원문은 금지한다. `messageRefs`는 원본 파일 해시와 함께 볼 때만 의미가 있는 위치 정보이며, 재추출 간 안정적인 메시지 ID나 사람 식별자가 아니다. 잘못된 행·중복 rowId·알 수 없는 필드가 있으면 파일 전체를 거부한다.

미리보기는 원본·정리 파일 각각의 SHA-256, 원본 줄 수, 후보 수, new/update/hold 수, 갱신 전후 차이, 같은 참조·날짜의 중복 의심, 기존 TXT 사례의 누락 의심을 출력한다. 원본 줄 수는 사례 수가 아니다. 미리보기 배치와 후보는 저장하되 공개 사례는 바꾸지 않는다. 확정 전에는 같은 원본 TXT를 다른 정리 파일로 다시 미리볼 수 있다. 새 파일에 없는 기존 사례는 삭제하지 않는다. 같은 방·원본 해시의 확정 배치는 다시 확정해도 기존 결과를 반환한다. **이미 확정한** 원본에 다른 정리 파일을 적용하려면 후속 정정 절차가 필요하므로 409로 거부한다. 미리보기 뒤 파일 해시가 바뀌면 확정 거부한다.

세 누적본(2026-09-24, 2026-09-25 오전·저녁)은 닉네임을 제외한 `채팅 날짜 + 메시지 시각 + 메시지 시작 줄 본문`의 순서가 이전 파일의 접두열로 유지됐다. 확인된 새 메시지 시작 줄은 각각 111개, 1,086개다. **톡방마다** 운영자가 실제 카카오톡 방 이름을 한글 그대로 `source_room_key`에 기록하고 별도 확정 배치·체크포인트를 관리한다. 현재 값은 `(호주) 2026 하반기 워홀비자승인공유`, `2025 호주링 호주워홀준비방`이다. 영어 번역명이나 파일명을 저장하지 않는다. 방 이름이 바뀌면 운영자가 기존 방인지 확인해 원래 `source_room_key`에 연결하며, 제목만으로 자동 추정하지 않는다. 확정 배치에 마지막으로 처리한 메시지의 분(`YYYY-MM-DD HH:mm`)과 그 분에 처리한 메시지 수·정규화 해시를 체크포인트로 기록한다(ADR-012). 정규화 해시는 닉네임을 제외한 채팅 날짜·시각·**여러 줄을 포함한 전체 메시지 본문**의 순서로 계산한다. 다음 파일은 **같은 방의** 직전 체크포인트 시각을 포함해야 하며, 체크포인트보다 늦은 메시지와 같은 분에서 처리한 개수 이후의 메시지만 AI 분석에 보낸다. 파일이 체크포인트보다 늦게 시작하거나 같은 분의 처리 메시지 해시가 다르면 409다. `new`·`update` 행이 첫 새 메시지보다 앞 줄을 참조하면 400이다. 물리적 줄 번호·닉네임은 체크포인트로 쓰지 않는다. 시각 체크포인트가 없는 기존 배치는 앞의 N개 메시지 해시가 같으면 이어 받고, 다르면 미리보기에 `since`(그 분 포함 이후가 새 메시지)를 한 번 지정한다. 다중 행 본문은 시스템 알림과 구별해 메시지에 귀속시키며, 본문 파서 변경이나 접두열 불일치가 있으면 자동 증분 처리를 멈추고 전체 차이를 재검토한다. 새 메시지가 기존 대기 사례의 승인 보고일 수 있으므로 증분 분석 결과도 `new|update|hold`로 검수한다. 체크포인트는 확정 트랜잭션 성공 후에만 전진한다.

여러 톡방의 사례는 모두 같은 `visa_cases` 집계에 들어간다. 방마다 대화 목적이 달라 신청일·비자 차수·실제 승인일이 없는 글이 많을 수 있다. AI는 본인 경험, 질문·추측, 타인 전달, 과거 비자 경험을 분리하고 필수 필드가 불명확하면 보류한다. 같은 사람이 여러 방에 참여할 수 있으므로 방별 체크포인트가 **사례 중복 제거**를 뜻하지 않는다. 방 사이의 닉네임·날짜 일치만으로 병합하지 않고 명확한 근거가 있을 때만 기존 TXT 사례를 갱신한다.

확정은 배치 잠금과 한 DB 트랜잭션에서 수행한다. 모든 update 대상의 존재·TXT 출처·버전·날짜를 재검사한 뒤 new는 INSERT, update는 UPDATE와 이벤트, hold는 후보 기록만 남긴다. 실패 시 전체 롤백. 두 후보가 같은 사례를 갱신하거나 참조가 다른 사례에도 연결된 경우 보류한다. 지문·신청일·차수·의료 여부는 후보 탐색에만 쓰며 자동 동일성 증거가 아니다. 확실한 동일성 근거가 없으면 hold, 별개 사례로 검수됐으면 new다. 회원 사례는 TXT 후보와 연결·갱신하지 않으며 일부 중복은 허용한다.

### 2026-09-25 저녁 TXT 관찰에 따른 판정 규칙

`하반기 워홀비자 0925 저녁.txt`는 날짜 구분선 아래 `[닉네임] [오전/오후 시:분] 본문` 형식의 메시지가 이어지고, 여러 줄 본문·입장/퇴장 알림·봇 메시지가 섞인다. 파서는 날짜 구분선과 메시지 시작을 구별하고, 시작 줄이 아닌 줄을 무조건 이전 사람의 발언으로 이어 붙이지 않는다. 원본 파일 해시와 해당 파일 내 메시지 위치·시간을 검토용 참조로 보관한다.

같은 날 오전·저녁 추출본 비교에서 과거 메시지의 닉네임이 소급 변경됐다. 그러므로 닉네임의 신청일·차수·`승인`·`미승인` 표시는 **후보 단서**로만 사용한다. 닉네임 표시만으로 신청일, 당시 상태, 승인일, 동일인을 확정하지 않는다. 같은 날짜·성별 닉네임도 여러 사람일 수 있고, 한 사람의 닉네임도 바뀔 수 있다. 메시지 본문의 1인칭 승인·대기 진술도 질문·소망·꿈·과거 비자 경험·타인 또는 다른 방의 보고와 구별한다. 본인의 명확한 승인 보고에 승인일이 별도로 적혀 있으면 그 날짜를 `approved_on`으로 쓰고 `approval_date_basis='explicit'`으로 기록한다. “오늘 승인”이나 과거 시점 표시 없는 “저 승인됐어요”는 채팅 날짜를 승인일로 사용하고 `approval_date_basis='message_date'`로 기록한다. 이는 실제 승인 시각의 확인이 아니라 **보고 날짜를 승인일로 추정한 것**이다. “어제/지난주 승인”처럼 채팅 날짜와 다름이 드러나지만 정확한 날짜를 정할 수 없으면 보류한다. `의료인`과 신체검사는 별도 항목으로 판단하고, 본문에서 비자 차수가 확인되지 않으면 퍼스트로 자동 지정하지 않고 보류한다. 한 필수 필드라도 불확실하면 `hold`로 둔다.

## 검증 관문

성별 제공·미제공 가입, state/PKCE·CSRF 실패, 갱신 재사용·동시성, 타인 사례 404, 회원 사례 즉시 공개·철회 즉시 제외·철회 이력과 같은 차수 재등록, 대기 등록·재확인 날짜의 서버 설정과 일반 수정 시 날짜 유지, 앞 차수 대기 중 다음 차수 거부 및 앞 차수 미등록 허용, 회원 차수별 유일성 및 87/88일·178/179일 경계와 앞 차수 사후 수정, 120/121일 경계, 출처 동일 집계, 같은 최대 신청일의 승인일, 빈 그룹·평균 표본, 동일 원본 멱등성, 모호한 후보 보류, 누락 비삭제, 오류 시 전체 롤백, 회원 사례 변경 차단을 테스트한다. 실제 빌드·테스트 종료 코드로만 Phase 성공을 판정한다.
