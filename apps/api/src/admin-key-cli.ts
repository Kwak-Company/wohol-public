import { pool } from './db';
import { newAdminKey } from './admin/admin-key';

// 관리자 API 키 발급·목록·폐기(ADR-014). 운영 DB에 직접 연결해야 하므로 앱 경로로는 발급할 수 없다.
// 사용: admin:key issue --user <회원 UUID> --name "내 노트북"
//       admin:key list
//       admin:key revoke --id <키 UUID>
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const [command, ...args] = process.argv.slice(2);
const option = (name: string) => {
  const index = args.indexOf(`--${name}`);
  return index < 0 ? undefined : args[index + 1];
};

async function issue() {
  const userId = option('user');
  const name = option('name')?.trim();
  if (!userId || !UUID.test(userId)) throw Error('--user <회원 UUID> 필요');
  if (!name || name.length > 60) throw Error('--name 필요 (1~60자)');
  const owner = await pool.query('SELECT is_admin FROM users WHERE id=$1 AND deleted_at IS NULL', [
    userId,
  ]);
  if (!owner.rows[0]) throw Error('탈퇴하지 않은 회원을 찾지 못했습니다');
  if (owner.rows[0].is_admin !== true) throw Error('관리자(is_admin) 회원에게만 발급합니다');
  const { key, prefix, hash } = newAdminKey();
  const created = await pool.query(
    'INSERT INTO admin_api_keys (user_id, name, key_prefix, key_hash) VALUES ($1,$2,$3,$4) RETURNING id',
    [userId, name, prefix, hash],
  );
  console.log(`발급했습니다. 키 ID: ${created.rows[0].id}`);
  console.log(
    '아래 키는 지금 한 번만 보여줍니다. 비밀번호 관리자나 ~/.wohol-admin-key(권한 600)에 저장하세요.',
  );
  console.log(key);
}

async function list() {
  const result = await pool.query(
    `SELECT id, user_id, name, key_prefix, created_at, last_used_at, revoked_at
       FROM admin_api_keys ORDER BY created_at`,
  );
  console.log(JSON.stringify(result.rows, null, 2));
}

async function revoke() {
  const id = option('id');
  if (!id || !UUID.test(id)) throw Error('--id <키 UUID> 필요');
  const result = await pool.query(
    'UPDATE admin_api_keys SET revoked_at=now() WHERE id=$1 AND revoked_at IS NULL RETURNING id',
    [id],
  );
  console.log(
    result.rowCount ? `폐기했습니다: ${id}` : '폐기할 키가 없습니다(없는 ID이거나 이미 폐기됨)',
  );
}

async function main() {
  if (!process.env.DATABASE_URL)
    throw Error('DATABASE_URL 필요 (운영 DB는 wohol_ops 계정으로 연결)');
  if (command === 'issue') return issue();
  if (command === 'list') return list();
  if (command === 'revoke') return revoke();
  throw Error('명령: issue --user UUID --name 이름 | list | revoke --id UUID');
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
