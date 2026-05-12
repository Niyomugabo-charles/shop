// frontend/js/api.js
const API_BASE_URL = 'http://localhost:3000/api';

class APIService {
    constructor() {
        this.token = localStorage.getItem('merchantToken') || localStorage.getItem('customerToken');
    }

    // Set auth token
    setToken(token, role) {
        this.token = token;
        if (role === 'merchant') {
            localStorage.setItem('merchantToken', token);
        } else if (role === 'customer') {
            localStorage.setItem('customerToken', token);
        }
    }

    // Clear token
    clearToken() {
        this.token = null;
        localStorage.removeItem('merchantToken');
        localStorage.removeItem('customerToken');
        localStorage.removeItem('merchant');
        localStorage.removeItem('customer');
    }

    // Get headers
    getHeaders() {
        const headers = {
            'Content-Type': 'application/json',
        };
        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }
        return headers;
    }

    // Generic request method
    async request(endpoint, options = {}) {
        try {
            const response = await fetch(`${API_BASE_URL}${endpoint}`, {
                ...options,
                headers: this.getHeaders(),
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.message || 'Request failed');
            }
            
            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // ==================== MERCHANT APIS ====================
    
    // Merchant Login
    async merchantLogin(email, phone, password) {
        const payload = {};
        if (email) payload.email = email;
        if (phone) payload.phone = phone;
        payload.password = password;
        
        const data = await this.request('/merchant/login', {
            method: 'POST',
            body: JSON.stringify(payload)
        });
        
        if (data.success) {
            this.setToken(data.token, 'merchant');
            localStorage.setItem('merchant', JSON.stringify(data.merchant));
        }
        return data;
    }

    // Merchant Register
    async merchantRegister(merchantData) {
        const data = await this.request('/merchant/register', {
            method: 'POST',
            body: JSON.stringify(merchantData)
        });
        
        if (data.success) {
            this.setToken(data.token, 'merchant');
            localStorage.setItem('merchant', JSON.stringify(data.merchant));
        }
        return data;
    }

    // Get Merchant Dashboard
    async getMerchantDashboard() {
        return await this.request('/merchant/dashboard');
    }

    // Get Merchant Profile
    async getMerchantProfile() {
        return await this.request('/merchant/profile');
    }

    // Update Merchant Profile
    async updateMerchantProfile(profileData) {
        return await this.request('/merchant/profile', {
            method: 'PUT',
            body: JSON.stringify(profileData)
        });
    }

    // Get Merchant Products
    async getMerchantProducts() {
        return await this.request('/merchant/products');
    }

    // Add Product (with image)
    async addProduct(formData) {
        const response = await fetch(`${API_BASE_URL}/merchant/products`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.token}`
            },
            body: formData
        });
        return await response.json();
    }

    // Update Product
    async updateProduct(productId, formData) {
        const response = await fetch(`${API_BASE_URL}/merchant/products/${productId}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${this.token}`
            },
            body: formData
        });
        return await response.json();
    }

    // Delete Product
    async deleteProduct(productId) {
        return await this.request(`/merchant/products/${productId}`, {
            method: 'DELETE'
        });
    }

    // Get Merchant Orders
    async getMerchantOrders(status = null) {
        let url = '/merchant/orders';
        if (status) url += `?status=${status}`;
        return await this.request(url);
    }

    // Update Order Status
    async updateOrderStatus(orderId, deliveryStatus, paymentStatus) {
        return await this.request(`/merchant/orders/${orderId}/status`, {
            method: 'PUT',
            body: JSON.stringify({ delivery_status: deliveryStatus, payment_status: paymentStatus })
        });
    }

    // Get Merchant Payments
    async getMerchantPayments() {
        return await this.request('/merchant/payments');
    }

    // ==================== CUSTOMER APIS ====================

    // Get All Products (with filters)
    async getProducts(filters = {}) {
        const params = new URLSearchParams(filters);
        return await this.request(`/customer/products?${params.toString()}`);
    }

    // Get Single Product
    async getProduct(productId) {
        return await this.request(`/customer/products/${productId}`);
    }

    // Get Categories
    async getCategories() {
        return await this.request('/customer/categories');
    }

    // Customer Login/Register (no password required for simple flow)
    async customerLogin(phone, name = null) {
        // First try to login
        try {
            const data = await this.request('/customer/login', {
                method: 'POST',
                body: JSON.stringify({ phone, password: phone }) // Use phone as default password
            });
            if (data.success) {
                this.setToken(data.token, 'customer');
                localStorage.setItem('customer', JSON.stringify(data.customer));
            }
            return data;
        } catch (error) {
            // If not registered, register new customer
            if (name) {
                const registerData = await this.request('/customer/register', {
                    method: 'POST',
                    body: JSON.stringify({ name, phone, password: phone })
                });
                if (registerData.success) {
                    this.setToken(registerData.token, 'customer');
                    localStorage.setItem('customer', JSON.stringify(registerData.customer));
                }
                return registerData;
            }
            throw error;
        }
    }

    // Create Order
    async createOrder(orderData) {
        return await this.request('/customer/order', {
            method: 'POST',
            body: JSON.stringify(orderData)
        });
    }

    // Get Customer Orders
    async getCustomerOrders(phone) {
        return await this.request(`/customer/orders/${phone}`);
    }

    // Send Message to Merchant
    async sendMessage(messageData) {
        return await this.request('/customer/message', {
            method: 'POST',
            body: JSON.stringify(messageData)
        });
    }

    // Get Customer Messages
    async getCustomerMessages(phone) {
        return await this.request(`/customer/messages/${phone}`);
    }

    // Confirm Payment
    async confirmPayment(paymentData) {
        return await this.request('/customer/payment/confirm', {
            method: 'POST',
            body: JSON.stringify(paymentData)
        });
    }

    // Get Payment Status
    async getPaymentStatus(orderId) {
        return await this.request(`/customer/payment/status/${orderId}`);
    }
}

// Create global instance
const api = new APIService();