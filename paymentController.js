const db = require('./database');

const paymentController = {
    // Confirm payment
    async confirmPayment(req, res) {
        try {
            const { order_id, customer_name, customer_phone, amount, transaction_id, payment_method } = req.body;
            
            // Get order details
            const order = await db.getOne(
                'SELECT o.*, p.name as product_name, m.phone as merchant_phone, m.shop_name, m.whatsapp ' +
                'FROM orders o ' +
                'JOIN products p ON o.product_id = p.id ' +
                'JOIN merchants m ON o.merchant_id = m.id ' +
                'WHERE o.id = ?',
                [order_id]
            );
            
            if (!order) {
                return res.status(404).json({ success: false, message: 'Order not found' });
            }
            
            // Create payment record
            const paymentId = await db.insert('payments', {
                order_id,
                merchant_id: order.merchant_id,
                customer_name,
                customer_phone,
                amount,
                transaction_id,
                payment_method,
                status: 'completed',
                confirmed_at: new Date()
            });
            
            // Update order payment status
            await db.update('orders', { payment_status: 'confirmed' }, 'id = ?', [order_id]);
            
            // Prepare SMS message to merchant
            const smsMessage = `💰 PAYMENT CONFIRMATION\n\n` +
                `Customer: ${customer_name}\n` +
                `Phone: ${customer_phone}\n` +
                `Amount: $${amount}\n` +
                `Product: ${order.product_name}\n` +
                `Order #: ${order.order_number}\n` +
                `Transaction ID: ${transaction_id || 'N/A'}\n\n` +
                `Delivery Address: ${order.delivery_address}\n\n` +
                `Please contact the customer to arrange delivery.`;
            
            // Simulate SMS (in production, use actual SMS gateway)
            console.log('📱 SMS TO MERCHANT:', smsMessage);
            console.log(`Merchant Phone: ${order.merchant_phone}`);
            
            // Send confirmation to customer
            const customerMessage = `✅ Payment Confirmed!\n\n` +
                `Order #: ${order.order_number}\n` +
                `Amount: $${amount}\n` +
                `Merchant: ${order.shop_name}\n\n` +
                `The merchant will contact you shortly with delivery details.\n` +
                `You can reach them on WhatsApp: ${order.whatsapp || order.merchant_phone}`;
            
            console.log('📱 SMS TO CUSTOMER:', customerMessage);
            console.log(`Customer Phone: ${customer_phone}`);
            
            res.json({
                success: true,
                message: 'Payment confirmed. Merchant has been notified.',
                order_number: order.order_number
            });
        } catch (error) {
            console.error('Confirm payment error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },
    
    // Get payment status
    async getPaymentStatus(req, res) {
        try {
            const { order_id } = req.params;
            
            const payment = await db.getOne(
                'SELECT * FROM payments WHERE order_id = ? ORDER BY payment_date DESC LIMIT 1',
                [order_id]
            );
            
            res.json({ success: true, payment });
        } catch (error) {
            console.error('Get payment error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },
    
    // Get merchant payments
    async getMerchantPayments(req, res) {
        try {
            const merchantId = req.merchant.id;
            
            const payments = await db.query(
                `SELECT p.*, o.order_number, o.product_name 
                 FROM payments p 
                 JOIN orders o ON p.order_id = o.id 
                 WHERE p.merchant_id = ? 
                 ORDER BY p.payment_date DESC`,
                [merchantId]
            );
            
            res.json({ success: true, payments });
        } catch (error) {
            console.error('Get merchant payments error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    }
};

module.exports = paymentController;