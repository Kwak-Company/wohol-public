# 관리자 API 키 런북

관리자 API 키의 발급, 폐기, 유출 시 데이터 롤백 절차다. 결정 배경은 `docs/개발/adr/0014-admin-api-key.md`.

## 공통 준비: 운영 DB 연결

키 발급·폐기·롤백은 모두 운영 DB에 `wohol_ops`로 직접 연결해서 한다. 앱 화면이나 API로는 할 수 없다.

1. SSM 터널을 연다(`docs/개발/operations/DEPLOYMENT.md`의 "로컬에서 DB 접속"). 창은 그대로 둔다.
2. 다른 터미널에서 저장소를 빌드하고 연결 주소를 지정한다.

   ```bash
   pnpm install && pnpm --filter @whol/contracts build && pnpm --filter api build
   export DATABASE_URL="postgres://wohol_ops:<DB_OPS_PASSWORD>@localhost:5432/wohol"
   ```

   비밀번호는 SSM 파라미터 `/wohol/prod/DB_OPS_PASSWORD`에서 가져온다. 셸 기록에 남기지 않으려면 `read -s` 등으로 넣는다.

## 발급

1. 관리자 회원의 UUID를 찾는다: `SELECT id, nickname FROM users WHERE is_admin AND deleted_at IS NULL;`
2. 발급한다. 이름은 어느 기기용인지 알아보게 짓는다.

   ```bash
   pnpm --filter api admin:key issue --user <회원 UUID> --name "내 노트북"
   ```

3. 마지막 줄의 `whk_...` 키를 저장한다. **다시 볼 수 없다.**

   ```bash
   printf '%s' 'whk_...' > ~/.wohol-admin-key && chmod 600 ~/.wohol-admin-key
   ```

4. 확인: `node apps/api/scripts/admin-import.mjs stats`

## 목록 확인

```bash
pnpm --filter api admin:key list
```

`last_used_at`으로 마지막 사용 시각을 본다. 쓰지 않는 키는 폐기한다.

## 폐기

재배포는 필요 없다. 바로 다음 요청부터 401이 된다.

```bash
pnpm --filter api admin:key revoke --id <키 UUID>
```

CLI를 쓸 수 없으면 SQL로 한다: `UPDATE admin_api_keys SET revoked_at=now() WHERE id='<키 UUID>';`

그 회원의 모든 키를 한 번에 막으려면 `UPDATE users SET is_admin=false WHERE id='<회원 UUID>';`(403이 된다)

## 유출이 의심될 때: 폐기 + 롤백

키로 할 수 있는 일은 통계 조회와 TXT 주입뿐이다. 회원 정보와 회원이 직접 쓴 사례는 키로 바꿀 수 없다. 그래서 피해는 TXT 사례에 한정되고, **오염이 시작된 시각 이후의 TXT 주입을 통째로 지워** 되돌린다.

### 1. 즉시 폐기

위 "폐기"대로 해당 키를 폐기한다. 어느 키인지 모르면 모든 키를 폐기한다.

### 2. 백업

서버에서 `/opt/wohol/backup.sh`를 실행한다.

### 3. 오염 시작 시각 찾기

키별로 확정한 배치와 시각을 본다.

```sql
SELECT b.id, b.source_room_key, b.confirmed_at, b.new_count, b.update_count,
       k.name AS key_name, k.key_prefix
  FROM txt_import_batches b
  LEFT JOIN admin_api_keys k ON k.id = b.confirmed_by_key_id
 WHERE b.status = 'confirmed'
 ORDER BY b.confirmed_at DESC
 LIMIT 50;
```

- `key_name`이 비어 있으면 쿠키 로그인이나 `import:txt` CLI로 확정한 배치다.
- 내가 하지 않은 첫 배치의 `confirmed_at`, 또는 유출이 의심되는 시각을 기준으로 잡는다. 애매하면 더 이르게 잡는다. 정상 배치까지 지워져도 원본 TXT로 다시 넣으면 된다.

### 4. 미리보기

기본은 미리보기다. 아무것도 바꾸지 않는다.

```bash
pnpm --filter api admin:rollback --since 2026-12-04              # 한국 시간 그날 0시부터
pnpm --filter api admin:rollback --since 2026-12-04T09:00:00+09:00
```

출력에서 확인할 것:
- `batches`: 지울 배치 목록. 각 배치의 방, 확정 시각, 확정한 키(`keyId`)가 나온다.
- `deleteCases`: 그 배치들이 새로 만든 사례. 지운다.
- `restoreCases`: 그 배치들이 고친 기존 사례. 첫 변경 직전 상태로 되돌린다.

### 5. 실행

미리보기 결과가 맞으면 같은 명령에 `--apply`를 붙인다.

```bash
pnpm --filter api admin:rollback --since 2026-12-04T09:00:00+09:00 --apply
```

한 트랜잭션으로 실행한다. 중간에 실패하면 아무것도 바뀌지 않는다. 실행 후:
- 해당 시각 이후 확정된 TXT 배치와 미확정 미리보기 배치, 그 후보·이벤트·메시지 참조가 지워진다.
- 방별 체크포인트가 그 시각 이전 마지막 배치로 돌아간다.

### 6. 정상 데이터 다시 넣기

지운 기간에 정상적으로 넣었던 주입이 있으면, 원본 TXT와 검수 JSONL로 다시 `preview` → `confirm` 한다. 체크포인트가 돌아갔으므로 그 이후 메시지부터 이어 받는다.

### 7. 새 키 발급

원인을 확인한 뒤 새 키를 발급한다. 키 파일을 어디에 두었는지, 어디로 새었는지 기록한다.

## 주의

- 롤백은 시각 이후의 **모든** TXT 주입을 지운다. 키로 넣은 것만 골라 지우지 않는다. 같은 사례를 정상 배치와 오염 배치가 번갈아 고쳤을 수 있어서, 배치 일부만 되돌리면 상태가 어긋나기 때문이다.
- 회원이 직접 등록한 사례(`source='member'`)는 대상이 아니다.
- 대상 사례에 다른 경로의 이후 변경이 있으면 롤백은 아무것도 바꾸지 않고 멈춘다. 이때는 개발자가 직접 확인한다.
