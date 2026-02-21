const mysql = require('mysql2/promise');
const path = require('path');
const { applySqlFile } = require('./applySqlFile');

function parseBooleanEnv(value) {
  if (value == null) return null;
  const normalized = String(value).trim().toLowerCase();
  if (['1', 'true', 'yes', 'y', 'on'].includes(normalized)) return true;
  if (['0', 'false', 'no', 'n', 'off'].includes(normalized)) return false;
  return null;
}

function shouldAutoMigrate() {
  const override = parseBooleanEnv(process.env.WMS_AUTO_MIGRATE);
  if (override !== null) return override;
  const env = String(process.env.NODE_ENV || 'development').toLowerCase();
  return env !== 'production';
}

async function needsOutboundMigration({ host, user, password, database }) {
  const connection = await mysql.createConnection({ host, user, password });
  try {
    const [dbRows] = await connection.query(
      'SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME = ?',
      [database]
    );
    if (!dbRows.length) {
      return { needed: false, reason: 'db_missing' };
    }

    const [tables] = await connection.query(
      "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_NAME IN ('outbound','outbound_items')",
      [database]
    );
    const tableSet = new Set(tables.map((r) => r.TABLE_NAME));
    if (!tableSet.has('outbound') || !tableSet.has('outbound_items')) {
      return { needed: true, reason: 'table_missing' };
    }

    const requiredOutboundColumns = ['order_number', 'customer_name', 'dispatch_date', 'status'];
    const [cols] = await connection.query(
      `SELECT COLUMN_NAME
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ?
         AND TABLE_NAME = 'outbound'
         AND COLUMN_NAME IN (${requiredOutboundColumns.map(() => '?').join(', ')})`,
      [database, ...requiredOutboundColumns]
    );
    const colSet = new Set(cols.map((r) => r.COLUMN_NAME));
    const missingCols = requiredOutboundColumns.filter((c) => !colSet.has(c));
    if (missingCols.length) {
      return { needed: true, reason: 'column_missing', missingCols };
    }

    return { needed: false };
  } finally {
    await connection.end();
  }
}

async function autoMigrateOutboundIfNeeded({ logger = console } = {}) {
  if (!shouldAutoMigrate()) return { skipped: true, reason: 'disabled' };

  const host = process.env.DB_HOST || 'localhost';
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const database = process.env.DB_NAME || 'wms_db';

  let check;
  try {
    check = await needsOutboundMigration({ host, user, password, database });
  } catch (err) {
    logger.error('[db] Outbound auto-migration precheck failed.', {
      code: err?.code,
      message: err?.message,
    });
    return { applied: false, error: err, skipped: true, reason: 'precheck_failed' };
  }
  if (!check.needed) {
    if (check.reason === 'db_missing') {
      logger.warn(
        `[db] Database '${database}' not found; skipping outbound auto-migration. Run \`npm run db:reset\` to initialize the DB.`
      );
    }
    return { applied: false, ...check };
  }

  const sqlFile = path.join(__dirname, 'migrate-add-outbound-module.sql');
  try {
    await applySqlFile({
      sqlFile,
      targetDatabase: database,
      dropDatabase: false,
      shouldRewrite: true,
      connectionOptions: { host, user, password },
    });
    logger.log('[db] Applied outbound migration automatically.');
    return { applied: true, ...check };
  } catch (err) {
    logger.error('[db] Outbound auto-migration failed.', {
      code: err?.code,
      message: err?.message,
    });
    return { applied: false, error: err, ...check };
  }
}

module.exports = { autoMigrateOutboundIfNeeded };
