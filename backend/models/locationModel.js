const pool = require('../config/db');

const Location = {
  async findAll() {
    const [rows] = await pool.query(
      'SELECT name FROM locations ORDER BY name'
    );
    return rows;
  },

  async findByName(name) {
    if (!name || typeof name !== 'string') return null;
    const [rows] = await pool.query(
      'SELECT name FROM locations WHERE name = ?',
      [name.trim()]
    );
    return rows[0] || null;
  },

  async exists(name) {
    const loc = await this.findByName(name);
    return !!loc;
  },

  async create(name) {
    const trimmed = (name && typeof name === 'string' ? name : '').trim();
    if (!trimmed) throw new Error('Location name is required');
    await pool.query(
      'INSERT INTO locations (name) VALUES (?)',
      [trimmed]
    );
    return { name: trimmed };
  },

  async delete(name) {
    const trimmed = (name && typeof name === 'string' ? name : '').trim();
    if (!trimmed) return 0;
    const [result] = await pool.query('DELETE FROM locations WHERE name = ?', [trimmed]);
    return result.affectedRows || 0;
  },

  async count() {
    const [rows] = await pool.query('SELECT COUNT(*) as total FROM locations');
    return rows[0].total;
  },
};

module.exports = Location;
