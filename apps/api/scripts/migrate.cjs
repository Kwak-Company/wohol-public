const { execFileSync } = require('node:child_process');
const { dirname, join } = require('node:path');
const { Pool } = require('pg');

const root = join(__dirname, '..');
const config = join(root, 'prisma7.config.ts');
const cli = join(dirname(require.resolve('prisma/package.json')), 'build', 'index.js');
const baseline = '20260926000000_baseline';
const legacyMigrations = [
  '001_identity.sql',
  '002_cases.sql',
  '003_import.sql',
  '004_status_indexes.sql',
];

function prisma(...args) {
  execFileSync(process.execPath, [cli, ...args, '--config', config], {
    cwd: root,
    env: process.env,
    stdio: 'inherit',
  });
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const result = await pool.query(`SELECT
      to_regclass('public._prisma_migrations') IS NOT NULL AS prisma_history,
      to_regclass('public.schema_migrations') IS NOT NULL AS legacy_history,
      to_regclass('public.users') IS NOT NULL AS users_table`);
    const { prisma_history, legacy_history, users_table } = result.rows[0];
    if (!prisma_history && legacy_history) {
      const applied = await pool.query('SELECT name FROM schema_migrations');
      const names = new Set(applied.rows.map((row) => row.name));
      const missing = legacyMigrations.filter((name) => !names.has(name));
      if (missing.length)
        throw new Error(`Legacy database is missing migrations: ${missing.join(', ')}`);
      prisma('migrate', 'resolve', '--applied', baseline);
    } else if (!prisma_history && users_table) {
      throw new Error('Database has application tables without a known migration history');
    }
    prisma('migrate', 'deploy');
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
