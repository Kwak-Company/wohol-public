# Step 5 — parallel-cicd

## 현재 상태와 읽을 자료

Step 4의 Compose·백업 결과를 먼저 확인한다. `docs/개발/adr/0006-backup-deployment.md`, `docs/개발/adr/0008-terraform-infrastructure.md`, `docs/개발/adr/0009-production-deployment-choices.md`, `docs/개발/operations/EC2_SECURITY.md`, `docs/개발/ARCHITECTURE.md`, `docs/개발/COMMIT_CONVENTION.md`, `phases/first-release-foundation/index.json`, `scripts/README.md`를 읽는다. 현재 `.github/workflows/`와 `.github/scripts/`에 구현 파일이 있으므로 동작과 검증 이력을 먼저 대조한다.

## 작업

1. `.github/workflows/ci.yml`, `.github/workflows/deploy.yml`, `.github/scripts/detect-changes.sh`에서 PR 검증과 `main` 배포의 변경 경로 분류를 확인한다. `apps/web/**` 변경은 웹, `apps/api/**` 변경은 API, `packages/contracts/**`·루트 의존성·배포 공통 파일 변경은 영향받는 두 서비스를 실행한다. 문서만 변경된 경우 앱 배포를 건너뛴다. 웹·API job은 병렬이며 서비스별 중복 실행만 직렬화한다.
2. 커밋별 이미지 태그를 만들고 각 서비스만 교체한다. 서비스별 health 확인과 실패 시 해당 서비스의 이전 이미지 복귀를 구현한다. API 마이그레이션은 API 배포에서 한 번만 실행하고 실패하면 새 API를 활성화하지 않는다. DB 컨테이너는 앱 배포 경로에서 재생성하지 않는다. 스키마 변경은 이전·새 앱이 공존하는 순서로 진행한다.
3. GitHub OIDC의 임시 AWS 권한과 SSM Run Command를 사용한다. 필요한 IAM 범위와 GitHub 환경 설정 항목을 문서화하고 비밀 값은 저장소에 넣지 않는다. 실제 AWS 계정 연결·첫 배포는 Budgets 알림 수신과 Step 4의 운영 점검 뒤 별도 실행한다.
4. 변경 경로별 job 선택, 웹·API 동시 변경, 문서만 변경, 같은 서비스의 중복 배포, health 실패와 롤백, 마이그레이션 실패의 동작을 자동 테스트와 실제 워크플로 실행 결과로 검증한다. 로컬 테스트는 원격 AWS 연결 없이 실행 가능하게 한다.

## 완료 조건과 검증

- `phases/first-release-foundation/index.json`의 Step 5 `verify` 명령을 실제 파일 경로에 맞춰 모두 종료 코드 0으로 실행한다. GitHub Actions 파일의 경로 필터·동시성·롤백 동작과 API 마이그레이션 실패 경로를 확인한다.
- 원격 CI 실행, OIDC·SSM 연결, 실제 배포·롤백은 계정 연결 후 결과를 확인한다. 계정 연결 또는 Budgets 알림 확인이 없어 이 검증을 수행할 수 없다면 하네스 실행기에 `[HARNESS_BLOCKED]`와 구체적 사유를 반환한다. 로컬 검증만으로 Phase를 완료 처리하지 않는다.
