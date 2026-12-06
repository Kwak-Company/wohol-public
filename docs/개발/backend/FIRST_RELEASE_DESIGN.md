# 첫 공개 버전 백엔드 설계

이 문서는 `docs/기획/PRD.md`와 ADR-002·004·005·006의 개요다. 구체적인 경로·필드·제약·주입 계약은 `API_AND_DATA_CONTRACT.md`가 우선한다.

## 카카오 로그인과 세션

브라우저는 카카오 인가 화면으로 이동하고 NestJS 콜백이 인가 코드와 `state`를 검증한 뒤 서버에서 토큰을 교환한다. 기존 회원이면 `(provider, provider_subject)`로 조회하고 첫 로그인이라면 `users`와 `user_oauth_accounts`를 한 트랜잭션에서 생성한다. 카카오 성별 동의항목을 사용할 수 있고 응답에 값이 있으면 저장하며, 없으면 `NULL`로 두고 가입을 완료한다. 별도 성별 입력 화면은 없다. 서비스 액세스 JWT는 30분 만료이고 `HttpOnly`, `Secure` 쿠키에 둔다. 별도 갱신 토큰은 무작위 값으로 발급하고 DB에는 해시만 저장하며 갱신할 때 회전한다. 재사용된 이전 갱신 토큰은 거부한다. 쿠키 인증 쓰기 요청에는 실제 도메인 구조에 맞는 CSRF 방어를 적용한다. 카카오 토큰과 JWT 비밀키는 저장소나 브라우저 코드에 기록하지 않는다.

## 데이터 모델

| 테이블 | 핵심 컬럼 및 제약 | 목적 |
| --- | --- | --- |
| `users` | `id` PK, `gender` nullable, `created_at`, `updated_at` | 카카오가 성별 값을 제공할 때만 저장하며 공개 집계에 사용하지 않음 |
| `user_oauth_accounts` | `user_id` FK, `provider`, `provider_subject`, `(provider, provider_subject)` UNIQUE | 카카오 계정과 회원 연결 |
| `auth_refresh_tokens` | `id` PK, `user_id` FK, `token_hash` UNIQUE, `expires_at`, `revoked_at` | 갱신 토큰 회전·로그아웃 |
| `visa_cases` | `id` PK, `source`=`member`/`txt`, `owner_user_id` nullable FK, `visa_stage`=1/2/3, `applied_on` DATE, `medical_work_planned` boolean, `status`=`pending`/`approved`, `approved_on` nullable DATE, `last_pending_confirmed_on` nullable DATE, 선택 입력 필드, `created_at`, `updated_at` | 두 출처의 동일한 공개 집계 원천 |
| `visa_case_events` | `id` PK, `case_id` FK, 변경 전후 상태·날짜, `actor_kind`, `import_batch_id` nullable FK, `created_at` | 상태와 주요 날짜 변경 감사 이력 |
| `txt_import_batches` | `id` PK, 한글 `source_room_key`, 원본·정리 파일 해시, 방별 체크포인트, `created_at`, `confirmed_at`, 신규·갱신·보류 건수 | 동일 원본 확정 재실행 방지와 주입 이력 |
| `txt_import_candidates` | `id` PK, `batch_id` FK, 정리된 사례 필드, 원본 메시지 참조, `decision`=`new`/`update`/`hold`, `target_case_id` nullable FK | 주입 전 미리보기·판단 보류 기록 |
| `txt_visa_case_refs` | `case_id` FK, `batch_id` FK, 메시지 참조 및 지문, 조합 UNIQUE | TXT 사례의 배치별 근거와 갱신 후보 조회 |

`source=member`이면 `owner_user_id`가 반드시 있고 `source=txt`이면 없다. 승인 상태에는 `approved_on`이 필수이고, 대기 상태에는 `last_pending_confirmed_on`이 필수다. 상태와 날짜의 일치, 승인일이 신청일보다 빠르지 않음 등은 DB 제약과 입력 검증에서 확인한다. 의료 여부를 모르는 TXT 사례는 PRD에 따라 비의료(`false`)로 저장한다. 선택 입력 필드는 PRD에 열거된 항목만 명시적 컬럼으로 둔다. 성별과 원문 닉네임은 공개 응답에 포함하지 않는다.

집계와 주입 후보 조회에 맞춰 `visa_cases(source)`, `visa_cases(visa_stage, medical_work_planned, applied_on)`, `visa_cases(status, last_pending_confirmed_on)`, `txt_visa_case_refs`의 메시지 참조에 인덱스를 둔다. 인덱스는 중복 판단을 대신하지 않는다.

## 공개 현황 계산

승인 사례는 전부 집계한다. 대기 사례는 조회일을 기준으로 마지막 대기 확인 후 120일 이내인 경우만 현재 대기 건수와 목록에 포함한다. 경계 날짜는 날짜 단위로 계산해 120일째 포함, 121일째 제외한다. 대기 제외는 사례 삭제나 거절 상태가 아니다. 차수와 의료 여부별 핵심 신청일은 승인 사례 중 최대 `applied_on`이며 그 사례의 승인일을 함께 반환한다. 같은 최대 신청일에 복수 사례가 있으면 신청일별 묶음의 최근 승인일을 표시한다. 평균 승인 기간은 유효한 승인 사례의 `approved_on - applied_on` 일수 평균과 표본 수다. 공개 조회는 `source`를 필터링하거나 노출하지 않는다.

## 누적 TXT 주입

운영자는 TXT를 AI 도움으로 정리하고 `txt_import_candidates`에 적재해 신규·갱신·보류 미리보기를 확인한다. 같은 파일 해시는 다시 확정할 수 없다. 과거 메시지의 닉네임·표기·일부 줄이 바뀔 수 있어 메시지 지문만으로 같은 사람을 단정하지 않는다. 신청일·차수·의료 여부가 같다는 이유만으로 자동 병합하지 않는다. 근거가 분명한 후보만 `target_case_id`로 갱신하고 상태 변경을 `visa_case_events`에 남긴다. 애매한 후보는 보류하거나 별개 사례로 추가한다. 새 누적 파일에 나오지 않은 기존 TXT 사례는 유지한다. 회원 사례는 TXT 주입 대상에서 제외한다. 확정은 단일 DB 트랜잭션으로 처리하며, 실패하면 배치의 데이터 변경을 전부 롤백한다.

주입 미리보기는 전체 TXT의 줄 수, 원본 해시, 신규·갱신·보류 수, 기존 사례와의 상태 변경 및 누락 의심을 보여준다. AI 정리 결과는 사실 확인을 거친 입력이지 신원 확인 수단이 아니다. 공개 수치에는 일부 중복이 있을 수 있다.
