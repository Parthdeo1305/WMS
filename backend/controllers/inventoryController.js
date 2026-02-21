const { validationResult } = require('express-validator');
const Inventory = require('../models/inventoryModel');
const Location = require('../models/locationModel');
const Category = require('../models/categoryModel');

exports.createInventory = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { product_name, quantity, location, category, batch_number } = req.body;

  try {
    const validLocation = await Location.findByName(location);
    if (!validLocation) {
      return res.status(400).json({
        message: 'Invalid location. Please choose a location from Settings (Locations) or add it there first.',
      });
    }
    if (category) {
      const validCategory = await Category.findByName(category);
      if (!validCategory) {
        return res.status(400).json({
          message: 'Invalid category. Please choose a category from Settings (Categories) or add it there first.',
        });
      }
    }
    const item = await Inventory.create({ product_name, quantity, location, category, batch_number });
    res.status(201).json(item);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getInventory = async (req, res) => {
  const { search, page, pageSize } = req.query;
  try {
    const result = await Inventory.findAll({
      search,
      page: Number(page) || 1,
      pageSize: Number(pageSize) || 10,
    });
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateInventory = async (req, res) => {
  const { inventory_id } = req.params;
  const { location, category } = req.body;
  if (location !== undefined) {
    const validLocation = await Location.findByName(location);
    if (!validLocation) {
      return res.status(400).json({
        message: 'Invalid location. Please choose a location from Settings (Locations) or add it there first.',
      });
    }
  }
  if (category !== undefined && category !== null && category !== '') {
    const validCategory = await Category.findByName(category);
    if (!validCategory) {
      return res.status(400).json({
        message: 'Invalid category. Please choose a category from Settings (Categories) or add it there first.',
      });
    }
  }
  try {
    const updated = await Inventory.update(inventory_id, req.body);
    if (!updated) {
      return res.status(404).json({ message: 'Inventory item not found' });
    }
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.deleteInventory = async (req, res) => {
  const { inventory_id } = req.params;
  try {
    const affected = await Inventory.delete(inventory_id);
    if (!affected) {
      return res.status(404).json({ message: 'Inventory item not found' });
    }
    res.json({ message: 'Inventory item deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getDashboard = async (req, res) => {
  try {
    const stats = await Inventory.getDashboardStats();
    const locationList = await Location.findAll();
    const totalConfiguredLocations = await Location.count();
    res.json({
      ...stats,
      totalLocations: totalConfiguredLocations,
      locationList,
    });
  } catch (err) {
    console.error(err);
    const schemaErrorCodes = new Set(['ER_BAD_FIELD_ERROR', 'ER_NO_SUCH_TABLE', 'ER_BAD_DB_ERROR']);
    if (err && schemaErrorCodes.has(err.code)) {
      return res.status(500).json({
        message:
          'Database schema mismatch. Run `npm run db:reset` (drops + recreates DB) or `npm run db:migrate:enforce`, then restart the backend.',
      });
    }
    res.status(500).json({ message: err?.message || 'Server error' });
  }
};


