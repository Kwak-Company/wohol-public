# 배포와 운영 절차

결정 배경은 `docs/개발/adr/0003`, `0006`, `0008`, `0009`, 접근·보안 원칙은 `docs/개발/operations/EC2_SECURITY.md`를 따른다.

## 구성

| 항목 | 값 |
| --- | --- |
| 도메인 | `wohol.co.kr` (가비아 DNS, `@`와 `www`가 Elastic IP를 가리킨다. `www`는 루트로 리다이렉트) |
| 서버 | 서울 `t4g.small` 한 대(`i-05bde0fe9f7ef375f`). Docker Compose 프로젝트 4개: `wohol-proxy`, `wohol-web`, `wohol-api`, `wohol-db` |
| 네트워크 | `wohol-edge`(프록시·웹·API), `wohol-db`(API·DB, 외부 통신 없음), `wohol-dbadmin`(DB의 `127.0.0.1:5432` 게시 전용) |
| 인프라 코드 | `infra/bootstrap`(상태 버킷, GitHub OIDC 공급자), `infra/main`(나머지). 상태는 S3 `wohol-terraform-state` |
| 이미지 | ECR `wohol/web`, `wohol/api`. 태그는 커밋 SHA이고 덮어쓸 수 없다 |

## 자동 배포

`main`에 push하면 `.github/workflows/deploy.yml`이 변경된 서비스만 배포한다.

- `apps/api/**` → API, `apps/web/**` → 웹, `packages/**`·잠금 파일·루트 패키지 설정 → 둘 다, `deploy/proxy/**` → 프록시. 문서만 바뀌면 배포하지 않는다.
- 웹과 API는 병렬로 진행하고, 같은 서비스의 중복 배포만 직렬화한다.
- 흐름: OIDC 임시 권한 → ARM 이미지 빌드·ECR 푸시 → `deploy/` 묶음을 S3에 업로드 → SSM Run Command로 서버에서 `deploy.sh` 실행 → 공개 주소 확인.
- API는 배포 전에 마이그레이션을 한 번 실행한다. 실패하면 앱 교체 전에 중단되어 기존 API가 계속 동작한다.
- 헬스 체크가 실패하면 서버 스크립트가 이전 이미지로 되돌린다.
- 수동 재배포: GitHub Actions의 Deploy 워크플로에서 `Run workflow`로 `api`, `web`, `proxy`를 고른다.
- DB 컨테이너는 앱 배포 때 재생성하지 않는다. DB 설정을 바꾸면 서버에서 `deploy.sh db`를 별도로 실행한다.
- PR에서는 `.github/workflows/ci.yml`이 영향받는 앱만 lint·빌드·테스트(임시 PostgreSQL)하고 이미지 빌드를 확인한다. 단, 기본은 꺼짐이고 저장소 변수 `CI_ENABLED=true`일 때만 돈다. 꺼져 있어도 Actions의 Run workflow로 전체 검사를 한 번 돌릴 수 있다(ADR-018).

## 비밀 값

원본은 SSM Parameter Store `/wohol/prod/*`(SecureString)이다. 배포할 때마다 `render-env.sh`가 서버의 `/opt/wohol/env/*.env`(권한 600, root 전용)로 만든다. 저장소, 이미지, 로그에는 두지 않는다. 값을 바꾼 뒤에는 해당 서비스를 재배포해야 반영된다.

| 이름 | 용도 |
| --- | --- |
| `POSTGRES_PASSWORD`, `DB_APP_PASSWORD`, `DB_MIGRATOR_PASSWORD` | DB 관리자, API 런타임, 마이그레이션 |
| `DB_READONLY_PASSWORD`, `DB_OPS_PASSWORD` | 운영자 접속용 조회 계정, 수정 계정 |
| `JWT_SECRET`, `KAKAO_CLIENT_ID`, `KAKAO_CLIENT_SECRET` | 인증 |
| `PUBLIC_ORIGIN`, `KAKAO_REDIRECT_URI` | 공개 주소, 카카오 콜백 |

## 운영자 접속

AWS 로그인은 IAM Identity Center(`aws sso login --profile wohol`)를 쓴다. SSH는 열지 않고 sshd도 꺼져 있다.

서버 셸:

```bash
aws ssm start-session --profile wohol --target i-05bde0fe9f7ef375f
```

## 로컬에서 DB 접속 (DataGrip)

DB 포트는 인터넷에 열려 있지 않다. 서버 안쪽 `127.0.0.1:5432`를 SSM 터널로 내 PC에 연결한다.

1. 터널을 열고 창을 그대로 둔다. 로컬 포트가 이미 쓰이면 `localPortNumber`를 바꾼다.

   ```bash
   aws ssm start-session --profile wohol --target i-05bde0fe9f7ef375f --document-name AWS-StartPortForwardingSession --parameters "portNumber=5432,localPortNumber=5432"
   ```

2. DataGrip 데이터 소스: Host `localhost`, Port `5432`(터널의 로컬 포트와 같게), Database `wohol`, 사용자 `wohol_readonly`. 비밀번호는 클립보드로 가져온다.

   ```powershell
   aws ssm get-parameter --profile wohol --region ap-northeast-2 --name /wohol/prod/DB_READONLY_PASSWORD --with-decryption --query Parameter.Value --output text | Set-Clipboard
   ```

3. 데이터를 넣거나 고칠 때만 사용자 `wohol_ops`(`DB_OPS_PASSWORD`)로 두 번째 연결을 만들고 트랜잭션 모드를 Manual로 둔다.

| 계정 | 권한 |
| --- | --- |
| `wohol_readonly` | SELECT만. 세션이 읽기 전용 트랜잭션이다 |
| `wohol_ops` | SELECT, INSERT, UPDATE, DELETE |

- 두 계정 모두 `auth_refresh_tokens`(토큰 해시)와 `user_oauth_accounts`(카카오 식별자)는 볼 수 없다. 스키마 변경은 마이그레이션으로만 한다.
- TXT 사례 주입은 이력·중복 검사가 필요하므로 `import:txt`(미리보기 후 확정)로 한다. 직접 INSERT는 이력 테이블과 어긋날 수 있다.
- 큰 변경 전에는 백업을 먼저 받는다: 서버에서 `/opt/wohol/backup.sh`.
- 관리자 API 키 발급·폐기와 유출 시 TXT 롤백은 `docs/개발/operations/ADMIN_KEY_RUNBOOK.md`를 따른다.

## 백업

매일 UTC 18:00(한국 03:00)에 `wohol-backup.timer`가 `backup.sh`를 실행한다. `pg_dump`를 S3 `wohol-db-backups/postgres/`로 올리고 크기와 아카이브 목차를 검증한다. 3일이 지나면 자동 삭제되므로 그보다 오래된 오류는 복구할 수 없다. 상태 확인은 서버에서 `systemctl status wohol-backup.service`이다.

## 서버 초기 설정과 정리

새 서버에는 `deploy/scripts/setup-server.sh`를 root로 한 번 실행한다(네트워크, 디렉터리, 백업 타이머, sshd 비활성화). `/opt/wohol/releases`는 최근 6개만 남긴다.
