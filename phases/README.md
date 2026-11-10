# 요구사항별 실행 단계

원본 `harness_framework`의 Phase 구조를 참고합니다. 하나의 Phase는 하나의 요구사항 또는 검증 가능한 기능 묶음입니다. Claude Code에서는 `/harness`, Codex에서는 `$harness`로 계획을 시작합니다. 각 step은 실행기가 Claude Code CLI로 실행합니다.

```text
phases/
  index.json
  <phase-name>/
    index.json
    step0.md
    step1.md
```

각 step에는 읽을 문서·코드, 작업 범위, 실제 실행 가능한 검증 명령과 완료 조건을 적습니다. `index.json`의 상태는 `pending`, `completed`, `error`, `blocked`를 사용합니다.

Phase별 `index.json` 예시:

```json
{
  "project": "워홀닷컴",
  "phase": "country-guide",
  "steps": [
    {
      "step": 0,
      "name": "guide-page",
      "status": "pending",
      "verify": [["pnpm", "--filter", "web", "build"]]
    }
  ]
}
```

`phases/index.json`에는 `{ "dir": "country-guide", "status": "pending" }`를 추가합니다. `step`은 0부터 연속 번호이고 `name`은 kebab-case입니다. `verify`는 비어 있지 않은 명령 목록이며, 각 명령은 셸 문자열이 아니라 실행 파일과 인수의 배열입니다. 위 검증 명령은 실제 패키지가 생긴 뒤 이름을 확인해 사용합니다. 실행기는 종료 코드 0만 성공으로 인정합니다.

`python scripts/execute.py country-guide`로 실행하고, 완료 후 원격 브랜치까지 올리려면 `--push`를 붙입니다. 실행 전 작업 트리는 깨끗해야 합니다. 실패·차단 step은 원인을 해결하고 상태를 `pending`으로 되돌리면 이어서 실행할 수 있습니다.
