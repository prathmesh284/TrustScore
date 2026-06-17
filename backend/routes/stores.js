const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const storeController = require('../controllers/storeController');
const { authenticateToken, authorize } = require('../middleware/auth');

// Optional authentication middleware for store list (to get personal ratings if logged in)
const optionalAuthenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return next();
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (!err) {
      req.user = user;
    }
    next();
  });
};

router.get('/', optionalAuthenticateToken, storeController.getAllStores);
router.post('/', authenticateToken, authorize('admin'), storeController.createStore);
router.post('/:id/rate', authenticateToken, authorize('normal'), storeController.rateStore);
router.get('/owner/dashboard', authenticateToken, authorize('store_owner'), storeController.getStoreOwnerDashboard);
router.get('/admin/dashboard', authenticateToken, authorize('admin'), storeController.getAdminDashboard);
router.get('/:id/reviews', optionalAuthenticateToken, storeController.getStoreReviews);

module.exports = router;
