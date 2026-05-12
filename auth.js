const jwt = require('jsonwebtoken');
const db = require('./database');

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret_key';

// Generate JWT token
const generateToken = (userId, role) => {
    return jwt.sign({ userId, role }, JWT_SECRET, { expiresIn: '7d' });
};

// Verify JWT token
const verifyToken = (token) => {
    try {
        return jwt.verify(token, JWT_SECRET);
    } catch (error) {
        return null;
    }
};

// Merchant authentication middleware
const authenticateMerchant = async (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        
        if (!token) {
            return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
        }
        
        const decoded = verifyToken(token);
        if (!decoded || decoded.role !== 'merchant') {
            return res.status(401).json({ success: false, message: 'Invalid token.' });
        }
        
        const merchant = await db.getOne('SELECT id, shop_name, email, phone, is_verified FROM merchants WHERE id = ?', [decoded.userId]);
        
        if (!merchant) {
            return res.status(401).json({ success: false, message: 'Merchant not found.' });
        }
        
        req.merchant = merchant;
        next();
    } catch (error) {
        console.error('Auth error:', error);
        res.status(500).json({ success: false, message: 'Authentication failed.' });
    }
};

// Customer authentication middleware
const authenticateCustomer = async (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        
        if (!token) {
            // Allow guest access but with limited features
            req.customer = null;
            return next();
        }
        
        const decoded = verifyToken(token);
        if (decoded && decoded.role === 'customer') {
            const customer = await db.getOne('SELECT id, name, phone, email FROM customers WHERE id = ?', [decoded.userId]);
            req.customer = customer;
        } else {
            req.customer = null;
        }
        next();
    } catch (error) {
        req.customer = null;
        next();
    }
};

// Optional: Session-based auth for simpler implementation
const checkMerchantSession = (req, res, next) => {
    if (!req.session.merchantId) {
        return res.status(401).json({ success: false, message: 'Please login first' });
    }
    next();
};

module.exports = {
    generateToken,
    verifyToken,
    authenticateMerchant,
    authenticateCustomer,
    checkMerchantSession
};