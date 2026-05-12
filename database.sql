-- Create database (SQLite will create the file automatically)
-- USE fashion_marketplace; (not needed in SQLite)

-- =====================================================
-- MERCHANTS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS merchants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    shop_name TEXT NOT NULL,
    owner_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    whatsapp TEXT,
    instagram TEXT,
    address TEXT,
    profile_image TEXT,
    rating REAL DEFAULT 0,
    total_sales INTEGER DEFAULT 0,
    balance REAL DEFAULT 0,
    is_verified BOOLEAN DEFAULT 0,
    is_active BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_login DATETIME NULL
);

-- =====================================================
-- CATEGORIES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    icon TEXT,
    description TEXT,
    parent_id INTEGER DEFAULT NULL,
    is_active BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE SET NULL
);

-- =====================================================
-- PRODUCTS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    merchant_id INTEGER NOT NULL,
    category_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    description TEXT,
    price REAL NOT NULL,
    compare_price REAL,
    discount_percent INTEGER DEFAULT 0,
    image_url TEXT,
    images TEXT,
    stock INTEGER DEFAULT 1,
    sku TEXT,
    rating REAL DEFAULT 0,
    total_reviews INTEGER DEFAULT 0,
    views INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT 1,
    is_featured BOOLEAN DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (merchant_id) REFERENCES merchants(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(id)
);

-- =====================================================
-- CUSTOMERS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE,
    phone TEXT NOT NULL UNIQUE,
    password_hash TEXT,
    address TEXT,
    city TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_order_at DATETIME NULL
);

-- =====================================================
-- ORDERS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_number TEXT UNIQUE NOT NULL,
    merchant_id INTEGER NOT NULL,
    customer_id INTEGER,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_email TEXT,
    delivery_address TEXT NOT NULL,
    city TEXT,
    product_id INTEGER NOT NULL,
    product_name TEXT NOT NULL,
    product_price REAL NOT NULL,
    quantity INTEGER DEFAULT 1,
    subtotal REAL NOT NULL,
    delivery_fee REAL DEFAULT 0,
    total_amount REAL NOT NULL,
    transaction_id TEXT,
    payment_method TEXT,
    payment_status TEXT DEFAULT 'pending',
    delivery_status TEXT DEFAULT 'pending',
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    delivered_at DATETIME NULL,
    FOREIGN KEY (merchant_id) REFERENCES merchants(id),
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
    FOREIGN KEY (product_id) REFERENCES products(id)
);

-- =====================================================
-- MESSAGES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    merchant_id INTEGER NOT NULL,
    customer_id INTEGER,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT 0,
    reply TEXT,
    reply_sent_at DATETIME NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (merchant_id) REFERENCES merchants(id) ON DELETE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
);

-- =====================================================
-- PAYMENTS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    merchant_id INTEGER NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    amount REAL NOT NULL,
    transaction_id TEXT UNIQUE,
    payment_method TEXT,
    status TEXT DEFAULT 'pending',
    payment_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    confirmed_at DATETIME NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id),
    FOREIGN KEY (merchant_id) REFERENCES merchants(id)
);

-- =====================================================
-- REVIEWS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    customer_id INTEGER,
    customer_name TEXT NOT NULL,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    is_approved BOOLEAN DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
);

-- =====================================================
-- CART TABLE (for guest users)
-- =====================================================
CREATE TABLE IF NOT EXISTS cart (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT,
    customer_id INTEGER,
    product_id INTEGER NOT NULL,
    quantity INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id),
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);

-- =====================================================
-- INSERT INITIAL DATA
-- =====================================================

-- Insert categories
INSERT OR IGNORE INTO categories (name, slug, icon) VALUES 
('Shirts', 'shirts', '👔'),
('Jackets', 'jackets', '🧥'),
('Pants', 'pants', '👖'),
('T-Shirts', 't-shirts', '👕'),
('Hoodies', 'hoodies', '👚'),
('Sweaters', 'sweaters', '🧶'),
('Shorts', 'shorts', '🩳'),
('Dresses', 'dresses', '👗'),
('Tops', 'tops', '👚'),
('Jeans', 'jeans', '👖'),
('Bags', 'bags', '👜'),
('Skirts', 'skirts', '👗'),
('Shoes', 'shoes', '👟');

-- Insert demo merchant (password: merchant123)
-- Password hash for 'merchant123' using bcrypt
INSERT OR IGNORE INTO merchants (shop_name, owner_name, email, phone, password_hash, whatsapp, instagram, address, is_verified) VALUES 
('FashionHub Store', 'John Doe', 'merchant@fashionhub.com', '254712345678', '$2b$10$A3K6xxUsNo7HoerFlgwdC.7CWWj9xzVCFrtx.p0c0ISiNTpnFjol6', '254712345678', 'fashionhub', 'Nairobi, Kenya', 1);
UPDATE merchants SET password_hash = '$2b$10$A3K6xxUsNo7HoerFlgwdC.7CWWj9xzVCFrtx.p0c0ISiNTpnFjol6', is_verified = 1 WHERE email = 'merchant@fashionhub.com';

-- Insert sample products
INSERT OR IGNORE INTO products (merchant_id, category_id, name, slug, description, price, compare_price, stock, image_url, is_active) VALUES 
(1, 1, 'Classic White Cotton Shirt', 'classic-white-cotton-shirt', 'Premium quality cotton shirt, perfect for formal and casual wear', 29.99, 49.99, 50, 'https://images.unsplash.com/photo-1598032895397-b9472444bf93?w=400', 1),
(1, 2, 'Premium Leather Jacket', 'premium-leather-jacket', 'Genuine leather jacket, stylish and durable', 89.99, 149.99, 25, 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=400', 1),
(1, 10, 'Slim Fit Stretch Jeans', 'slim-fit-stretch-jeans', 'Comfortable slim fit jeans with stretch fabric', 49.99, 69.99, 100, 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=400', 1),
(1, 8, 'Floral Summer Dress', 'floral-summer-dress', 'Beautiful floral print dress for summer', 39.99, 59.99, 40, 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=400', 1),
(1, 13, 'Comfortable Running Shoes', 'comfortable-running-shoes', 'Lightweight running shoes with great cushioning', 59.99, 89.99, 75, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400', 1);

-- =====================================================
-- TRIGGERS (SQLite compatible)
-- =====================================================

-- Note: SQLite triggers are more limited than MySQL triggers
-- These would need to be implemented in application logic or using different SQLite syntax