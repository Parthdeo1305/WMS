const fs = require('fs/promises');
const path = require('path');
const mysql = require('mysql2/promise');

function rewriteDatabase(sql, databaseName) {
  if (!databaseName || databaseName === 'wms_db') return sql;
  const db = `\`${String(databaseName).replace(/`/g, '``')}\``;
  return sql
    .replace(/CREATE\s+DATABASE\s+IF\s+NOT\s+EXISTS\s+`?wms_db`?/gi, `CREATE DATABASE IF NOT EXISTS ${db}`)
    .replace(/USE\s+`?wms_db`?/gi, `USE ${db}`);
}

function toSqlIdentifier(name) {
  return `\`${String(name).replace(/`/g, '``')}\``;
}

async function applySqlFile({
  sqlFile,
  targetDatabase = 'wms_db',
  dropDatabase = false,
  shouldRewrite = true,
  connectionOptions,
} = {}) {
  if (!sqlFile) throw new Error('applySqlFile: sqlFile is required');
  if (!connectionOptions) throw new Error('applySqlFile: connectionOptions is required');

  const resolvedSqlPath = path.isAbsolute(sqlFile) ? sqlFile : path.join(process.cwd(), sqlFile);
  const sqlRaw = await fs.readFile(resolvedSqlPath, 'utf8');
  const sql = shouldRewrite ? rewriteDatabase(sqlRaw, targetDatabase) : sqlRaw;

  const connection = await mysql.createConnection({
    ...connectionOptions,
    multipleStatements: true,
  });

  try {
    if (dropDatabase) {
      const db = toSqlIdentifier(targetDatabase);
      await connection.query(`DROP DATABASE IF EXISTS ${db}`);
      await connection.query(`CREATE DATABASE ${db}`);
    }
    await connection.query(sql);
    return { ok: true };
  } finally {
    await connection.end();
  }
}

module.exports = { applySqlFile, rewriteDatabase };

