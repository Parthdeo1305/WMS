const { validationResult } = require('express-validator');
const GateIn = require('../models/gateInModel');

exports.createGateIn = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { vehicle_number, driver_name, supplier, material_type } = req.body;

  try {
    const gateIn = await GateIn.create({
      vehicle_number,
      driver_name,
      supplier,
      material_type,
      gate_in_time: new Date(),
    });
    res.status(201).json(gateIn);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getGateIns = async (req, res) => {
  const { search, supplier, material_type, driver_name } = req.query;
  try {
    const gateIns = await GateIn.findAll({ search, supplier, material_type, driver_name });
    res.json(gateIns);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getDriverMapping = async (req, res) => {
  const { search } = req.query;
  try {
    const mapping = await GateIn.findDriverMapping({ search });
    res.json(mapping);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateGateIn = async (req, res) => {
  const { gate_in_id } = req.params;
  const updates = req.body;

  try {
    const existing = await GateIn.findByGateInId(gate_in_id);
    if (!existing) {
      return res.status(404).json({ message: 'Gate-In not found' });
    }

    const updated = await GateIn.update(gate_in_id, updates);
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};


