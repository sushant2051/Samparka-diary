const express = require('express');
const router = express.Router();
const { addRelationship, getRelationships, deleteRelationship } = require('../controllers/relationshipController');
const { protect } = require('../middleware/authMiddleware');

router.route('/')
  .post(protect, addRelationship)
  .get(protect, getRelationships);

router.route('/:id')
  .delete(protect, deleteRelationship);

module.exports = router;
