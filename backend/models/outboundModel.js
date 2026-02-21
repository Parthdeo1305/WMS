const pool = require('../config/db');
const crypto = require('crypto');

class InsufficientStockError extends Error {
  constructor(message) {
    super(message);
    this.name = 'InsufficientStockError';
    this.code = 'INSUFFICIENT_STOCK';
  }
}

const newOutboundId = () => `OUT-${crypto.randomUUID()}`;
const newOutboundItemId = () => `OUTI-${crypto.randomUUID()}`;

const newOrderNumber = () => {
  const ymd = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `OB-${ymd}-${suffix}`;
};

const normalizeAllocationRow = (row) => ({
  outbound_item_id: row.outbound_item_id,
  inventory_id: row.inventory_id,
  batch_number: row.batch_number,
  location: row.location,
  deducted_quantity: Number(row.deducted_quantity) || 0,
  created_at: row.created_at,
});

async function getAllocationsByOutboundId(connOrPool, outbound_id) {
  const [rows] = await connOrPool.query(
    `SELECT outbound_item_id, inventory_id, batch_number, location, deducted_quantity, created_at
     FROM outbound_items
     WHERE outbound_id = ?
     ORDER BY created_at ASC, outbound_item_id ASC`,
    [outbound_id]
  );
  return rows.map(normalizeAllocationRow);
}

const Outbound = {
  /**
   * Create an outbound order using FIFO (oldest inventory first).
   * Allocations are persisted in outbound_items (one row per inventory batch deduction).
   *
   * If `location` is provided, FIFO is limited to that source location.
   */
  async create({
    product_name,
    quantity,
    customer_name,
    dispatch_date,
    reference,
    destination,
    location,
    order_number,
  }) {
    const conn = await pool.getConnection();
    const outbound_id = newOutboundId();
    const resolvedOrderNumber = (order_number || '').trim() || newOrderNumber();

    try {
      await conn.beginTransaction();

      // Insert the outbound header first so outbound_items foreign keys can reference it.
      // If the transaction later fails (insufficient stock, etc.) it will be rolled back.
      await conn.query(
        `INSERT INTO outbound
         (outbound_id, order_number, customer_name, dispatch_date, status, product_name, requested_quantity, fulfilled_quantity, reference, destination, allocations_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          outbound_id,
          resolvedOrderNumber,
          customer_name || null,
          dispatch_date || null,
          'created',
          product_name,
          quantity,
          0,
          reference || null,
          destination || null,
          '[]',
        ]
      );

      const locationClause = location ? ' AND location = ?' : '';
      const params = location ? [product_name, location] : [product_name];

      // Lock rows so concurrent outbound requests don't over-consume
      const [batches] = await conn.query(
        `SELECT inventory_id, product_name, quantity, location, batch_number, created_at
         FROM inventory
         WHERE product_name = ? AND quantity > 0${locationClause}
         ORDER BY created_at ASC, inventory_id ASC
         FOR UPDATE`,
        params
      );

      if (!batches.length) {
        throw new InsufficientStockError('No available stock for this product');
      }

      let remaining = quantity;
      const allocations = []; // for response + optional allocations_json

      for (const batch of batches) {
        if (remaining <= 0) break;

        const deduct = Math.min(batch.quantity, remaining);
        if (deduct <= 0) continue;

        await conn.query(
          'UPDATE inventory SET quantity = quantity - ?, updated_at = NOW() WHERE inventory_id = ?',
          [deduct, batch.inventory_id]
        );

        const outbound_item_id = newOutboundItemId();
        await conn.query(
          `INSERT INTO outbound_items
           (outbound_item_id, outbound_id, product_name, inventory_id, batch_number, location, deducted_quantity)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            outbound_item_id,
            outbound_id,
            batch.product_name,
            batch.inventory_id,
            batch.batch_number,
            batch.location,
            deduct,
          ]
        );

        allocations.push({
          outbound_item_id,
          inventory_id: batch.inventory_id,
          batch_number: batch.batch_number,
          location: batch.location,
          deducted_quantity: deduct,
        });

        remaining -= deduct;
      }

      if (remaining > 0) {
        throw new InsufficientStockError('Insufficient stock to fulfill outbound request');
      }

      await conn.query('UPDATE outbound SET fulfilled_quantity = ?, allocations_json = ? WHERE outbound_id = ?', [
        quantity,
        JSON.stringify(allocations),
        outbound_id,
      ]);

      const [rows] = await conn.query('SELECT * FROM outbound WHERE outbound_id = ?', [
        outbound_id,
      ]);
      const allocationsRows = await getAllocationsByOutboundId(conn, outbound_id);
      await conn.commit();

      const { allocations_json, ...rest } = rows[0] || {};
      return {
        ...rest,
        allocations: allocationsRows,
      };
    } catch (err) {
      try {
        await conn.rollback();
      } catch (rollbackErr) {
        console.error('Rollback failed after outbound error', rollbackErr);
      }
      throw err;
    } finally {
      conn.release();
    }
  },

  async findAll({ search, product_name, page = 1, pageSize = 10 }) {
    const offset = (page - 1) * pageSize;
    let baseQuery = 'FROM outbound WHERE 1=1';
    const params = [];

    if (product_name) {
      baseQuery += ' AND product_name = ?';
      params.push(product_name);
    }

    if (search) {
      baseQuery +=
        ' AND (order_number LIKE ? OR customer_name LIKE ? OR product_name LIKE ? OR reference LIKE ? OR destination LIKE ? OR status LIKE ?)';
      const value = `%${search}%`;
      params.push(value, value, value, value, value, value);
    }

    const [countRows] = await pool.query(`SELECT COUNT(*) as total ${baseQuery}`, params);
    const total = countRows[0]?.total || 0;

    const [rows] = await pool.query(
      `SELECT outbound_id, order_number, customer_name, dispatch_date, status, product_name, requested_quantity, fulfilled_quantity, reference, destination, created_at
       ${baseQuery}
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, Number(pageSize), Number(offset)]
    );

    return { items: rows, total: Number(total) || 0 };
  },

  async findById(outbound_id) {
    const [rows] = await pool.query('SELECT * FROM outbound WHERE outbound_id = ?', [
      outbound_id,
    ]);
    const row = rows[0];
    if (!row) return null;
    const allocations = await getAllocationsByOutboundId(pool, outbound_id);
    const { allocations_json, ...rest } = row;
    return { ...rest, allocations };
  },

  async getProducts({ search } = {}) {
    let query =
      'SELECT product_name, COALESCE(SUM(quantity), 0) as available_quantity FROM inventory GROUP BY product_name';
    const params = [];
    if (search) {
      query =
        'SELECT product_name, COALESCE(SUM(quantity), 0) as available_quantity FROM inventory WHERE product_name LIKE ? GROUP BY product_name';
      params.push(`%${search}%`);
    }
    query += ' ORDER BY product_name ASC';
    const [rows] = await pool.query(query, params);
    return rows.map((r) => ({
      product_name: r.product_name,
      available_quantity: Number(r.available_quantity) || 0,
    }));
  },

  async getAvailability({ product_name, location }) {
    const locationClause = location ? ' AND location = ?' : '';
    const params = location ? [product_name, location] : [product_name];
    const [rows] = await pool.query(
      `SELECT inventory_id, batch_number, location, quantity, created_at
       FROM inventory
       WHERE product_name = ? AND quantity > 0${locationClause}
       ORDER BY created_at ASC, inventory_id ASC`,
      params
    );
    const total = rows.reduce((sum, r) => sum + (Number(r.quantity) || 0), 0);
    return {
      product_name,
      total_available: total,
      batches: rows.map((r) => ({
        inventory_id: r.inventory_id,
        batch_number: r.batch_number,
        location: r.location,
        quantity: Number(r.quantity) || 0,
        created_at: r.created_at,
      })),
    };
  },
};

module.exports = { Outbound, InsufficientStockError };
