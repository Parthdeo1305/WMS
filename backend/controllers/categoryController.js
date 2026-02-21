const { validationResult } = require('express-validator');
const Category = require('../models/categoryModel');

exports.getCategories = async (req, res) => {
  try {
    const categories = await Category.findAll();
    res.json(categories);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.addCategory = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const name = (req.body.name || '').trim();
  if (!name) {
    return res.status(400).json({ message: 'Category name is required' });
  }

  try {
    const existing = await Category.findByName(name);
    if (existing) {
      return res.status(400).json({ message: 'Category already exists' });
    }
    const category = await Category.create(name);
    res.status(201).json(category);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.deleteCategory = async (req, res) => {
  const { name } = req.params;
  try {
    const affected = await Category.delete(name);
    if (!affected) {
      return res.status(404).json({ message: 'Category not found' });
    }
    res.json({ message: 'Category deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
