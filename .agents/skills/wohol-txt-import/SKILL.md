---
name: wohol-txt-import
description: Use when the operator asks to import, inject, or update visa cases from an exported KakaoTalk room TXT into the production site (TXT 주입, 톡방 사례 넣기, 데이터 밀어넣기), or to draft the reviewed JSONL for admin-import preview/confirm.
---

# 톡방 TXT 사례 주입

운영자가 내보낸 카카오톡 TXT를 읽고 검토 JSONL을 만들어 운영 API로 미리보기 → 확정한다. 판정(신규·갱신·보류)은 이 스킬을 쓰는 에이전트가 초안을 만들고 운영자가 승인한다. CLI와 API는 판정을 만들지 않는다.

배경: `apps/api/README.md` "누적 TXT 주입", ADR-012(체크포인트), ADR-014(관리자 API 키). 사고 대응: `docs/개발/operations/ADMIN_KEY_RUNBOOK.md`.

## 준비 확인

- 관리자 API 키가 `~/.wohol-admin-key`에 있거나 `WOHOL_ADMIN_KEY`가 설정돼 있어야 한다. 없으면 멈추고 운영자에게 런북 "발급"을 안내한다. **키 파일 내용은 출력하지 않는다.** 존재 여부만 `Test-Path`로 본다.
- DB 터널은 필요 없다. 모든 명령은 저장소 루트에서 `node apps/api/scripts/admin-import.mjs ...`로 운영 API(`https://wohol.co.kr`)를 호출한다.
- 작업 파일(원본 TXT, JSONL, 사례 목록)은 **저장소 밖** `~/wohol-imports/<YYYY-MM-DD>-<방 이름>/`에 둔다. 회원 닉네임과 대화 원문이 들어 있으므로 저장소에 두거나 커밋하지 않는다.
- 먼저 운영자에게 확인한다: 원본 TXT 경로, 실제 톡방 이름(`--room`, 매번 같은 문자열), 이 방을 처음 넣는지 여부.

## 절차

### 1. 기존 TXT 사례 목록 받기

```powershell
node apps/api/scripts/admin-import.mjs cases | Out-File -Encoding utf8 "$HOME\wohol-imports\<폴더>\txt-cases.json"
```

PowerShell 5.1에서 `>`는 UTF-16으로 저장하므로 쓰지 않는다. 각 항목은 `id`, `version`, `visaStage`, `medicalWorkPlanned`, `status`, `gender`, `appliedOn`, `approvedOn`, `lastPendingConfirmedOn`이다. 갱신 후보를 찾을 때 쓴다.

### 2. 원본 TXT 읽기

- 메시지 머리줄은 `[닉네임] [오전|오후 H:mm] 본문`, 날짜 줄은 `YYYY년 M월 D일 ...요일` 또는 `--------------- YYYY년 ...` 형식이다(`apps/api/src/imports/txt-source.ts`).
- `messageRefs`의 `line:N`은 **원본 파일의 1부터 센 줄 번호이며, 근거 메시지의 머리줄**을 가리킨다. 여러 줄 메시지라도 머리줄 번호를 쓴다.
- 이미 넣은 구간(체크포인트 이전)의 줄은 참조할 수 없다. 처음 넣는 방이 아니면 새 메시지부터 읽는다. 어디부터 새 메시지인지 모르면 **줄바꿈 하나만 든 JSONL**(`[IO.File]::WriteAllText($p, "`n")`)로 미리보기를 먼저 돌려 `firstNewMessageLine`을 확인한다. 0바이트 파일은 API가 `rows: string required`로 거부한다. 이 후보 0건 미리보기는 확정하지 않는다.
- 내보낸 TXT는 모든 메시지에 그 사람의 **현재** 닉네임을 붙인다. 닉네임 문자열이 같으면 같은 사람으로 보되, 같은 닉네임이 "나갔습니다" 뒤에 다시 나오거나 각자 사진을 올리며 "저도"라고 하면 다른 사람일 수 있다. 판단이 안 서면 `hold`.
- 새 구간 시작 직전(같은 날 이미 처리한 구간)의 승인 보고를 함께 읽어, 이미 넣은 사람을 새 구간에서 다시 `new`로 넣지 않는다.

### 3. JSONL 작성

한 줄에 JSON 하나, UTF-8. 필드 정의의 원본은 `apps/api/src/imports/import.validation.ts`와 `apps/api/src/validation.ts`의 `validateCase`다. 의심되면 코드를 읽는다.

| decision | 필수 | 금지·조건 |
|---|---|---|
| `new` | `rowId`, `messageRefs`, `visaStage`(1·2·3), `appliedOn`, `medicalWorkPlanned`(bool), `status` | `targetCaseId` 금지 |
| `update` | `new`의 필수 + `targetCaseId`, `targetVersion`(1번 목록의 `id`, `version`) | 한 사례를 두 행이 갱신하면 409 |
| `hold` | `rowId`, `messageRefs`, `reason` | 사례로 만들지 않는다 |

상태별 날짜 규칙(`new`·`update`):
- `status: "approved"` → `approvedOn` 필수(신청일 ~ 오늘), `lastPendingConfirmedOn`은 넣지 않거나 `null`.
- `status: "pending"` → `lastPendingConfirmedOn` 필수(신청일 ~ 오늘, 그 메시지 날짜), `approvedOn`은 넣지 않거나 `null`.
- 날짜는 `YYYY-MM-DD`, 미래 날짜 불가.

선택: `approvalDateBasis`(`explicit` = 승인일을 직접 말함, `message_date` = 메시지 날짜로 추정), `evidenceNote`(판단 근거 한 줄), `gender`(`male`/`female`), `jobConfirmed`, `jobStartOn`(`jobConfirmed: true`일 때만), `urgentRequest`, `healthExamDone`, `additionalDocuments`. 그 밖의 키는 거부된다.

예:

```jsonl
{"rowId":"r1","decision":"new","messageRefs":["line:120"],"visaStage":1,"appliedOn":"2026-11-02","medicalWorkPlanned":false,"status":"pending","lastPendingConfirmedOn":"2026-11-20","evidenceNote":"11/2 신청, 아직 대기라고 함"}
{"rowId":"r2","decision":"update","targetCaseId":"00000000-0000-0000-0000-000000000000","targetVersion":3,"messageRefs":["line:210"],"visaStage":1,"appliedOn":"2026-10-20","medicalWorkPlanned":false,"status":"approved","approvedOn":"2026-12-01","approvalDateBasis":"explicit"}
{"rowId":"r3","decision":"hold","messageRefs":["line:305"],"reason":"기존 사례와 같은 사람인지 불확실"}
```

판정 원칙:
- 신청일·단계·의료 여부가 메시지에 분명할 때만 `new`/`update`. 추측이 필요하면 `hold`.
- 기존 사례와 같은 사람으로 보이면 `update`. 겹치는지 애매하면 `hold`. 같은 줄을 두 후보가 참조하면 거부된다.
- 이미 사례로 만든 줄을 `new`로 다시 넣으면 409다.

### 4. 미리보기

```powershell
node apps/api/scripts/admin-import.mjs preview --room "실제 톡방 이름" --source "<원본.txt>" --rows "<reviewed.jsonl>"
```

`--since "YYYY-MM-DD HH:mm"`(그 시각 포함 이후를 새 메시지로 봄):
- 처음 넣는 방: 없으면 파일 첫 메시지부터 처리한다. 앞부분을 건너뛰려면 붙인다.
- 시각 체크포인트가 있는 방: 붙이면 400(`since is not allowed`). 붙이지 않는다.
- 시각 체크포인트가 없는 옛 방(ADR-012 이전)에서 409 `Source prefix changed`가 나면: 운영자에게 시작 시각을 받아 한 번만 붙인다.

미리보기는 사례를 바꾸지 않는다(미리보기 배치 기록만 남는다). 운영자에게 다음을 요약해 보여준다:
- `batchId`
- `firstNewMessageAt`/`firstNewMessageLine` ~ `checkpointAfterConfirm`: 처리 범위
- `counts`(new·update·hold), `newMessageCount`
- `duplicateSuspects`, `omittedExistingTxtCaseCount`
- 행별 판정 요약 표(rowId, decision, 핵심 값, 근거 줄)

### 5. 확정 — 운영자 승인 후에만

운영 데이터가 바뀌는 단계다. 운영자가 이 미리보기 결과를 보고 확정하라고 명시적으로 답한 뒤에만 실행한다. 미리보기 뒤 JSONL을 고쳤다면 미리보기부터 다시 한다.

```powershell
node apps/api/scripts/admin-import.mjs confirm --room "실제 톡방 이름" --source "<원본.txt>" --rows "<reviewed.jsonl>" --batch <batchId>
```

결과의 `new`·`updated`·`held` 수를 보고하고, `node apps/api/scripts/admin-import.mjs stats`로 TXT 사례 수 변화를 확인한다. `alreadyConfirmed: true`면 같은 원본이 이미 확정된 것이다.

## 에러가 나면

추측해서 우회하지 않는다. 에러 메시지를 그대로 보여주고 멈춘다.

| 응답 | 뜻 | 할 일 |
|---|---|---|
| 400 `line:N` invalid JSON or field | JSONL 형식 또는 허용되지 않은 키 | 해당 행 수정 |
| 400 `messageRefs` ... before the checkpoint | 이미 처리한 구간을 참조 | 그 행 제거 또는 새 메시지로 근거 변경 |
| 409 Source starts after checkpoint | 내보낸 파일이 지난 처리 시각을 포함하지 않음 | 더 이전부터 내보낸 TXT 요청 |
| 409 Checkpoint messages ... differ | 경계 시각의 메시지가 다름 | 운영자에게 보고, 개발자 확인 |
| 409 Files changed since preview / Room checkpoint advanced | 미리보기 뒤 파일이나 방 상태가 바뀜 | 미리보기 다시 |
| 401 / 403 | 키 없음·폐기·관리자 해제 | 런북 "발급" 안내 |

잘못 확정했으면 직접 고치지 말고 런북 "유출이 의심될 때: 폐기 + 롤백"의 3~6단계(롤백 미리보기 → `--apply`)를 운영자와 함께 진행한다.

## 하지 않는 것

- 키 파일·`WOHOL_ADMIN_KEY` 값 출력, 대화·로그·메모에 기록
- 원본 TXT·JSONL·사례 목록을 저장소에 저장하거나 커밋
- 운영자 승인 없는 `confirm`
- 운영 DB 직접 수정(SQL)으로 사례 고치기
