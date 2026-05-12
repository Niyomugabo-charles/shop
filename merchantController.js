const bcrypt = require('bcryptjs');
const db = require('./database');
const { generateToken } = require('./auth');
const { uploadSingle } = require('./upload');

const merchantController = {
    // Merchant registration
    async register(req, res) {
        try {
            const { shop_name, owner_name, email, phone, password, whatsapp, instagram, address } = req.body;
            
            // Check if email exists
            const existingEmail = await db.getOne('SELECT id FROM merchants WHERE email = ?', [email]);
            if (existingEmail) {
                return res.status(400).json({ success: false, message: 'Email already registered' });
            }
            
            // Check if phone exists
            const existingPhone = await db.getOne('SELECT id FROM merchants WHERE phone = ?', [phone]);
            if (existingPhone) {
                return res.status(400).json({ success: false, message: 'Phone number already registered' });
            }
            
            // Hash password
            const hashedPassword = await bcrypt.hash(password, 10);
            
            // Insert merchant
            const merchantId = await db.insert('merchants', {
                shop_name,
                owner_name,
                email,
                phone,
                password_hash: hashedPassword,
                whatsapp,
                instagram,
                address,
                is_verified: false
            });
            
            // Generate token
            const token = generateToken(merchantId, 'merchant');
            
            res.status(201).json({
                success: true,
                message: 'Registration successful. Please wait for verification.',
                token,
                merchant: { id: merchantId, shop_name, email, phone }
            });
        } catch (error) {
            console.error('Registration error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },
    
    // Merchant login
    async login(req, res) {
        try {
            const { email, phone, password } = req.body;
            
            let merchant;
            if (email) {
                merchant = await db.getOne('SELECT * FROM merchants WHERE email = ?', [email]);
            } else if (phone) {
                merchant = await db.getOne('SELECT * FROM merchants WHERE phone = ?', [phone]);
            }
            
            if (!merchant) {
                return res.status(401).json({ success: false, message: 'Invalid credentials' });
            }
            
            const isValidPassword = await bcrypt.compare(password, merchant.password_hash);
            if (!isValidPassword) {
                return res.status(401).json({ success: false, message: 'Invalid credentials' });
            }
            
            // Update last login
            await db.query("UPDATE merchants SET last_login = datetime('now') WHERE id = ?", [merchant.id]);
            
            // Generate token
            const token = generateToken(merchant.id, 'merchant');
            
            res.json({
                success: true,
                message: 'Login successful',
                token,
                merchant: {
                    id: merchant.id,
                    shop_name: merchant.shop_name,
                    email: merchant.email,
                    phone: merchant.phone,
                    whatsapp: merchant.whatsapp,
                    instagram: merchant.instagram,
                    is_verified: merchant.is_verified
                }
            });
        } catch (error) {
            console.error('Login error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },
    
    // Get merchant dashboard stats
    async getDashboard(req, res) {
        try {
            const merchantId = req.merchant.id;
            
            // Get total products
            const products = await db.getOne('SELECT COUNT(*) as total FROM products WHERE merchant_id = ?', [merchantId]);
            
            // Get total orders
            const orders = await db.getOne('SELECT COUNT(*) as total, SUM(total_amount) as revenue FROM orders WHERE merchant_id = ? AND delivery_status != "cancelled"', [merchantId]);
            
            // Get pending orders
            const pendingOrders = await db.getOne('SELECT COUNT(*) as total FROM orders WHERE merchant_id = ? AND delivery_status = "pending"', [merchantId]);
            
            // Get unread messages
            const messages = await db.getOne('SELECT COUNT(*) as total FROM messages WHERE merchant_id = ? AND is_read = FALSE', [merchantId]);
            
            // Get recent orders
            const recentOrders = await db.query(
                `SELECT o.*, p.name as product_name 
                 FROM orders o 
                 JOIN products p ON o.product_id = p.id 
                 WHERE o.merchant_id = ? 
                 ORDER BY o.created_at DESC 
                 LIMIT 10`,
                [merchantId]
            );
            
            // Get recent payments
            const recentPayments = await db.query(
                `SELECT * FROM payments 
                 WHERE merchant_id = ? 
                 ORDER BY payment_date DESC 
                 LIMIT 10`,
                [merchantId]
            );
            
            res.json({
                success: true,
                data: {
                    totalProducts: products?.total || 0,
                    totalOrders: orders?.total || 0,
                    totalRevenue: orders?.revenue || 0,
                    pendingOrders: pendingOrders?.total || 0,
                    unreadMessages: messages?.total || 0,
                    recentOrders,
                    recentPayments
                }
            });
        } catch (error) {
            console.error('Dashboard error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },
    
    // Get merchant profile
    async getProfile(req, res) {
        try {
            const merchant = await db.getOne(
                'SELECT id, shop_name, owner_name, email, phone, whatsapp, instagram, address, profile_image, rating, total_sales, is_verified, created_at FROM merchants WHERE id = ?',
                [req.merchant.id]
            );
            
            res.json({ success: true, merchant });
        } catch (error) {
            console.error('Get profile error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },
    
    // Update merchant profile
    async updateProfile(req, res) {
        try {
            const { shop_name, owner_name, email, phone, whatsapp, instagram, address } = req.body;
            
            await db.update('merchants', 
                { shop_name, owner_name, email, phone, whatsapp, instagram, address },
                'id = ?',
                [req.merchant.id]
            );
            
            res.json({ success: true, message: 'Profile updated successfully' });
        } catch (error) {
            console.error('Update profile error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },

    async getMessages(req, res) {
        try {
            const merchantId = req.merchant.id;
            const messages = await db.query(
                `SELECT m.* FROM messages m WHERE m.merchant_id = ? ORDER BY m.created_at DESC`,
                [merchantId]
            );
            res.json({ success: true, messages });
        } catch (error) {
            console.error('Get messages error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    }
};

module.exports = merchantController;