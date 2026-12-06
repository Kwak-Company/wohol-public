# ADR-008: Terraform으로 AWS 인프라를 코드 관리하고 CI에서 적용

**상태:** 채택
**날짜:** 2026-09-26

## 맥락

첫 배포는 단일 EC2와 주변 AWS 리소스(네트워크, 보안 그룹, IAM, S3, ECR, Elastic IP)가 필요하다. 콘솔 클릭이나 일회성 CLI로 만들면 변경 이력과 재현성이 없다. 앱 배포는 ADR-006의 GitHub Actions가 맡지만, 이 파이프라인이 동작하려면 EC2와 GitHub OIDC 역할이 먼저 있어야 한다.

## 결정

AWS 리소스는 저장소의 `infra/`에 Terraform으로 정의한다. 콘솔이나 임시 CLI로 만든 리소스를 그대로 두지 않는다.

1. **부트스트랩 (`infra/bootstrap`)**: Terraform 상태를 보관할 S3 버킷과 GitHub OIDC 공급자를 만든다. CI가 돌기 전에 필요하므로 운영자 PC에서 IAM Identity Center 자격증명으로 한 번 적용하고, 이후 상태를 S3 백엔드로 옮긴다.
2. **본 인프라 (`infra/main`)**: 상태는 S3(`use_lockfile`)에 둔다. 처음에는 운영자 PC에서 `plan`을 확인하고 `apply`한다.
3. **CI 전환**: 첫 배포가 검증된 뒤 인프라 적용을 GitHub Actions로 옮긴다. PR에서는 `plan`만 실행해 결과를 남기고, `main` 병합 뒤 GitHub Environment의 수동 승인을 거쳐 `apply`한다. `plan`용 역할은 읽기 전용, `apply`용 관리자급 역할은 `main` 브랜치와 해당 Environment에서만 OIDC로 가정할 수 있게 조건을 건다.
4. 서버·DB·EBS 같은 핵심 리소스에는 `prevent_destroy`를 둔다.

앱 배포용 CI 역할은 이 결정과 별개로 ADR-006대로 대상 인스턴스의 Run Command 실행과 ECR 푸시 권한만 갖는다.

## 이유와 영향

인프라 변경이 Git 이력과 PR 검토에 남고, `main`의 코드가 실제 AWS 상태와 일치한다. 재현과 삭제가 쉽다. 반면 관리자급 권한이 CI에 생기므로 브랜치·Environment 조건과 승인, `prevent_destroy`, 상태 버킷 보호가 필요하다. 초반에는 로컬에서 코드를 자주 고치므로 CI 전환을 첫 배포 이후로 미룬다. 상태 파일에는 민감한 값이 들어갈 수 있어 버킷을 암호화하고 공개를 막으며 버전을 보관한다.

## 대안

- **콘솔 수동 구성**: 빠르지만 이력과 재현성이 없다.
- **AWS CLI 스크립트**: 재실행·삭제 관리가 수작업이다.
- **처음부터 CI에서만 적용**: 부트스트랩 자원이 먼저 필요하고 초기 디버깅 반복이 느리다.
- **CDK/CloudFormation**: AWS 전용이며 이 프로젝트에서 별도 언어·도구 학습이 더 든다.
