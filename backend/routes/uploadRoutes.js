const express = require('express');
const router = express.Router();
const { uploadPhoto } = require('../controllers/contactController');
const { protect } = require('../middleware/authMiddleware');

router.post('/', protect, uploadPhoto);

module.exports = router;
