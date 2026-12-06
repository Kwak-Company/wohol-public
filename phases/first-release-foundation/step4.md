# Step 4 — backup-and-compose

## 현재 상태와 읽을 자료

Step 0–3의 앱 코드는 구현됐고 이 단계는 `pending`이다. `phases/first-release-foundation/RESULTS.md`, `docs/개발/adr/0003-first-deployment-hosting.md`, `docs/개발/adr/0006-backup-deployment.md`, `docs/개발/adr/0009-production-deployment-choices.md`, `docs/개발/operations/EC2_SECURITY.md`, `docs/개발/ARCHITECTURE.md`, `apps/api/README.md`, `apps/api/.env.example`, `apps/web/README.md`, `docs/개발/COMMIT_CONVENTION.md`를 읽는다. 현재 `deploy/`와 `infra/`에 구현 파일이 있으므로 실제 파일과 검증 이력을 먼저 대조한다.

## 작업

1. `deploy/{web,api,db,proxy}/compose.yml`, 앱 Dockerfile, `deploy/scripts/`, `deploy/systemd/`를 점검하고 빠진 설정이나 운영 절차를 보완한다. 웹·API·DB의 서비스별 Compose 프로젝트와 내부 네트워크, DB 데이터 영속성, Caddy의 `/api` 전달과 같은 출처 쿠키 조건을 확인한다. DB의 `127.0.0.1:5432` 바인딩은 SSM 포트 포워딩용이며 인터넷 공개 포트와 구분한다.
2. `deploy/scripts/backup.sh`와 systemd 타이머를 기준으로 하루 한 번 PostgreSQL 논리 백업, 성공한 파일만 S3 업로드, 실패 시 비정상 종료, 로컬·S3 3일 보관을 확인한다. 암호화·비공개 버킷·최소 권한과 별도 DB 복원 리허설 절차를 검증하고 결과를 기록한다.
3. `infra/`와 `docs/개발/operations/EC2_SECURITY.md`를 대조해 SSM 접속, 공개 80/443 포트, TLS, EBS 암호화, IMDSv2, IAM·MFA, 패치·감사 로그를 확인한다. AWS Budgets 계정 전체 월 $100 알림 수신 여부, 실제 비용과 서버 메모리 사용량을 기록한다. 운영 리소스의 변경은 검토된 Terraform 계획을 따른다.

## 완료 조건과 검증

- `phases/first-release-foundation/index.json`의 Step 4 `verify` 명령을 실제 Compose 경로와 실행 환경에 맞게 확인하고 모두 종료 코드 0으로 실행한다. 검증에 필요한 비밀 값 없는 예시 환경 변수를 제공하고 실행 방법을 적는다.
- DB 영속성, 앱별 단독 재생성, 비공개 포트, 백업 실패 처리, 3일 보관, 복원 리허설, SSM·공개 포트 점검이 파일과 절차에서 확인된다. 실제 AWS 업로드·복원·접속은 계정 연결 후 별도로 검증하며 미실행 사실을 결과에 기록한다.
