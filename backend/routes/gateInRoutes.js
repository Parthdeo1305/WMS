const express = require('express');
const { body } = require('express-validator');
const gateInController = require('../controllers/gateInController');
const auth = require('../middleware/auth');

const router = express.Router();

router.post(
  '/',
  auth(['admin', 'staff']),
  [
    body('vehicle_number').notEmpty().withMessage('Vehicle number is required'),
    body('driver_name').notEmpty().withMessage('Driver name is required'),
    body('supplier').notEmpty().withMessage('Supplier is required'),
    body('material_type').notEmpty().withMessage('Material type is required'),
  ],
  gateInController.createGateIn
);

router.get('/', auth(['admin', 'staff']), gateInController.getGateIns);
router.get('/driver-mapping', auth(['admin', 'staff']), gateInController.getDriverMapping);

router.put('/:gate_in_id', auth(['admin', 'staff']), gateInController.updateGateIn);

module.exports = router;


