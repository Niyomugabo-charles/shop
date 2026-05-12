const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure upload directories exist
const uploadDir = path.join(__dirname, '../uploads');
const productsDir = path.join(uploadDir, 'products');
const merchantsDir = path.join(uploadDir, 'merchants');

try {
    if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
        console.log('✅ Created uploads directory:', uploadDir);
    }
    if (!fs.existsSync(productsDir)) {
        fs.mkdirSync(productsDir, { recursive: true });
        console.log('✅ Created products upload directory:', productsDir);
    }
    if (!fs.existsSync(merchantsDir)) {
        fs.mkdirSync(merchantsDir, { recursive: true });
        console.log('✅ Created merchants upload directory:', merchantsDir);
    }
} catch (err) {
    console.error('❌ Error creating upload directories:', err.message);
}

// Configure storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (file.fieldname === 'profile_image') {
            cb(null, merchantsDir);
        } else {
            cb(null, productsDir);
        }
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

// File filter
const fileFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
        cb(null, true);
    } else {
        cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, webp)'));
    }
};

// Create multer instance with better error handling
const upload = multer({
    storage: storage,
    limits: { 
        fileSize: 5 * 1024 * 1024, // 5MB limit
        fieldSize: 1024 * 1024 // 1MB for other fields
    },
    fileFilter: fileFilter
});

// Error handling middleware for multer
const handleUploadError = (err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        // Multer-specific errors
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ 
                success: false, 
                message: 'File too large. Maximum size is 5MB.' 
            });
        }
        if (err.code === 'LIMIT_FILE_COUNT') {
            return res.status(400).json({ 
                success: false, 
                message: 'Too many files uploaded.' 
            });
        }
        if (err.code === 'LIMIT_UNEXPECTED_FILE') {
            return res.status(400).json({ 
                success: false, 
                message: 'Unexpected file field.' 
            });
        }
        return res.status(400).json({ success: false, message: err.message });
    } else if (err) {
        // Generic errors (including our file filter error)
        return res.status(400).json({ success: false, message: err.message });
    }
    next();
};

// Single image upload
const uploadSingle = (fieldName) => {
    return [upload.single(fieldName), handleUploadError];
};

// Multiple images upload
const uploadMultiple = (fieldName, maxCount) => {
    return [upload.array(fieldName, maxCount), handleUploadError];
};

module.exports = {
    upload,
    uploadSingle,
    uploadMultiple
};