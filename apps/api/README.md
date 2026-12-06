# 워홀닷컴 API

NestJS API와 Prisma 모델 기반 PostgreSQL 마이그레이션입니다. 모든 경로는 `/api/v1` 아래에 있습니다. 계약은 `docs/개발/backend/API_AND_DATA_CONTRACT.md`를 따릅니다.

## 실행

`apps/api/.env.example`의 이름을 참고해 환경 변수를 로컬 `.env.local` 또는 실행 환경의 비밀 저장소에 설정합니다. 앱은 환경 파일을 직접 읽지 않으므로 실행 셸 또는 배포 환경에서 주입해야 합니다. `DATABASE_URL`은 API 실행 계정, 마이그레이션 명령에서는 DDL 권한 계정의 연결 URL이어야 합니다.

```bash
pnpm install
pnpm build
pnpm --filter api migrate
pnpm --filter api start
```

`GET /api/v1/health`로 프로세스를 확인합니다. 공개 프록시는 `/api`를 이 앱으로 전달해야 합니다. 쿠키와 CSRF는 `PUBLIC_ORIGIN`에 지정한 같은 출처의 HTTPS 프록시를 전제로 합니다. 카카오 리디렉션 주소는 `KAKAO_REDIRECT_URI`와 카카오 개발자 콘솔에 똑같이 등록해야 합니다.

DB 모델은 `prisma/schema.prisma`에 있습니다. `pnpm build`는 Prisma Client를 생성합니다. `pnpm --filter api prisma:validate`로 모델을 DB 연결 없이 검증할 수 있습니다. `pnpm --filter api migrate`는 새 DB에 기준 마이그레이션을 적용하고, 기존 네 SQL 마이그레이션을 완료한 DB는 기록을 확인한 뒤 Prisma 이력으로 연결합니다. 변경 SQL은 배포 전에 검토해야 합니다. Prisma 모델이 지원하지 않는 `CHECK` 제약은 마이그레이션 SQL에 둡니다.

## 누적 TXT 주입

운영자가 원본 TXT를 검토하고 UTF-8 JSONL을 별도로 작성합니다. AI 해석과 신규·갱신·보류 판정은 운영자 검토 단계에서 하며 CLI는 판정을 만들지 않습니다. `source_room_key`에는 실제 톡방 이름을 사용합니다. `messageRefs`는 해당 원본 TXT에서의 `line:123` 형식입니다. 갱신에는 기존 TXT 사례의 `targetCaseId`와 `targetVersion`이 필요합니다.

```bash
pnpm --filter api import:txt preview --room '실제 톡방 이름' --source export.txt --rows reviewed.jsonl [--since 'YYYY-MM-DD HH:mm']
pnpm --filter api import:txt confirm --room '실제 톡방 이름' --source export.txt --rows reviewed.jsonl --batch '미리보기에서 받은 UUID'
```

방별 체크포인트는 마지막으로 처리한 메시지 시각이다(ADR-012). 새 파일은 그 시각을 포함하기만 하면 어느 기기에서 내보냈든 이어 받습니다. 시각 체크포인트가 없는 기존 방은 처음 한 번 `--since`로 시작 시각을 지정합니다. 운영 서버에서는 `scripts/admin-import.mjs`의 `cases`·`preview`·`confirm`으로 같은 일을 합니다. 인증은 관리자 API 키(`~/.wohol-admin-key` 또는 `WOHOL_ADMIN_KEY`)를 쓰고, 키가 없으면 로그인 쿠키를 씁니다.

관리자 API 키 발급·폐기(`admin:key`)와 특정 시각 이후 TXT 주입 되돌리기(`admin:rollback`)는 운영 DB에 `wohol_ops`로 연결해서 실행합니다. 절차는 `docs/개발/operations/ADMIN_KEY_RUNBOOK.md`를 따릅니다.

미리보기에는 파일 해시·메시지 체크포인트(`firstNewMessageAt`, `checkpointAfterConfirm`)·후보 수·갱신 전후·중복 및 누락 의심을 표시합니다. 확정은 파일 해시와 직전 확정 체크포인트를 재확인한 뒤 단일 트랜잭션에서 실행합니다. 원본 TXT, 닉네임, 카카오 토큰은 DB에 저장하지 않습니다. 동일 원본 재확정은 기존 결과를 반환합니다. 기존 사례와 모호하게 겹치는 후보는 JSONL에서 `hold`로 분류해 검토하십시오.

## 테스트

테스트 전용 PostgreSQL 데이터베이스에 `migrate`를 실행한 뒤 `DATABASE_URL`을 그 DB로 지정하고 `pnpm --filter api test`를 실행합니다. 테스트는 해당 DB의 앱 테이블을 초기화하므로 운영 DB를 지정하면 안 됩니다. 카카오 네트워크 호출은 테스트에서 모의 응답으로 검증합니다. DB 연결 없이 실행하는 응답 테스트는 `pnpm --filter api test:unit`입니다.

API 경로는 `packages/contracts/src/index.ts`에 모아 API와 웹에서 함께 사용합니다. 정적 분석은 루트의 `pnpm lint`로 실행합니다.
