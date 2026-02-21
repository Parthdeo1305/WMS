const pool = require('../config/db');

const SHIPMENT_BATCH_PREFIX = 'BATCH-SHP-';
const SHIPMENT_BATCH_PAD = 4;
const SHIPMENT_BATCH_LOCK = 'wms_shipments_batch_seq';

const Shipment = {
  async create(data) {
    const { gate_in_id, shipment_id, product_name, quantity, batch_number, warehouse_location } =
      data;

    await pool.query(
      `INSERT INTO shipments
       (shipment_id, gate_in_id, product_name, quantity, batch_number, warehouse_location)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [shipment_id, gate_in_id, product_name, quantity, batch_number, warehouse_location]
    );

    return { ...data };
  },

  async findAll({ gate_in_id, search }) {
    let query = 'SELECT * FROM shipments WHERE 1=1';
    const params = [];

    if (gate_in_id) {
      query += ' AND gate_in_id = ?';
      params.push(gate_in_id);
    }
    if (search) {
      query +=
        ' AND (shipment_id LIKE ? OR product_name LIKE ? OR batch_number LIKE ? OR warehouse_location LIKE ? OR gate_in_id LIKE ?)';
      const searchValue = `%${search}%`;
      params.push(searchValue, searchValue, searchValue, searchValue, searchValue);
    }

    query += ' ORDER BY created_at DESC';

    const [rows] = await pool.query(query, params);
    return rows;
  },

  async findByShipmentId(shipment_id) {
    const [rows] = await pool.query('SELECT * FROM shipments WHERE shipment_id = ?', [
      shipment_id,
    ]);
    return rows[0];
  },

  async findLatestByBatchNumber(batch_number) {
    const [rows] = await pool.query(
      'SELECT * FROM shipments WHERE batch_number = ? ORDER BY created_at DESC LIMIT 1',
      [batch_number]
    );
    return rows[0];
  },

  async nextBatchNumber() {
    const lockKey = SHIPMENT_BATCH_LOCK;
    let lockAcquired = false;

    try {
      const [lockRows] = await pool.query('SELECT GET_LOCK(?, 5) AS ok', [lockKey]);
      lockAcquired = Number(lockRows?.[0]?.ok) === 1;

      const startPos = SHIPMENT_BATCH_PREFIX.length + 1;
      const likePattern = `${SHIPMENT_BATCH_PREFIX}%`;
      const [rows] = await pool.query(
        `SELECT MAX(CAST(SUBSTRING(batch_number, ?) AS UNSIGNED)) AS max_seq
         FROM shipments
         WHERE batch_number LIKE ?`,
        [startPos, likePattern]
      );

      const maxSeq = Number(rows?.[0]?.max_seq) || 0;
      const nextSeq = maxSeq + 1;
      const padded =
        String(nextSeq).length >= SHIPMENT_BATCH_PAD
          ? String(nextSeq)
          : String(nextSeq).padStart(SHIPMENT_BATCH_PAD, '0');
      return `${SHIPMENT_BATCH_PREFIX}${padded}`;
    } finally {
      if (lockAcquired) {
        try {
          await pool.query('SELECT RELEASE_LOCK(?)', [lockKey]);
        } catch (_) {
          // ignore
        }
      }
    }
  },

  async update(shipment_id, data) {
    const fields = [];
    const params = [];
    Object.entries(data).forEach(([key, value]) => {
      if (key === 'shipment_id') return;
      fields.push(`${key} = ?`);
      params.push(value);
    });
    params.push(shipment_id);
    await pool.query(`UPDATE shipments SET ${fields.join(', ')} WHERE shipment_id = ?`, params);
    return this.findByShipmentId(shipment_id);
  },

  async delete(shipment_id) {
    const [result] = await pool.query('DELETE FROM shipments WHERE shipment_id = ?', [
      shipment_id,
    ]);
    return result.affectedRows || 0;
  },
};

module.exports = Shipment;


