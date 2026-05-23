const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// Public routes - no authentication required
router.post('/register', authController.register);
router.post('/register/warung', authController.registerWarung);
router.post('/register/warung/otp', authController.registerWarungStep1);
router.post('/register/agen/otp', authController.registerAgenStep1);
router.post('/register/agen', authController.registerAgen);
router.post('/verify-otp', authController.verifyOTP);
router.post('/resend-otp', authController.resendOTP);
router.post('/login', authController.login);
router.post('/refresh', authController.refreshToken);
router.post('/logout', authController.logout);

// Protected routes - authentication required
router.get('/profile', authMiddleware, authController.profile);
router.get('/warung/status/:userId', authMiddleware, roleMiddleware(['admin', 'agen']), authController.getWarungStatus);
router.post('/warung/complete-profile', authMiddleware, roleMiddleware(['warung']), authController.completeWarungProfile);
router.post('/agen/complete-profile', authMiddleware, roleMiddleware(['agen']), authController.completeAgenProfile);

module.exports = router;
