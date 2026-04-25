const express = require('express');
const router = express.Router();
const { getEmergencyContacts, toggleEmergencyContact } = require('../controllers/contactController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, getEmergencyContacts);
router.put('/:id', protect, toggleEmergencyContact);

module.exports = router;
