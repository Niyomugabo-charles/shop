const db = require('./database');

const productController = {
    // Add product
    async addProduct(req, res) {
        try {
            console.log('Add product request received:', {
                body: req.body,
                file: req.file ? req.file.filename : 'no file',
                merchantId: req.merchant.id
            });

            const { name, description, price, compare_price, category_id, stock, sku } = req.body;
            const merchantId = req.merchant.id;

            if (!name || !price || !category_id) {
                return res.status(400).json({ success: false, message: 'Name, price and category are required.' });
            }

            const parsedPrice = parseFloat(price);
            const parsedComparePrice = compare_price ? parseFloat(compare_price) : null;
            const parsedStock = stock ? parseInt(stock, 10) : 1;
            const parsedCategoryId = parseInt(category_id, 10);

            if (!Number.isFinite(parsedPrice) || Number.isNaN(parsedCategoryId)) {
                return res.status(400).json({ success: false, message: 'Invalid price or category selected.' });
            }

            const slug = name.toString().trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');

            let imageUrl = null;
            if (req.file) {
                imageUrl = `/uploads/products/${req.file.filename}`;
                console.log('Image uploaded:', imageUrl);
            }

            const productId = await db.insert('products', {
                merchant_id: merchantId,
                category_id: parsedCategoryId,
                name,
                slug,
                description,
                price: parsedPrice,
                compare_price: parsedComparePrice,
                discount_percent: parsedComparePrice ? Math.round(((parsedComparePrice - parsedPrice) / parsedComparePrice) * 100) : 0,
                image_url: imageUrl,
                stock: parsedStock,
                sku: sku || `SKU-${Date.now()}`,
                is_active: true
            });

            console.log('Product added successfully, ID:', productId);

            res.status(201).json({
                success: true,
                message: 'Product added successfully',
                productId
            });
        } catch (error) {
            console.error('Add product error:', error);
            res.status(500).json({ success: false, message: 'Server error: ' + error.message });
        }
    },
    
    // Get merchant's products
    async getMerchantProducts(req, res) {
        try {
            const merchantId = req.merchant.id;
            
            const products = await db.query(
                `SELECT p.*, c.name as category_name 
                 FROM products p 
                 JOIN categories c ON p.category_id = c.id 
                 WHERE p.merchant_id = ? 
                 ORDER BY p.created_at DESC`,
                [merchantId]
            );
            
            res.json({ success: true, products });
        } catch (error) {
            console.error('Get products error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },

    // Get product categories
    async getCategories(req, res) {
        try {
            const categories = await db.query(
                'SELECT id, name, slug, icon FROM categories WHERE is_active = 1 ORDER BY name'
            );
            res.json({ success: true, categories });
        } catch (error) {
            console.error('Get categories error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },

    // Get single product
    async getProduct(req, res) {
        try {
            const productId = req.params.id;
            
            const product = await db.getOne(
                `SELECT p.*, c.name as category_name, c.slug as category_slug,
                        m.shop_name, m.whatsapp, m.instagram, m.phone as merchant_phone, m.rating as merchant_rating
                 FROM products p 
                 JOIN categories c ON p.category_id = c.id 
                 JOIN merchants m ON p.merchant_id = m.id 
                 WHERE p.id = ? AND p.is_active = TRUE`,
                [productId]
            );
            
            if (!product) {
                return res.status(404).json({ success: false, message: 'Product not found' });
            }
            
            // Increment views
            await db.query('UPDATE products SET views = views + 1 WHERE id = ?', [productId]);
            
            // Get similar products
            const similar = await db.query(
                `SELECT p.*, m.shop_name 
                 FROM products p 
                 JOIN merchants m ON p.merchant_id = m.id 
                 WHERE p.category_id = ? AND p.id != ? AND p.is_active = TRUE 
                 LIMIT 5`,
                [product.category_id, productId]
            );
            
            res.json({ success: true, product, similar });
        } catch (error) {
            console.error('Get product error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },
    
    // Update product
    async updateProduct(req, res) {
        try {
            const productId = req.params.id;
            const merchantId = req.merchant.id;
            const { name, description, price, compare_price, category_id, stock } = req.body;

            const product = await db.getOne('SELECT id FROM products WHERE id = ? AND merchant_id = ?', [productId, merchantId]);
            if (!product) {
                return res.status(404).json({ success: false, message: 'Product not found' });
            }

            const parsedPrice = price !== undefined && price !== '' ? parseFloat(price) : null;
            const parsedComparePrice = compare_price !== undefined && compare_price !== '' ? parseFloat(compare_price) : null;
            const parsedStock = stock !== undefined && stock !== '' ? parseInt(stock, 10) : null;
            const parsedCategoryId = category_id !== undefined && category_id !== '' ? parseInt(category_id, 10) : null;

            const updates = {};
            if (name !== undefined) {
                updates.name = name;
                updates.slug = name.toString().trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
            }
            if (description !== undefined) updates.description = description;
            if (parsedPrice !== null && !Number.isNaN(parsedPrice)) updates.price = parsedPrice;
            if (compare_price !== undefined) {
                updates.compare_price = parsedComparePrice !== null && !Number.isNaN(parsedComparePrice) ? parsedComparePrice : null;
            }
            if (parsedCategoryId !== null && !Number.isNaN(parsedCategoryId)) updates.category_id = parsedCategoryId;
            if (parsedStock !== null && !Number.isNaN(parsedStock)) updates.stock = parsedStock;
            if (req.file) {
                updates.image_url = `/uploads/products/${req.file.filename}`;
            }

            if (Object.keys(updates).length === 0) {
                return res.status(400).json({ success: false, message: 'No valid fields provided for update.' });
            }

            await db.update('products', updates, 'id = ?', [productId]);

            res.json({ success: true, message: 'Product updated successfully' });
        } catch (error) {
            console.error('Update product error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },
    
    // Delete product
    async deleteProduct(req, res) {
        try {
            const productId = req.params.id;
            const merchantId = req.merchant.id;
            
            const result = await db.remove('products', 'id = ? AND merchant_id = ?', [productId, merchantId]);
            
            if (result === 0) {
                return res.status(404).json({ success: false, message: 'Product not found' });
            }
            
            res.json({ success: true, message: 'Product deleted successfully' });
        } catch (error) {
            console.error('Delete product error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },
    
    // Get all products (customer view)
    async getAllProducts(req, res) {
        try {
            const { category, search, sort, page = 1, limit = 20 } = req.query;
            
            let sql = `
                SELECT p.*, c.name as category_name, m.shop_name, m.rating as merchant_rating
                FROM products p
                JOIN categories c ON p.category_id = c.id
                JOIN merchants m ON p.merchant_id = m.id
                WHERE p.is_active = TRUE AND m.is_verified = TRUE
            `;
            const params = [];
            
            if (category) {
                sql += ' AND c.slug = ?';
                params.push(category);
            }
            
            if (search) {
                sql += ' AND (p.name LIKE ? OR p.description LIKE ?)';
                params.push(`%${search}%`, `%${search}%`);
            }
            
            // Sorting
            switch (sort) {
                case 'price_asc':
                    sql += ' ORDER BY p.price ASC';
                    break;
                case 'price_desc':
                    sql += ' ORDER BY p.price DESC';
                    break;
                case 'rating':
                    sql += ' ORDER BY p.rating DESC';
                    break;
                case 'newest':
                default:
                    sql += ' ORDER BY p.created_at DESC';
            }
            
            const offset = (page - 1) * limit;
            sql += ' LIMIT ? OFFSET ?';
            params.push(parseInt(limit), offset);
            
            const products = await db.query(sql, params);
            
            // Get total count
            let countSql = 'SELECT COUNT(*) as total FROM products p WHERE p.is_active = TRUE';
            if (category) countSql += ' AND category_id = (SELECT id FROM categories WHERE slug = ?)';
            if (search) countSql += ' AND (name LIKE ? OR description LIKE ?)';
            
            const total = await db.getOne(countSql, params.slice(0, -2));
            
            res.json({
                success: true,
                products,
                pagination: {
                    currentPage: parseInt(page),
                    totalPages: Math.ceil(total.total / limit),
                    totalProducts: total.total
                }
            });
        } catch (error) {
            console.error('Get all products error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    }
};

module.exports = productController;