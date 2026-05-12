const express = require('express');
const router = express.Router();
const merchantController = require('./merchantController');
const productController = require('./productController');
const orderController = require('./orderController');
const paymentController = require('./paymentController');
const { authenticateMerchant } = require('./auth');
const { uploadSingle } = require('./upload');

// Public routes
router.post('/register', merchantController.register);
router.post('/login', merchantController.login);

// Protected routes
router.use(authenticateMerchant);

// Dashboard
router.get('/dashboard', merchantController.getDashboard);
router.get('/profile', merchantController.getProfile);
router.put('/profile', merchantController.updateProfile);

// Products
router.get('/products', productController.getMerchantProducts);
router.post('/products', uploadSingle('image'), productController.addProduct);
router.put('/products/:id', uploadSingle('image'), productController.updateProduct);
router.delete('/products/:id', productController.deleteProduct);

// Orders
router.get('/orders', orderController.getMerchantOrders);
router.put('/orders/:id/status', orderController.updateOrderStatus);

// Payments
router.get('/payments', paymentController.getMerchantPayments);

// Messages
router.get('/messages', merchantController.getMessages);

module.exports = router;