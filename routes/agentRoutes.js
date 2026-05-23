const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const agentController = require('../controllers/agentController');

router.get('/', authMiddleware, roleMiddleware(['admin', 'agen']), agentController.listAgents);
router.get('/me', authMiddleware, roleMiddleware(['agen']), agentController.profile);
router.get('/warungs', authMiddleware, roleMiddleware(['agen']), agentController.managedWarungs);
router.post('/transfer', authMiddleware, roleMiddleware(['agen']), agentController.createTransfer);
router.post('/withdraw', authMiddleware, roleMiddleware(['agen']), agentController.requestWithdraw);

module.exports = router;
