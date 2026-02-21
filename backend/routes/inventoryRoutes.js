const express = require('express');
const { body } = require('express-validator');
const inventoryController = require('../controllers/inventoryController');
const auth = require('../middleware/auth');

const router = express.Router();

router.post(
  '/',
  auth(['admin','staff']),
  [
    body('product_name').notEmpty().withMessage('Product name is required'),
    body('quantity').isInt({ min: 0 }).withMessage('Quantity must be a non-negative integer'),
    body('location').notEmpty().withMessage('Location is required'),
    body('category').optional(),
    body('batch_number').notEmpty().withMessage('Batch number is required'),
  ],
  inventoryController.createInventory
);

router.get('/', auth(['admin', 'staff']), inventoryController.getInventory);

router.put('/:inventory_id', auth(['admin']), inventoryController.updateInventory);

router.delete('/:inventory_id', auth(['admin']), inventoryController.deleteInventory);

router.get('/dashboard/summary', auth(['admin', 'staff']), inventoryController.getDashboard);

module.exports = router;


