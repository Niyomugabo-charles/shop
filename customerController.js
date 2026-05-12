const bcrypt = require('bcryptjs');
const db = require('./database');
const { generateToken } = require('./auth');

const customerController = {
    // Customer registration
    async register(req, res) {
        try {
            const { name, phone, email, password } = req.body;
            
            // Check if phone exists
            const existing = await db.getOne('SELECT id FROM customers WHERE phone = ?', [phone]);
            if (existing) {
                return res.status(400).json({ success: false, message: 'Phone number already registered' });
            }
            
            // Hash password if provided
            let hashedPassword = null;
            if (password) {
                hashedPassword = await bcrypt.hash(password, 10);
            }
            
            const customerId = await db.insert('customers', {
                name,
                phone,
                email,
                password_hash: hashedPassword
            });
            
            const token = generateToken(customerId, 'customer');
            
            res.status(201).json({
                success: true,
                message: 'Registration successful',
                token,
                customer: { id: customerId, name, phone, email }
            });
        } catch (error) {
            console.error('Customer registration error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },
    
    // Customer login
    async login(req, res) {
        try {
            const { phone, password } = req.body;
            
            const customer = await db.getOne('SELECT * FROM customers WHERE phone = ?', [phone]);
            if (!customer) {
                return res.status(401).json({ success: false, message: 'Invalid credentials' });
            }
            
            if (customer.password_hash) {
                const isValid = await bcrypt.compare(password, customer.password_hash);
                if (!isValid) {
                    return res.status(401).json({ success: false, message: 'Invalid credentials' });
                }
            }
            
            const token = generateToken(customer.id, 'customer');
            
            res.json({
                success: true,
                token,
                customer: { id: customer.id, name: customer.name, phone: customer.phone, email: customer.email }
            });
        } catch (error) {
            console.error('Customer login error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },

    async getProfile(req, res) {
        try {
            if (!req.customer) {
                return res.status(401).json({ success: false, message: 'Authentication required' });
            }

            const customer = await db.getOne('SELECT id, name, email, phone, address, city, created_at FROM customers WHERE id = ?', [req.customer.id]);
            res.json({ success: true, customer });
        } catch (error) {
            console.error('Get profile error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },

    async updateProfile(req, res) {
        try {
            if (!req.customer) {
                return res.status(401).json({ success: false, message: 'Authentication required' });
            }

            const { name, email, phone, address, city } = req.body;
            await db.update('customers', { name, email, phone, address, city }, 'id = ?', [req.customer.id]);
            res.json({ success: true, message: 'Profile updated successfully' });
        } catch (error) {
            console.error('Update profile error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },

    async getCart(req, res) {
        try {
            if (!req.customer) {
                return res.status(401).json({ success: false, message: 'Authentication required' });
            }

            const cartItems = await db.query(
                `SELECT c.id, c.quantity, p.id as product_id, p.name, p.price, p.image_url, p.stock
                 FROM cart c
                 JOIN products p ON c.product_id = p.id
                 WHERE c.customer_id = ?`,
                [req.customer.id]
            );

            res.json({ success: true, cart: cartItems });
        } catch (error) {
            console.error('Get cart error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },

    async addToCart(req, res) {
        try {
            if (!req.customer) {
                return res.status(401).json({ success: false, message: 'Authentication required' });
            }

            const { product_id, quantity = 1 } = req.body;
            const product = await db.getOne('SELECT id, stock FROM products WHERE id = ?', [product_id]);
            if (!product) {
                return res.status(404).json({ success: false, message: 'Product not found' });
            }

            const existingItem = await db.getOne('SELECT id, quantity FROM cart WHERE customer_id = ? AND product_id = ?', [req.customer.id, product_id]);
            if (existingItem) {
                const newQuantity = Math.min(product.stock, existingItem.quantity + quantity);
                await db.update('cart', { quantity: newQuantity }, 'id = ?', [existingItem.id]);
                return res.json({ success: true, message: 'Cart updated successfully' });
            }

            await db.insert('cart', {
                customer_id: req.customer.id,
                product_id,
                quantity: Math.min(product.stock, quantity)
            });

            res.status(201).json({ success: true, message: 'Product added to cart' });
        } catch (error) {
            console.error('Add to cart error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },

    async updateCartItem(req, res) {
        try {
            if (!req.customer) {
                return res.status(401).json({ success: false, message: 'Authentication required' });
            }

            const itemId = req.params.id;
            const { quantity } = req.body;
            const cartItem = await db.getOne('SELECT id, product_id FROM cart WHERE id = ? AND customer_id = ?', [itemId, req.customer.id]);
            if (!cartItem) {
                return res.status(404).json({ success: false, message: 'Cart item not found' });
            }

            await db.update('cart', { quantity }, 'id = ?', [itemId]);
            res.json({ success: true, message: 'Cart item updated successfully' });
        } catch (error) {
            console.error('Update cart item error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },

    async removeFromCart(req, res) {
        try {
            if (!req.customer) {
                return res.status(401).json({ success: false, message: 'Authentication required' });
            }

            const itemId = req.params.id;
            await db.remove('cart', 'id = ? AND customer_id = ?', [itemId, req.customer.id]);
            res.json({ success: true, message: 'Cart item removed successfully' });
        } catch (error) {
            console.error('Remove cart item error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },

    // Send message to merchant
    async sendMessage(req, res) {
        try {
            const { merchant_id, customer_name, customer_phone, message } = req.body;
            
            const messageId = await db.insert('messages', {
                merchant_id,
                customer_name,
                customer_phone,
                message,
                is_read: false
            });
            
            res.json({ success: true, message: 'Message sent successfully', messageId });
        } catch (error) {
            console.error('Send message error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },
    
    // Get customer messages
    async getMessages(req, res) {
        try {
            const { phone } = req.params;
            
            const messages = await db.query(
                `SELECT m.*, m2.shop_name 
                 FROM messages m 
                 JOIN merchants m2 ON m.merchant_id = m2.id 
                 WHERE m.customer_phone = ? 
                 ORDER BY m.created_at DESC`,
                [phone]
            );
            
            res.json({ success: true, messages });
        } catch (error) {
            console.error('Get messages error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    }
};

module.exports = customerController;