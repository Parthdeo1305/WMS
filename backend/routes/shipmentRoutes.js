const express = require('express');
const { body } = require('express-validator');
const shipmentController = require('../controllers/shipmentController');
const auth = require('../middleware/auth');

const router = express.Router();

router.post(
  '/',
  auth(['admin', 'staff']),
  [
    body('gate_in_id').notEmpty().trim().withMessage('Gate-In ID is required'),
    body('shipment_id').notEmpty().withMessage('Shipment ID is required'),
    body('product_name').notEmpty().withMessage('Product name is required'),
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
    body('batch_number').optional({ checkFalsy: true }).trim(),
    body('warehouse_location').notEmpty().withMessage('Warehouse location is required'),
  ],
  shipmentController.createShipment
);

router.get('/batch/:batch_number', auth(['admin', 'staff']), shipmentController.getShipmentByBatchNumber);

router.get('/', auth(['admin', 'staff']), shipmentController.getShipments);

router.put('/:shipment_id', auth(['admin', 'staff']), shipmentController.updateShipment);

router.delete('/:shipment_id', auth(['admin']), shipmentController.deleteShipment);

module.exports = router;


