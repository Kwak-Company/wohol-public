# 워홀닷컴

https://wohol.co.kr/

<p align="center">
  <img src="apps/web/public/warhol-logo.png" alt="워홀닷컴 비행기 로고" width="480">
</p>

호주 워킹홀리데이(subclass 417)를 준비하거나 떠난 한국 워홀러를 위한 서비스입니다. 등록된 사례로 신청일별 비자 승인 현황을 보여주고, 신청 방법·세컨 비자 근무일·현지 생활 정보를 근거 링크와 함께 정리합니다.

사이트의 승인 수치는 회원이 등록하거나 운영자가 정리한 사례의 현황입니다. 호주 정부의 전체 통계나 개인의 승인 예정일이 아닙니다.

## 기능

| 메뉴 | 경로 | 내용 |
| --- | --- | --- |
| 승인 현황 | `/` | 퍼스트·세컨·서드 차수별, 의료·비의료별 승인된 마지막 신청일, 신청일별 승인·대기 건수, 평균 승인 일수, 월별 승인 소식 |
| 신청 따라하기 | `/guides/apply-417` | ImmiAccount에서 417 비자를 신청하는 화면별 안내 |
| 근무일 계산기 | `/second-visa-calculator` | 근무 기록으로 세컨·서드 비자 인정 일수와 2027-02-28 제도 변경 전후 신청 경로 판정. 로그인 회원은 기록 저장 |
| 호주 뉴스 | `/briefing` | 워홀러에게 영향을 주는 호주 소식을 매주 원문 링크·확인일과 함께 정리 |
| 워홀 정보 | `/guides` | 세컨·서드 변경, 쉐어하우스, 첫 일자리, 세금·TFN·슈퍼, 보험, 운전면허 등 가이드. 조회수와 회원 댓글 |
| 링크 모음 | `/links` | 구인·쉐어·한인 커뮤니티 사이트 |

그 밖에 카카오 로그인 회원가입, 내 사례 등록·수정·철회, 마이페이지, 피드백, 운영자 전용 대시보드(`/admin`)가 있습니다.

비자 규칙·세금·정책처럼 외부 사실에 기대는 내용은 화면에 근거 링크와 확인일을 보여주고, 같은 출처를 [`docs/sources/`](docs/sources/)에 기록합니다.

## 기술 스택

| 영역 | 사용 기술 |
| --- | --- |
| 프론트엔드 | Next.js 15 (App Router), React 19, TypeScript |
| 백엔드 | NestJS 11, Prisma 7, PostgreSQL 17 |
| 인증 | 카카오 로그인 + JWT ([ADR-004](docs/개발/adr/0004-kakao-jwt-auth.md)) |
| 콘텐츠 | 가이드·주간 브리핑을 저장소의 Markdown으로 관리하고 빌드 때 검사 ([ADR-013](docs/개발/adr/0013-guide-content-in-repo.md), [ADR-017](docs/개발/adr/0017-weekly-briefing-content.md)) |
| 인프라 | AWS EC2(ARM) 한 대, Docker Compose, Caddy, Terraform ([ADR-008](docs/개발/adr/0008-terraform-infrastructure.md), [ADR-009](docs/개발/adr/0009-production-deployment-choices.md)) |
| 배포 | GitHub Actions → ECR → SSM Run Command, 변경된 서비스만 배포 ([ADR-006](docs/개발/adr/0006-backup-deployment.md)) |
| 분석 | GA4 ([ADR-010](docs/개발/adr/0010-ga4-web-analytics.md)) |

## 구조

| 경로 | 역할 |
| --- | --- |
| `apps/web/` | Next.js 프론트엔드. 가이드는 `content/guides/`, 주간 브리핑은 `content/briefings/` |
| `apps/api/` | NestJS 백엔드와 Prisma 스키마·마이그레이션 |
| `packages/contracts/` | 웹과 API가 함께 쓰는 API 계약 타입 |
| `deploy/` | 서버의 Compose 파일, Caddy 설정, 배포·백업 스크립트 |
| `infra/` | AWS 인프라 Terraform (`bootstrap/`: 상태 버킷·OIDC, `main/`: 서버·네트워크·ECR·IAM) |
| `docs/` | 제품 요구사항([PRD](docs/기획/PRD.md)), [아키텍처](docs/개발/ARCHITECTURE.md), [ADR](docs/개발/adr/), 프론트·백엔드 문서, 출처 대장, 운영 문서 |
| `phases/` | 요구사항별 구현 단계와 진행 상태 |
| `.agents/skills/` | 저장소 스킬 (harness, TXT 사례 주입, 주간 뉴스 작성 등) |
| `scripts/execute.py` | Claude Code CLI 기반 단계 실행기 |
| `AGENTS.md` | 에이전트 공통 지침. 앱별 지침은 각 앱 아래에 있습니다. |

## 로컬 개발

Node.js 24와 pnpm 11이 필요합니다.

```bash
pnpm install
pnpm build          # 전체 빌드
pnpm lint           # ESLint + Prettier 검사
pnpm --filter web dev
```

API는 `apps/api/.env.example`에 적힌 환경 변수(PostgreSQL 주소, JWT 비밀 값, 카카오 키 등)를 셸에 지정한 뒤 실행합니다. 웹 환경 변수는 `apps/web/.env.example`에 있습니다. 로컬 값은 Git이 무시하는 `.env.local`에 두고 저장소에 올리지 않습니다.

```bash
pnpm --filter api start        # 빌드된 API 실행 (dist/main.js)
pnpm --filter api migrate      # 마이그레이션 적용
pnpm --filter api test:unit    # 단위 테스트
pnpm --filter api test         # 통합 테스트 (전용 테스트 DB 필요, 테이블을 초기화함)
pnpm --filter web check:guides     # 가이드 머리말·근거 검사
pnpm --filter web check:briefings  # 주간 브리핑 검사
```

자세한 내용은 [프론트엔드 문서](docs/개발/frontend/README.md), [백엔드 문서](docs/개발/backend/README.md), [배포 문서](docs/개발/operations/DEPLOYMENT.md)를 참고하세요.

## 서버 스펙

2026-11-26 AWS에서 확인한 운영 서버입니다. 인프라는 [`infra/main/`](infra/main/)의 Terraform으로 관리합니다.

| 항목 | 값 |
| --- | --- |
| 인스턴스 | EC2 `wohol-app`, `t4g.small` (ARM64 Graviton2, 2 vCPU, 2 GiB RAM) |
| 리전 | `ap-northeast-2a` (서울) |
| OS | Amazon Linux 2023 (arm64) |
| 루트 디스크 | EBS gp3 20 GiB (`/dev/xvda`, 3000 IOPS, 125 MB/s) |
| 데이터 디스크 | EBS gp3 20 GiB `wohol-data` (`/dev/sdf`, 3000 IOPS, 125 MB/s) |
| 네트워크 | 탄력적 IP 1개, 보안 그룹 `wohol-web` (80·443만 허용, SSH 없음) |
| IAM | 인스턴스 프로필 `wohol-ec2` |

인스턴스 타입은 같은 ARM 계열(t4g) 안에서만 올려야 이미지를 다시 빌드하지 않아도 됩니다. 운영자 접속은 SSM Session Manager로만 합니다.

## 개발 흐름

[harness_framework](https://github.com/jha0313/harness_framework)를 참고했습니다. Claude Code에서는 `/harness`, Codex에서는 `$harness`로 저장소 스킬을 호출합니다. 스킬은 요구사항의 계획 파일을 만들고, [`scripts/execute.py`](scripts/execute.py)가 Claude Code CLI(`claude -p`)로 단계를 실행합니다([ADR-016](docs/개발/adr/0016-step-runner-claude-code.md)).

커밋 메시지는 [커밋 규칙](docs/개발/COMMIT_CONVENTION.md)을 따릅니다.
