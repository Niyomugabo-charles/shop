const db = require('./database');

const orderController = {
    // Create new order
    async createOrder(req, res) {
        try {
            const { product_id, customer_name, customer_phone, delivery_address, quantity = 1, notes } = req.body;
            
            // Get product details
            const product = await db.getOne('SELECT * FROM products WHERE id = ? AND is_active = TRUE', [product_id]);
            if (!product) {
                return res.status(404).json({ success: false, message: 'Product not found' });
            }
            
            // Check stock
            if (product.stock < quantity) {
                return res.status(400).json({ success: false, message: 'Insufficient stock' });
            }
            
            // Calculate totals
            const subtotal = product.price * quantity;
            const deliveryFee = 5.00; // Fixed delivery fee
            const totalAmount = subtotal + deliveryFee;
            
            // Get or create customer
            let customerId = null;
            if (req.customer) {
                customerId = req.customer.id;
            } else {
                const existingCustomer = await db.getOne('SELECT id FROM customers WHERE phone = ?', [customer_phone]);
                if (existingCustomer) {
                    customerId = existingCustomer.id;
                }
            }
            
            // Create order
            const orderId = await db.insert('orders', {
                merchant_id: product.merchant_id,
                customer_id: customerId,
                customer_name,
                customer_phone,
                delivery_address,
                product_id,
                product_name: product.name,
                product_price: product.price,
                quantity,
                subtotal,
                delivery_fee: deliveryFee,
                total_amount: totalAmount,
                payment_status: 'pending',
                delivery_status: 'pending',
                notes
            });
            
            // Update product stock
            await db.query('UPDATE products SET stock = stock - ? WHERE id = ?', [quantity, product_id]);
            
            // Get the created order
            const order = await db.getOne('SELECT * FROM orders WHERE id = ?', [orderId]);
            
            res.status(201).json({
                success: true,
                message: 'Order created successfully',
                order
            });
        } catch (error) {
            console.error('Create order error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },
    
    // Get merchant orders
    async getMerchantOrders(req, res) {
        try {
            const merchantId = req.merchant.id;
            const { status, page = 1, limit = 20 } = req.query;
            
            let sql = 'SELECT * FROM orders WHERE merchant_id = ?';
            const params = [merchantId];
            
            if (status) {
                sql += ' AND delivery_status = ?';
                params.push(status);
            }
            
            sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
            const offset = (page - 1) * limit;
            params.push(parseInt(limit), offset);
            
            const orders = await db.query(sql, params);
            
            res.json({ success: true, orders });
        } catch (error) {
            console.error('Get merchant orders error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },
    
    // Update order status
    async updateOrderStatus(req, res) {
        try {
            const orderId = req.params.id;
            const merchantId = req.merchant.id;
            const { delivery_status, payment_status } = req.body;
            
            // Verify order belongs to merchant
            const order = await db.getOne('SELECT id FROM orders WHERE id = ? AND merchant_id = ?', [orderId, merchantId]);
            if (!order) {
                return res.status(404).json({ success: false, message: 'Order not found' });
            }
            
            const updates = {};
            if (delivery_status) updates.delivery_status = delivery_status;
            if (payment_status) updates.payment_status = payment_status;
            if (delivery_status === 'delivered') updates.delivered_at = new Date();
            
            await db.update('orders', updates, 'id = ?', [orderId]);
            
            res.json({ success: true, message: 'Order status updated' });
        } catch (error) {
            console.error('Update order error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },
    
    // Get customer orders by phone
    async getCustomerOrders(req, res) {
        try {
            let phone = null;
            if (req.customer) {
                phone = req.customer.phone;
            } else if (req.query.phone) {
                phone = req.query.phone;
            }

            if (!phone) {
                return res.status(400).json({ success: false, message: 'Customer phone is required' });
            }
            
            const orders = await db.query(
                `SELECT o.*, p.image_url, m.shop_name 
                 FROM orders o 
                 JOIN products p ON o.product_id = p.id 
                 JOIN merchants m ON o.merchant_id = m.id 
                 WHERE o.customer_phone = ? 
                 ORDER BY o.created_at DESC`,
                [phone]
            );
            
            res.json({ success: true, orders });
        } catch (error) {
            console.error('Get customer orders error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },

    // Get single order
    async getOrder(req, res) {
        try {
            const orderId = req.params.id;
            const order = await db.getOne('SELECT * FROM orders WHERE id = ?', [orderId]);
            if (!order) {
                return res.status(404).json({ success: false, message: 'Order not found' });
            }
            res.json({ success: true, order });
        } catch (error) {
            console.error('Get order error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    }
};

module.exports = orderController;