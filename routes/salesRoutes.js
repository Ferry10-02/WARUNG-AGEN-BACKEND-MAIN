const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const salesController = require('../controllers/salesController');

// Warung - create sale
router.post('/', authMiddleware, roleMiddleware(['warung']), salesController.createSale);

// Warung - confirm cash payment
router.post('/:id/confirm-cash', authMiddleware, roleMiddleware(['warung']), salesController.confirmCashPayment);

// Warung - generate QRIS untuk penjualan
router.post('/:id/generate-qris', authMiddleware, roleMiddleware(['warung']), salesController.generateQrisForSale);

// List sales by warung (user's warung) - PUT THIS BEFORE /:id
router.get('/warung/mydata', authMiddleware, async (req, res, next) => {
  try {
    const [warung] = await require('../config/db').query("SELECT id FROM warungs WHERE user_id = ?", [req.user.id]);
    if (warung.length === 0) return res.status(404).json({message: 'Warung not found'});
    
    req.query.warung_id = warung[0].id;
    salesController.listSalesByWarung(req, res, next);
  } catch (err) {
    next(err);
  }
});

// Sales summary (user's warung)
router.get('/warung/mysummary', authMiddleware, async (req, res, next) => {
  try {
    const [warung] = await require('../config/db').query("SELECT id FROM warungs WHERE user_id = ?", [req.user.id]);
    if (warung.length === 0) return res.status(404).json({message: 'Warung not found'});
    
    req.query.warung_id = warung[0].id;
    salesController.getSalesSummary(req, res, next);
  } catch (err) {
    next(err);
  }
});

// Sales report (user's warung, date range)
router.get('/warung/myreport', authMiddleware, async (req, res, next) => {
  try {
    const [warung] = await require('../config/db').query("SELECT id FROM warungs WHERE user_id = ?", [req.user.id]);
    if (warung.length === 0) return res.status(404).json({message: 'Warung not found'});
    
    req.query.warung_id = warung[0].id;
    salesController.getSalesReport(req, res, next);
  } catch (err) {
    next(err);
  }
});

// Get sale detail
router.get('/:id', authMiddleware, salesController.getSaleDetail);

module.exports = router;
