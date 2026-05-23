const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customerController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// All routes require authentication and warung role
router.use(authMiddleware);
router.use(roleMiddleware('warung'));

// Get customers list with pagination and filters
router.get('/', customerController.getCustomers);

// Get customer statistics
router.get('/stats', customerController.getCustomerStats);

// Create new customer
router.post('/', customerController.createCustomer);

// Get customer detail
router.get('/:id', customerController.getCustomerDetail);

// Update customer
router.put('/:id', customerController.updateCustomer);

// Delete customer
router.delete('/:id', customerController.deleteCustomer);

// Get customer transactions
router.get('/:id/transactions', customerController.getCustomerTransactions);

module.exports = router;
