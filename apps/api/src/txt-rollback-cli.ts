import { pool } from './db';
import { parseSince, rollbackTxtSince } from './admin/txt-rollback';

// 특정 시각 이후 TXT 주입 되돌리기. 기본은 미리보기이며 --apply가 있어야 실제로 지운다.
// 사용: admin:rollback --since 2026-12-04            (한국 시간 자정부터)
//       admin:rollback --since 2026-12-04T09:00:00+09:00 --apply
async function main() {
  if (!process.env.DATABASE_URL)
    throw Error('DATABASE_URL 필요 (운영 DB는 wohol_ops 계정으로 연결)');
  const args = process.argv.slice(2);
  const index = args.indexOf('--since');
  const since = parseSince(index < 0 ? undefined : args[index + 1]);
  const apply = args.includes('--apply');
  const result = await rollbackTxtSince(since, apply);
  console.log(JSON.stringify(result, null, 2));
  console.log(
    `${apply ? '되돌렸습니다' : '미리보기(변경 없음)'}: 배치 ${result.batches.length}개, ` +
      `사례 삭제 ${result.deleteCases.length}건, 사례 복원 ${result.restoreCases.length}건`,
  );
  if (!apply && result.batches.length)
    console.log('실제로 되돌리려면 같은 명령에 --apply를 붙이세요.');
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
