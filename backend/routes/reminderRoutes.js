const express = require('express');
const router = express.Router();
const { addReminder, getReminders, editReminder, deleteReminder } = require('../controllers/reminderController');
const { protect } = require('../middleware/authMiddleware');

router.route('/')
  .post(protect, addReminder)
  .get(protect, getReminders);

router.route('/:id')
  .put(protect, editReminder)
  .delete(protect, deleteReminder);

module.exports = router;
