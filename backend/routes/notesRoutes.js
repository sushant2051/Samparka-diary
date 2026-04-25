const express = require('express');
const router = express.Router();
const { addNote, getNotes, editNote, deleteNote } = require('../controllers/notesController');
const { protect } = require('../middleware/authMiddleware');

router.post('/', protect, addNote);
router.get('/:contactId', protect, getNotes);
router.put('/:id', protect, editNote);
router.delete('/:id', protect, deleteNote);

module.exports = router;
