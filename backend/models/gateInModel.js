const pool = require('../config/db');

const GATE_IN_PREFIX = 'GIN-';
const GATE_IN_PAD = 6;
const GATE_IN_LOCK = 'wms_gate_in_seq';

const GateIn = {
  async nextGateInId() {
    const lockKey = GATE_IN_LOCK;
    let lockAcquired = false;

    try {
      const [lockRows] = await pool.query('SELECT GET_LOCK(?, 5) AS ok', [lockKey]);
      lockAcquired = Number(lockRows?.[0]?.ok) === 1;

      const startPos = GATE_IN_PREFIX.length + 1;
      const regex = `^${GATE_IN_PREFIX}[0-9]+$`;
      const [rows] = await pool.query(
        `SELECT MAX(CAST(SUBSTRING(gate_in_id, ?) AS UNSIGNED)) AS max_seq
         FROM gate_in
         WHERE gate_in_id REGEXP ?`,
        [startPos, regex]
      );

      const maxSeq = Number(rows?.[0]?.max_seq) || 0;
      const nextSeq = maxSeq + 1;
      const padded =
        String(nextSeq).length >= GATE_IN_PAD
          ? String(nextSeq)
          : String(nextSeq).padStart(GATE_IN_PAD, '0');
      return `${GATE_IN_PREFIX}${padded}`;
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

  async create(data) {
    const gate_in_id = await this.nextGateInId();
    const { vehicle_number, driver_name, supplier, material_type, gate_in_time } = data;
    await pool.query(
      `INSERT INTO gate_in 
       (gate_in_id, vehicle_number, driver_name, supplier, material_type, gate_in_time) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [gate_in_id, vehicle_number, driver_name, supplier, material_type, gate_in_time]
    );
    return { gate_in_id, ...data };
  },

  async findAll({ search, supplier, material_type, driver_name }) {
    let query = 'SELECT * FROM gate_in WHERE 1=1';
    const params = [];

    if (search) {
      query += ' AND (vehicle_number LIKE ? OR driver_name LIKE ? OR supplier LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (driver_name) {
      query += ' AND driver_name = ?';
      params.push(driver_name);
    }
    if (supplier) {
      query += ' AND supplier = ?';
      params.push(supplier);
    }
    if (material_type) {
      query += ' AND material_type = ?';
      params.push(material_type);
    }

    query += ' ORDER BY gate_in_time DESC';

    const [rows] = await pool.query(query, params);
    return rows;
  },

  async findByGateInId(gate_in_id) {
    const [rows] = await pool.query('SELECT * FROM gate_in WHERE gate_in_id = ?', [gate_in_id]);
    return rows[0];
  },

  async findDriverMapping({ search }) {
    const params = [];
    let whereClause = '';

    if (search) {
      whereClause =
        ' AND (driver_name LIKE ? OR material_type LIKE ? OR supplier LIKE ? OR vehicle_number LIKE ?)';
      const searchValue = `%${search}%`;
      params.push(searchValue, searchValue, searchValue, searchValue);
    }

    const [summaryRows] = await pool.query(
      `SELECT 
        driver_name,
        COUNT(*) AS total_deliveries,
        COUNT(DISTINCT material_type) AS total_material_types,
        MIN(gate_in_time) AS first_delivery_time,
        MAX(gate_in_time) AS last_delivery_time
       FROM gate_in
       WHERE 1=1 ${whereClause}
       GROUP BY driver_name
       ORDER BY last_delivery_time DESC`,
      params
    );

    const drivers = await Promise.all(
      summaryRows.map(async (row) => {
        const [historyRows] = await pool.query(
          `SELECT gate_in_id, vehicle_number, supplier, material_type, gate_in_time
           FROM gate_in
           WHERE driver_name = ?
           ORDER BY gate_in_time DESC`,
          [row.driver_name]
        );

        const materialTypes = [...new Set(historyRows.map((item) => item.material_type))];

        return {
          ...row,
          material_types: materialTypes,
          history: historyRows,
        };
      })
    );

    return drivers;
  },

  async update(gate_in_id, data) {
    const fields = [];
    const params = [];
    Object.entries(data).forEach(([key, value]) => {
      if (key === 'gate_in_id') return;
      fields.push(`${key} = ?`);
      params.push(value);
    });
    params.push(gate_in_id);
    await pool.query(`UPDATE gate_in SET ${fields.join(', ')} WHERE gate_in_id = ?`, params);
    return this.findByGateInId(gate_in_id);
  },
};

module.exports = GateIn;


