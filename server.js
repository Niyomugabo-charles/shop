const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const session = require('express-session');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const db = require('./database');
const merchantRoutes = require('./merchantRoutes');
const customerRoutes = require('./customerRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Enhanced CORS for file uploads
app.use(cors({
    origin: true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    maxAge: 86400 // 24 hours
}));

// CORS already handles OPTIONS requests globally above
// No need for separate app.options() call

// Security headers
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://cdnjs.cloudflare.com"],
            scriptSrc: ["'self'", "'unsafe-inline'", "https://cdnjs.cloudflare.com"],
            imgSrc: ["'self'", "data:", "https://via.placeholder.com"],
            connectSrc: ["'self'"],
            fontSrc: ["'self'", "https://cdnjs.cloudflare.com"],
            mediaSrc: ["'self'"]
        }
    },
    crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// Logging - detailed for debugging
app.use(morgan('dev', {
    skip: (req, res) => {
        // Skip logging for health checks and static files
        return req.path === '/api/health' || 
               req.path.startsWith('/uploads') || 
               req.path.endsWith('.css') || 
               req.path.endsWith('.js') ||
               req.path.endsWith('.png') ||
               req.path.endsWith('.jpg') ||
               req.path.endsWith('.ico');
    }
}));

// Session middleware first (before body parsers for concurrent session handling)
app.use(session({
    secret: process.env.SESSION_SECRET || 'your_session_secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: process.env.NODE_ENV === 'production',
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
}));

// Static files - serve BEFORE body parsers to avoid interference
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
app.use(express.static(path.join(__dirname, '../front end')));

// Body parsers - after static files
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb', parameterLimit: 10000 }));

// Serve customer interface directly at root and redirect index landing page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../front end/customer.html'));
});

app.get('/index.html', (req, res) => {
    res.redirect(301, '/customer.html');
});

// API Routes
app.use('/api/merchant', merchantRoutes);
app.use('/api/customer', customerRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Favicon route
app.get('/favicon.ico', (req, res) => res.status(204).end());

// Catch-all for frontend
app.use((req, res) => {
    res.sendFile(path.join(__dirname, '../front end/customer.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Something went wrong!',
        ...(process.env.NODE_ENV === 'development' && { error: err.stack })
    });
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
    // Log but don't crash - server continues running
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
    // Graceful shutdown could be implemented here
});

// Start server
const startServer = async () => {
    const dbConnected = await db.testConnection();
    if (dbConnected) {
        // Initialize database schema
        const dbInitialized = await db.initializeDatabase();
        if (dbInitialized) {
            console.log('✅ Database schema initialized');
        } else {
            console.error('❌ Failed to initialize database schema');
            process.exit(1);
        }

        app.listen(PORT, () => {
            console.log(`\n🚀 Server is running!`);
            console.log(`📍 URL: http://localhost:${PORT}`);
            console.log(`\n📱 Customer Interface: http://localhost:${PORT}`);
            console.log(`🏪 Merchant Dashboard: http://localhost:${PORT}/merchat.html`);
            console.log(`\n🔐 Demo Merchant Login:`);
            console.log(`   Email: merchant@fashionhub.com`);
            console.log(`   Password: merchant123`);
            console.log(`\n✅ System ready!`);
        });
    } else {
        console.error('❌ Cannot start server without database connection');
        process.exit(1);
    }
};

startServer();