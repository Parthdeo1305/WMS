const express = require('express');
const { body } = require('express-validator');
const outboundController = require('../controllers/outboundController');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/products', auth(['admin', 'staff']), outboundController.getOutboundProducts);
router.get('/availability', auth(['admin', 'staff']), outboundController.getOutboundAvailability);

router.post(
  '/',
  auth(['admin', 'staff']),
  [
    body('product_name').notEmpty().withMessage('Product name is required'),
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
    body('customer_name').notEmpty().withMessage('Customer name is required'),
    body('dispatch_date')
      .notEmpty()
      .withMessage('Dispatch date is required')
      .isISO8601({ strict: true })
      .withMessage('Dispatch date must be ISO8601 (YYYY-MM-DD)'),
    body('reference').optional(),
    body('destination').optional(),
    body('location').optional(),
    body('order_number').optional(),
  ],
  outboundController.createOutbound
);

router.get('/', auth(['admin', 'staff']), outboundController.getOutbounds);
router.get('/:outbound_id', auth(['admin', 'staff']), outboundController.getOutboundById);

module.exports = router;

