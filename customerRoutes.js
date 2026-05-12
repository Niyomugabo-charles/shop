const express = require('express');
const router = express.Router();
const customerController = require('./customerController');
const productController = require('./productController');
const orderController = require('./orderController');
const { authenticateCustomer } = require('./auth');

// Public routes
router.post('/register', customerController.register);
router.post('/login', customerController.login);

// Products (public)
router.get('/products', productController.getAllProducts);
router.get('/products/:id', productController.getProduct);

// Categories (public)
router.get('/categories', productController.getCategories);
router.post('/messages', customerController.sendMessage);
router.get('/messages/:phone', customerController.getMessages);

// Protected routes
router.use(authenticateCustomer);

// Profile
router.get('/profile', customerController.getProfile);
router.put('/profile', customerController.updateProfile);

// Orders
router.post('/orders', orderController.createOrder);
router.get('/orders', orderController.getCustomerOrders);
router.get('/orders/:id', orderController.getOrder);

// Cart
router.get('/cart', customerController.getCart);
router.post('/cart', customerController.addToCart);
router.put('/cart/:id', customerController.updateCartItem);
router.delete('/cart/:id', customerController.removeFromCart);

module.exports = router;