const express = require('express');
const router = express.Router();
const { getAllUsers, deleteUser, getDashboardStats } = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.use(protect, adminOnly);

router.get('/users', getAllUsers);
router.delete('/user/:id', deleteUser);
router.get('/dashboard', getDashboardStats);

module.exports = router;
