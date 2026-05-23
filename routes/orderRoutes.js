const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const orderController = require('../controllers/orderController');

router.get('/warung', auth, orderController.getWarungOrders);
router.post('/', auth, orderController.createOrder);

module.exports = router;