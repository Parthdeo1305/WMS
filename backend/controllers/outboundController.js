const { validationResult } = require('express-validator');
const { Outbound, InsufficientStockError } = require('../models/outboundModel');

const schemaErrorCodes = new Set(['ER_BAD_FIELD_ERROR', 'ER_NO_SUCH_TABLE', 'ER_BAD_DB_ERROR']);

function maybeSendSchemaMismatch(res, err) {
  if (!err || !schemaErrorCodes.has(err.code)) return false;
  res.status(500).json({
    message:
      'Database schema mismatch. Run `npm run db:migrate:outbound` (or `npm run db:reset`) then restart the backend.',
  });
  return true;
}

exports.createOutbound = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const {
    product_name,
    quantity,
    customer_name,
    dispatch_date,
    reference,
    destination,
    location,
    order_number,
  } = req.body;

  try {
    const order = await Outbound.create({
      product_name: String(product_name || '').trim(),
      quantity: Number(quantity),
      customer_name: String(customer_name || '').trim(),
      dispatch_date,
      reference: reference ? String(reference).trim() : null,
      destination: destination ? String(destination).trim() : null,
      location: location ? String(location).trim() : null,
      order_number: order_number ? String(order_number).trim() : null,
    });
    res.status(201).json(order);
  } catch (err) {
    if (err instanceof InsufficientStockError || err?.code === 'INSUFFICIENT_STOCK') {
      return res.status(409).json({ message: err.message, code: err.code });
    }
    if (maybeSendSchemaMismatch(res, err)) return;
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getOutbounds = async (req, res) => {
  const { search, product_name, page, pageSize } = req.query;
  try {
    const result = await Outbound.findAll({
      search,
      product_name,
      page: Number(page) || 1,
      pageSize: Number(pageSize) || 10,
    });
    res.json(result);
  } catch (err) {
    if (maybeSendSchemaMismatch(res, err)) return;
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getOutboundById = async (req, res) => {
  const { outbound_id } = req.params;
  try {
    const order = await Outbound.findById(outbound_id);
    if (!order) return res.status(404).json({ message: 'Outbound order not found' });
    res.json(order);
  } catch (err) {
    if (maybeSendSchemaMismatch(res, err)) return;
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getOutboundProducts = async (req, res) => {
  const { search } = req.query;
  try {
    const products = await Outbound.getProducts({ search });
    res.json(products);
  } catch (err) {
    if (maybeSendSchemaMismatch(res, err)) return;
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getOutboundAvailability = async (req, res) => {
  const product_name = String(req.query.product_name || '').trim();
  const location = String(req.query.location || '').trim();
  if (!product_name) {
    return res.status(400).json({ message: 'product_name is required' });
  }
  try {
    const availability = await Outbound.getAvailability({
      product_name,
      location: location || null,
    });
    res.json(availability);
  } catch (err) {
    if (maybeSendSchemaMismatch(res, err)) return;
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
