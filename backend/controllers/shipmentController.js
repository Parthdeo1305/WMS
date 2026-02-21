const { validationResult } = require('express-validator');
const Shipment = require('../models/shipmentModel');
const GateIn = require('../models/gateInModel');
const Location = require('../models/locationModel');
const Inventory = require('../models/inventoryModel');

exports.createShipment = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { gate_in_id, shipment_id, product_name, quantity, batch_number, warehouse_location } =
    req.body;
  let resolvedBatchNumber = String(batch_number || '').trim();

  try {
    const validLocation = await Location.findByName(warehouse_location);
    if (!validLocation) {
      return res.status(400).json({
        message: 'Invalid warehouse location. Please choose a location from Settings (Locations) or add it there first.',
      });
    }
    const gateIn = await GateIn.findByGateInId(gate_in_id);
    if (!gateIn) {
      return res.status(400).json({ message: 'Invalid Gate-In reference' });
    }

    if (!resolvedBatchNumber) {
      try {
        resolvedBatchNumber = await Shipment.nextBatchNumber();
      } catch (batchErr) {
        console.error('Failed to generate shipment batch number:', batchErr);
        return res.status(500).json({ message: 'Failed to generate batch number' });
      }
    }

    const shipment = await Shipment.create({
      gate_in_id,
      shipment_id,
      product_name,
      quantity,
      batch_number: resolvedBatchNumber,
      warehouse_location,
    });

    let inventoryUpdate = null;
    try {
      const qty = Number(quantity);
      const existing = await Inventory.findLatestByBatchLocationProduct(
        resolvedBatchNumber,
        warehouse_location,
        product_name
      );
      if (existing) {
        const updated = await Inventory.update(existing.inventory_id, {
          quantity: Number(existing.quantity || 0) + qty,
        });
        inventoryUpdate = { action: 'incremented', item: updated };
      } else {
        const created = await Inventory.create({
          product_name,
          quantity: qty,
          location: warehouse_location,
          category: null,
          batch_number: resolvedBatchNumber,
        });
        inventoryUpdate = { action: 'created', item: created };
      }
    } catch (invErr) {
      console.error('Inventory auto-update failed for shipment:', invErr);
      inventoryUpdate = { action: 'failed' };
    }

    res.status(201).json({ shipment, inventory: inventoryUpdate });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getShipments = async (req, res) => {
  const { gate_in_id, search } = req.query;
  try {
    const shipments = await Shipment.findAll({ gate_in_id, search });
    res.json(shipments);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getShipmentByBatchNumber = async (req, res) => {
  const batch_number = String(req.params.batch_number || '').trim();
  if (!batch_number) {
    return res.status(400).json({ message: 'Batch number is required' });
  }

  try {
    const shipment = await Shipment.findLatestByBatchNumber(batch_number);
    if (!shipment) {
      return res.status(404).json({ message: 'Shipment not found for this batch number' });
    }
    res.json(shipment);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateShipment = async (req, res) => {
  const { shipment_id } = req.params;

  try {
    const existing = await Shipment.findByShipmentId(shipment_id);
    if (!existing) {
      return res.status(404).json({ message: 'Shipment not found' });
    }

    const updated = await Shipment.update(shipment_id, req.body);
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.deleteShipment = async (req, res) => {
  const { shipment_id } = req.params;
  try {
    const existing = await Shipment.findByShipmentId(shipment_id);
    if (!existing) {
      return res.status(404).json({ message: 'Shipment not found' });
    }

    await Shipment.delete(shipment_id);
    res.json({ message: 'Shipment deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};


