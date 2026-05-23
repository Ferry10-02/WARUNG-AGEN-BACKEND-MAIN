const express = require('express');
const router = express.Router();
const cashierController = require('../controllers/cashierController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// ============================================================
// CASHIER/POS ROUTES
// ============================================================

// Middleware: Only for warung or admin
const cashierAuth = [authMiddleware, roleMiddleware(['warung', 'admin'])];

// 1. Open Cashier Session
router.post('/:warung_id/sessions/open', cashierAuth, cashierController.openSession);

// 2. Get Active Session
router.get('/:warung_id/sessions/active', cashierAuth, cashierController.getActiveSession);

// 3. Create Transaction (Main POS Feature)
router.post('/:warung_id/transactions', cashierAuth, cashierController.createTransaction);

// 4. Get Transactions by Date Range
router.get('/:warung_id/transactions', cashierAuth, cashierController.getTransactionsByDate);

// 5. Close Cashier Session
router.post('/:warung_id/sessions/:session_id/close', cashierAuth, cashierController.closeSession);

// 6. Get Sales Summary
router.get('/:warung_id/sales-summary', cashierAuth, cashierController.getSalesSummary);

// 7. Apply Discount Code
router.post('/:warung_id/discounts/validate', cashierAuth, cashierController.applyDiscount);

// 8. Get Products for POS
router.get('/:warung_id/products-pos', cashierAuth, cashierController.getProductsForPos);

// 9. Void Transaction
router.post('/:warung_id/transactions/:transaction_id/void', cashierAuth, cashierController.voidTransaction);

module.exports = router;
