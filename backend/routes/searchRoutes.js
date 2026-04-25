const express = require('express');
const router = express.Router();
const { searchContacts } = require('../controllers/contactController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, searchContacts);

module.exports = router;
