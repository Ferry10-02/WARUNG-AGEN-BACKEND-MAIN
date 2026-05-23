const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const warungController = require('../controllers/warungController');

router.get('/', authMiddleware, roleMiddleware(['admin', 'agen']), warungController.listWarungs);
router.get('/me', authMiddleware, roleMiddleware(['warung']), warungController.getOwnWarung);
router.get('/dashboard-stats', authMiddleware, roleMiddleware(['warung']), warungController.getDashboardStats);
router.put('/me', authMiddleware, roleMiddleware(['warung']), warungController.updateOwnWarung);
router.get('/settings', authMiddleware, roleMiddleware(['warung']), warungController.getSettings);
router.put('/settings', authMiddleware, roleMiddleware(['warung']), warungController.updateSettings);
router.put('/:id/approve', authMiddleware, roleMiddleware(['admin', 'agen']), warungController.approveWarung);
router.put('/:id/reject', authMiddleware, roleMiddleware(['admin', 'agen']), warungController.rejectWarung);

module.exports = router;
