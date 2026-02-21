const path = require('path');
const dotenv = require('dotenv');
const { applySqlFile } = require('./applySqlFile');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

function getArgValue(flag) {
  const idx = process.argv.indexOf(flag);
  if (idx === -1) return null;
  const value = process.argv[idx + 1];
  if (!value || value.startsWith('-')) return null;
  return value;
}

function hasFlag(flag) {
  return process.argv.includes(flag);
}

async function main() {
  const sqlFile = process.argv[2];
  if (!sqlFile || sqlFile.startsWith('-')) {
    console.error(
      'Usage: node backend/db/run-sql-file.js <sql-file> [--database <name>] [--drop-database] [--no-rewrite]'
    );
    process.exit(1);
  }

  const targetDatabase = getArgValue('--database') || process.env.DB_NAME || 'wms_db';
  const dropDatabase = hasFlag('--drop-database');
  const shouldRewrite = !hasFlag('--no-rewrite');
  const host = process.env.DB_HOST || 'localhost';
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';

  try {
    const resolvedSqlPath = path.isAbsolute(sqlFile) ? sqlFile : path.join(process.cwd(), sqlFile);
    await applySqlFile({
      sqlFile: resolvedSqlPath,
      targetDatabase,
      dropDatabase,
      shouldRewrite,
      connectionOptions: { host, user, password },
    });
    console.log(`OK: applied ${path.relative(process.cwd(), resolvedSqlPath)} (db=${targetDatabase})`);
  } catch (err) {
    console.error('Failed to apply SQL file.');
    console.error({
      code: err?.code,
      errno: err?.errno,
      sqlState: err?.sqlState,
      message: err?.message,
    });
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
