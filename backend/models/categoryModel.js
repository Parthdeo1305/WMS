const pool = require('../config/db');

const Category = {
  async findAll() {
    const [rows] = await pool.query(
      'SELECT name FROM categories ORDER BY name'
    );
    return rows;
  },

  async findByName(name) {
    if (!name || typeof name !== 'string') return null;
    const [rows] = await pool.query(
      'SELECT name FROM categories WHERE name = ?',
      [name.trim()]
    );
    return rows[0] || null;
  },

  async create(name) {
    const trimmed = (name && typeof name === 'string' ? name : '').trim();
    if (!trimmed) throw new Error('Category name is required');
    await pool.query(
      'INSERT INTO categories (name) VALUES (?)',
      [trimmed]
    );
    return { name: trimmed };
  },

  async delete(name) {
    const trimmed = (name && typeof name === 'string' ? name : '').trim();
    if (!trimmed) return 0;
    const [result] = await pool.query('DELETE FROM categories WHERE name = ?', [trimmed]);
    return result.affectedRows || 0;
  },
};

module.exports = Category;
