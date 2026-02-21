const { validationResult } = require('express-validator');
const Location = require('../models/locationModel');

exports.getLocations = async (req, res) => {
  try {
    const locations = await Location.findAll();
    res.json(locations);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.addLocation = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const name = (req.body.name || '').trim();
  if (!name) {
    return res.status(400).json({ message: 'Location name is required' });
  }

  try {
    const existing = await Location.findByName(name);
    if (existing) {
      return res.status(400).json({ message: 'Location already exists' });
    }
    const location = await Location.create(name);
    res.status(201).json(location);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.deleteLocation = async (req, res) => {
  const { name } = req.params;
  try {
    const affected = await Location.delete(name);
    if (!affected) {
      return res.status(404).json({ message: 'Location not found' });
    }
    res.json({ message: 'Location deleted' });
  } catch (err) {
    console.error(err);
    if (err && (err.code === 'ER_ROW_IS_REFERENCED_2' || err.errno === 1451)) {
      return res.status(400).json({
        message:
          'Location is in use by inventory and/or shipments and cannot be deleted. Move or delete those records first.',
      });
    }
    res.status(500).json({ message: 'Server error' });
  }
};
