const pool = require('../config/db');
const crypto = require('crypto');

const newInventoryId = () => `INV-${crypto.randomUUID()}`;

const Inventory = {
  async create(data) {
    const inventory_id = newInventoryId();
    const { product_name, quantity, location, category, batch_number } = data;
    await pool.query(
      `INSERT INTO inventory
       (inventory_id, product_name, quantity, location, category, batch_number)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [inventory_id, product_name, quantity, location, category || null, batch_number]
    );
    return { inventory_id, ...data };
  },

  async findAll({ search, page = 1, pageSize = 10 }) {
    const offset = (page - 1) * pageSize;
    let baseQuery = 'FROM inventory WHERE 1=1';
    const params = [];

    if (search) {
      baseQuery += ' AND (product_name LIKE ? OR batch_number LIKE ? OR location LIKE ? OR category LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }

    const [countRows] = await pool.query(`SELECT COUNT(*) as total ${baseQuery}`, params);
    const total = countRows[0].total;

    const [rows] = await pool.query(
      `SELECT * ${baseQuery} ORDER BY updated_at DESC LIMIT ? OFFSET ?`,
      [...params, Number(pageSize), Number(offset)]
    );

    return { items: rows, total };
  },

  async findById(inventory_id) {
    const [rows] = await pool.query('SELECT * FROM inventory WHERE inventory_id = ?', [
      inventory_id,
    ]);
    return rows[0];
  },

  async findLatestByBatchLocationProduct(batch_number, location, product_name) {
    const [rows] = await pool.query(
      `SELECT *
       FROM inventory
       WHERE batch_number = ? AND location = ? AND product_name = ?
       ORDER BY created_at DESC
       LIMIT 1`,
      [batch_number, location, product_name]
    );
    return rows[0];
  },

  async update(inventory_id, data) {
    const fields = [];
    const params = [];
    Object.entries(data).forEach(([key, value]) => {
      if (key === 'inventory_id') return;
      fields.push(`${key} = ?`);
      params.push(value);
    });
    params.push(inventory_id);
    await pool.query(
      `UPDATE inventory SET ${fields.join(', ')}, updated_at = NOW() WHERE inventory_id = ?`,
      params
    );
    return this.findById(inventory_id);
  },

  async delete(inventory_id) {
    const [result] = await pool.query('DELETE FROM inventory WHERE inventory_id = ?', [
      inventory_id,
    ]);
    return result.affectedRows || 0;
  },

  async getDashboardStats() {
    const [totalProductsRows] = await pool.query(
      'SELECT COUNT(*) as total_products FROM inventory'
    );
    const [totalStockUnitsRows] = await pool.query(
      'SELECT COALESCE(SUM(quantity), 0) as total_stock_units FROM inventory'
    );
    const [lowStockRows] = await pool.query(
      'SELECT COUNT(*) as low_stock FROM inventory WHERE quantity < 10'
    );
    const [outOfStockRows] = await pool.query(
      'SELECT COUNT(*) as out_of_stock FROM inventory WHERE quantity = 0'
    );
    const [locationsRows] = await pool.query(
      'SELECT COUNT(DISTINCT location) as total_locations FROM inventory'
    );
    const [shipmentsTodayRows] = await pool.query(
      'SELECT COUNT(*) as shipments_today FROM shipments WHERE DATE(created_at) = CURDATE()'
    );
    const [activeSuppliersRows] = await pool.query(
      `SELECT COUNT(DISTINCT supplier) as active_suppliers
       FROM gate_in
       WHERE gate_in_time >= NOW() - INTERVAL 30 DAY`
    );

    const [recentInbound] = await pool.query(
      `SELECT s.shipment_id, s.product_name, s.quantity, s.created_at, g.vehicle_number, g.supplier
       FROM shipments s
       JOIN gate_in g ON s.gate_in_id = g.gate_in_id
       ORDER BY s.created_at DESC
       LIMIT 5`
    );

    const [lowStockItems] = await pool.query(
      `SELECT inventory_id, product_name, quantity, location, batch_number, updated_at
       FROM inventory
       WHERE quantity < 10
       ORDER BY quantity ASC, updated_at DESC
       LIMIT 20`
    );

    const [outOfStockItems] = await pool.query(
      `SELECT inventory_id, product_name, quantity, location, batch_number, updated_at
       FROM inventory
       WHERE quantity = 0
       ORDER BY updated_at DESC
       LIMIT 20`
    );

    const [topLocations] = await pool.query(
      `SELECT location, COUNT(*) as product_count, COALESCE(SUM(quantity), 0) as total_units
       FROM inventory
       GROUP BY location
       ORDER BY total_units DESC, product_count DESC
       LIMIT 10`
    );

    const [topSuppliers] = await pool.query(
      `SELECT g.supplier, COUNT(s.shipment_id) as inbound_shipments, COALESCE(SUM(s.quantity), 0) as total_units
       FROM shipments s
       JOIN gate_in g ON s.gate_in_id = g.gate_in_id
       GROUP BY g.supplier
       ORDER BY inbound_shipments DESC, total_units DESC
       LIMIT 10`
    );

    const [recentUpdatedProducts] = await pool.query(
      `SELECT inventory_id, product_name, quantity, location, batch_number, updated_at
       FROM inventory
       ORDER BY updated_at DESC
       LIMIT 20`
    );

    return {
      totalProducts: totalProductsRows[0].total_products,
      totalStockUnits: totalStockUnitsRows[0].total_stock_units,
      lowStock: lowStockRows[0].low_stock,
      outOfStock: outOfStockRows[0].out_of_stock,
      totalLocations: locationsRows[0].total_locations,
      shipmentsToday: shipmentsTodayRows[0].shipments_today,
      activeSuppliers: activeSuppliersRows[0].active_suppliers,
      recentInbound,
      lowStockItems,
      outOfStockItems,
      topLocations,
      topSuppliers,
      recentUpdatedProducts,
    };
  },
};

module.exports = Inventory;


