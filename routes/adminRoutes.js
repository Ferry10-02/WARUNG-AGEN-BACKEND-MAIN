const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const adminController = require('../controllers/adminController');

router.get('/users', authMiddleware, roleMiddleware(['admin']), adminController.listUsers);
router.get('/transactions', authMiddleware, roleMiddleware(['admin']), adminController.globalTransactions);
router.get('/dashboard', authMiddleware, roleMiddleware(['admin']), adminController.getDashboardStats);
router.get('/withdrawals/pending', authMiddleware, roleMiddleware(['admin']), adminController.getPendingWithdrawals);
router.get('/transfers', authMiddleware, roleMiddleware(['admin']), adminController.getTransfers);
router.get('/settings', authMiddleware, roleMiddleware(['admin']), adminController.getSettings);
router.put('/settings', authMiddleware, roleMiddleware(['admin']), adminController.updateSettings);

module.exports = router;

