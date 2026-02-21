const express = require('express');
const { body } = require('express-validator');
const locationController = require('../controllers/locationController');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/', auth(['admin', 'staff']), locationController.getLocations);

router.post(
  '/',
  auth(['admin']),
  [body('name').notEmpty().trim().withMessage('Location name is required')],
  locationController.addLocation
);

router.delete('/:name', auth(['admin']), locationController.deleteLocation);

module.exports = router;
