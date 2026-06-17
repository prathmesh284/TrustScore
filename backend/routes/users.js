const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticateToken, authorize } = require('../middleware/auth');

router.get('/', authenticateToken, authorize('admin'), userController.getAllUsers);
router.post('/', authenticateToken, authorize('admin'), userController.createUser);

module.exports = router;
