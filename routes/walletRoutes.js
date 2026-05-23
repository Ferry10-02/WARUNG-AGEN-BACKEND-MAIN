const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const walletController = require('../controllers/walletController');

// User actions
router.get('/', authMiddleware, walletController.getWallet);
router.get('/history', authMiddleware, walletController.getWalletHistory);
router.post('/topup', authMiddleware, roleMiddleware(['agen']), walletController.topup);
router.post('/transfer', authMiddleware, roleMiddleware(['agen']), walletController.transfer);
router.post('/withdraw', authMiddleware, roleMiddleware(['agen']), walletController.requestWithdraw);
router.post('/stor-tunai', authMiddleware, roleMiddleware(['agen']), walletController.storTunai);

// Admin actions - withdrawal approval
router.get('/withdrawals/list', authMiddleware, roleMiddleware(['admin']), walletController.listWithdrawals);
router.post('/withdrawals/:id/approve', authMiddleware, roleMiddleware(['admin']), walletController.approveWithdrawal);
router.post('/withdrawals/:id/reject', authMiddleware, roleMiddleware(['admin']), walletController.rejectWithdrawal);

module.exports = router;
