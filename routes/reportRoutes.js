const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const reportController = require('../controllers/reportController');

router.get('/analytics', authMiddleware, roleMiddleware(['admin', 'agen', 'warung']), reportController.analytics);
router.get('/sales-report', authMiddleware, roleMiddleware(['warung']), reportController.getSalesReport);
router.get('/transactions', authMiddleware, roleMiddleware(['warung']), reportController.getTransactionHistory);
router.get('/best-selling', authMiddleware, roleMiddleware(['warung']), reportController.getBestSellingProducts);
router.get('/export/pdf', authMiddleware, reportController.exportPdf);
router.get('/export/excel', authMiddleware, reportController.exportExcel);

module.exports = router;
