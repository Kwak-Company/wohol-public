# 워홀닷컴

https://wohol.co.kr/

<p align="center">
  <img src="apps/web/public/warhol-logo.png" alt="워홀닷컴 비행기 로고" width="480">
</p>

한국 사용자를 위한 워킹홀리데이 서비스입니다. 현재는 제품 기능 구현 전의 모노레포·Codex 작업 구조를 준비하고 있습니다.

## 구조

| 경로 | 역할 |
| --- | --- |
| `apps/web/` | Next.js 프론트엔드 |
| `apps/api/` | NestJS 백엔드 |
| `docs/` | 제품 요구사항, 설계, ADR |
| `phases/` | 요구사항별 구현 단계와 진행 상태 |
| `.agents/skills/harness/` | 프로젝트 스킬 harness (Claude Code `/harness`, Codex `$harness`) |
| `scripts/execute.py` | Claude Code CLI 기반 단계 실행기 |
| `AGENTS.md` | Codex 공통 지침. 앱별 지침은 각 앱 아래에 있습니다. |

## 서버 스펙

2026-11-26 AWS에서 확인한 운영 서버입니다. 인프라는 [`infra/main/`](infra/main/)의 Terraform으로 관리합니다.

| 항목 | 값 |
| --- | --- |
| 인스턴스 | EC2 `wohol-app`, `t4g.small` (ARM64 Graviton2, 2 vCPU, 2 GiB RAM) |
| 리전 | `ap-northeast-2a` (서울) |
| OS | Amazon Linux 2023 (arm64) |
| 루트 디스크 | EBS gp3 20 GiB (`/dev/xvda`, 3000 IOPS, 125 MB/s) |
| 데이터 디스크 | EBS gp3 20 GiB `wohol-data` (`/dev/sdf`, 3000 IOPS, 125 MB/s) |
| 네트워크 | 탄력적 IP 1개, 보안 그룹 `wohol-web` |
| IAM | 인스턴스 프로필 `wohol-ec2` |

인스턴스 타입은 같은 ARM 계열(t4g) 안에서만 올려야 이미지를 다시 빌드하지 않아도 됩니다.

## 다음 순서

1. `docs/PRD.md`에 첫 사용자 흐름과 MVP 범위를 정합니다.
2. Next.js와 NestJS 앱을 생성하고 실제 빌드·테스트 명령을 연결합니다.
3. 첫 요구사항을 `phases/`의 단계 파일로 나누어 구현합니다.

개발 흐름은 [harness_framework](https://github.com/jha0313/harness_framework)를 참고했습니다. Claude Code에서는 `/harness`, Codex에서는 `$harness`로 저장소 스킬을 호출합니다. 스킬은 요구사항의 계획 파일을 만들고, [`scripts/execute.py`](scripts/execute.py)가 Claude Code CLI(`claude -p`)로 step을 실행합니다([ADR-016](docs/adr/0016-step-runner-claude-code.md)).

커밋 메시지는 [커밋 규칙](docs/COMMIT_CONVENTION.md)을 따릅니다.
