const express = require('express');
const { body } = require('express-validator');
const categoryController = require('../controllers/categoryController');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/', auth(['admin', 'staff']), categoryController.getCategories);

router.post(
  '/',
  auth(['admin']),
  [body('name').notEmpty().trim().withMessage('Category name is required')],
  categoryController.addCategory
);

router.delete('/:name', auth(['admin']), categoryController.deleteCategory);

module.exports = router;
