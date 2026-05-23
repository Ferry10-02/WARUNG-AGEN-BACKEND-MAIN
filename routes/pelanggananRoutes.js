const express = require('express');
const router = express.Router();
const pelanggananController = require('../controllers/pelanggananController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// All routes require authentication and warung role
router.use(authMiddleware);
router.use(roleMiddleware(['warung']));

// Get subscriptions list with pagination and filters
router.get('/', pelanggananController.getPelangganan);

// Get subscription statistics
router.get('/stats', pelanggananController.getPelanggananStats);

// Create new subscription
router.post('/', pelanggananController.createPelangganan);

// Get subscription detail
router.get('/:id', pelanggananController.getPelanggananDetail);

// Update subscription
router.put('/:id', pelanggananController.updatePelangganan);

// Delete subscription
router.delete('/:id', pelanggananController.deletePelangganan);

module.exports = router;
