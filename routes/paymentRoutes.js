const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const paymentController = require('../controllers/paymentController');

// =============================================
// TRIPAY - TOPUP
// =============================================
router.post('/topup', authMiddleware, roleMiddleware(['agen', 'warung']), paymentController.createTopupOrder);

// =============================================
// TRIPAY - PULSA
// =============================================
router.post('/pulsa', authMiddleware, roleMiddleware(['agen']), paymentController.createPulsaOrder);

// =============================================
// TRIPAY - DATA
// =============================================
router.post('/data', authMiddleware, roleMiddleware(['agen']), paymentController.createDataOrder);

// =============================================
// TRIPAY - CREATE ORDER (unified endpoint for frontend)
// Routes to appropriate handler based on type: topup, pulsa, or data
// =============================================
router.post('/create-order', authMiddleware, async (req, res, next) => {
  try {
    const { type = 'topup' } = req.body;
    
    switch(type.toLowerCase()) {
      case 'pulsa':
        return paymentController.createPulsaOrder(req, res, next);
      case 'data':
        return paymentController.createDataOrder(req, res, next);
      case 'topup':
      default:
        return paymentController.createTopupOrder(req, res, next);
    }
  } catch (err) {
    next(err);
  }
});

// =============================================
// TRIPAY - QRIS (for warung topup/payment)
// =============================================
router.post('/qris', authMiddleware, roleMiddleware(['agen', 'warung']), paymentController.createTopupOrder);

// =============================================
// TRIPAY - STATUS & VERIFICATION
// =============================================
router.post('/check-status', authMiddleware, paymentController.checkTransactionStatus);
router.get('/verify/:reference', authMiddleware, paymentController.verifyPayment);

// =============================================
// PAYMENTS - VERIFY (alternative plural endpoint for frontend compatibility)
// =============================================
router.get('/payments/verify/:reference', authMiddleware, paymentController.verifyPayment);

// =============================================
// WEBHOOKS
// =============================================
router.post('/callback/tripay', paymentController.tripayCallback);

// =============================================
// GENERAL
// =============================================
router.get('/history', authMiddleware, paymentController.listUserPayments);
router.get('/:reference', authMiddleware, paymentController.getPaymentDetails);

module.exports = router;
