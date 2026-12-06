# ADR-006: 단일 EC2의 백업과 독립 자동 배포

**상태:** 채택
**날짜:** 2026-09-25

## 맥락

첫 배포는 웹·API·PostgreSQL을 유료 EC2 한 대에서 운영한다. 계정 전체 월 예산 기준은 $100이고, 리소스 생성 전에 Budgets 알림 설정과 수신 확인이 필요하다. 웹과 API는 모노레포 안에서 변경을 따로 감지하고 서로 기다리지 않고 배포한다.

## 결정

PostgreSQL 논리 백업을 하루 한 번 만들고 S3에 업로드한다. 업로드 성공과 복구 가능 여부를 확인한다. **S3 백업은 3일이 지나면 자동 삭제**한다. 로컬 백업 파일도 3일 이내에 정리한다. 3일보다 오래된 데이터 오류는 이 백업으로 복구할 수 없고, 마지막 백업 이후 변경분은 손실될 수 있다. AWS 예산은 강제 지출 상한이 아니다.

웹과 API는 Docker Compose에서 서비스별 프로젝트·설정으로 분리하고 DB는 별도의 지속 서비스로 둔다. 이들이 통신할 내부 네트워크를 명시한다. GitHub Actions는 PR에서 영향받는 앱을 검사하고(2026-12-06부터 기본 꺼짐, ADR-018) `main`에 반영된 변경을 감지해 영향받는 서비스를 자동 배포한다. `apps/web/**`는 웹, `apps/api/**`는 API, 공통 의존성·배포 계약 변경은 영향받는 두 서비스, 문서만의 변경은 앱 배포를 하지 않는다. 웹과 API 빌드 및 배포 작업은 **병렬로 진행**한다. 각 서비스만 재생성하며 PostgreSQL 컨테이너는 앱 배포 때 재생성하지 않는다. 같은 서비스의 중복 배포만 직렬화한다. 공유 EC2의 CPU·메모리·디스크 여유가 동시 이미지 교체를 감당하는지 배포 전 확인한다.

배포 이미지는 커밋으로 식별하고 상태 확인 실패 시 해당 서비스의 이전 이미지로 되돌린다. API의 DB 마이그레이션은 API 배포에서 한 번만 실행하며 웹 배포가 기다리지는 않는다. 스키마 변경은 이전·새 앱이 공존 가능한 순서로 진행하고, 파괴적 변경은 별도 단계로 미룬다. 배포 시 장기 AWS 키 대신 GitHub OIDC의 임시 권한과 Systems Manager Run Command를 사용한다. 비밀 값은 저장소에 넣지 않는다.

운영자 EC2 접속은 Systems Manager Session Manager를 기본으로 한다. EC2 보안 그룹에 SSH(22), API, PostgreSQL 포트를 열지 않고 공개 웹 진입점에 필요한 HTTPS(443)와 HTTP에서 HTTPS로 전환·인증서 발급에 필요한 HTTP(80)만 연다. 단일 인스턴스를 인터넷에서 서비스해야 하므로 초기에는 퍼블릭 서브넷의 EC2를 사용하며, 인스턴스 프로파일과 SSM Agent의 외부 통신을 확인한다. EBS 암호화와 IMDSv2를 필수로 하고, 앱 컨테이너가 인스턴스 메타데이터와 DB 포트에 직접 불필요하게 접근하지 않도록 격리한다. 사람의 AWS 접근은 MFA와 최소 권한으로 제한하고 SSM 접속·배포 작업을 감사할 수 있게 한다. 구체적인 점검 목록은 `docs/개발/operations/EC2_SECURITY.md`에 둔다.

## 이유와 영향

S3 사본은 EC2 디스크 장애에서 백업을 분리하며 상시 서버 비용이 없다. S3는 저장량·요청량에 과금된다. 3일 보관은 비용과 저장량을 줄이지만 발견이 늦은 오류의 복구 범위를 제한한다. Docker Compose와 서비스별 배포는 한 서비스 변경 때 다른 서비스를 재시작하지 않는다. 같은 EC2를 쓰므로 병렬 배포의 자원 경합 가능성은 남는다.

## 배포 전 확인

- AWS Budgets 계정 전체 월 $100 알림 설정 및 이메일 수신 확인
- 리전, 인스턴스 크기, EBS·S3 용량과 실제 백업 크기로 월 비용 견적
- DB 백업 업로드·복원 시험과 앱별 배포·롤백 시험
- 실제 메모리·디스크 사용량으로 병렬 빌드·배포 가능 여부 확인
- Session Manager 접속·복구 경로, 보안 그룹 포트, TLS, IAM·MFA, OS 패치와 로그 설정 확인

## 참고

- [Amazon S3 요금](https://aws.amazon.com/s3/pricing/)
- [GitHub Actions OIDC로 AWS 접근](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws)
- [AWS Systems Manager Run Command](https://docs.aws.amazon.com/systems-manager/latest/userguide/run-command.html)
- [Docker Compose 운영 배포](https://docs.docker.com/compose/how-tos/production/)
- [EC2 보안 권장 사항](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-security.html)
- [Session Manager 접속](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/connect-with-systems-manager-session-manager.html)
