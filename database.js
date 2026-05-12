const sqlite3 = require('sqlite3').verbose();
const { promisify } = require('util');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'fashion_marketplace.db');

// Create database connection
const db = new sqlite3.Database(DB_PATH, (err) => {
    if (err) {
        console.error('❌ Database connection failed:', err.message);
    } else {
        console.log('✅ Database connected successfully');
    }
});

// Promisify database methods
const dbAll = promisify(db.all.bind(db));
const dbGet = promisify(db.get.bind(db));
const dbRun = (sql, params = []) => {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function(err) {
            if (err) {
                reject(err);
            } else {
                resolve(this);
            }
        });
    });
};

// Test database connection
const testConnection = async () => {
    try {
        await dbGet('SELECT 1');
        console.log('✅ Database connected successfully');
        return true;
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
        return false;
    }
};

// Initialize database with schema
const initializeDatabase = async () => {
    try {
        const sqlPath = path.join(__dirname, 'database.sql');
        const sqlContent = fs.readFileSync(sqlPath, 'utf8');

        // Remove comments and split SQL into individual statements
        const cleanedSql = sqlContent
            .replace(/--.*$/gm, '')
            .replace(/\/\*[\s\S]*?\*\//g, '')
            .replace(/\r?\n/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();

        const statements = cleanedSql
            .split(';')
            .map(stmt => stmt.trim())
            .filter(stmt => stmt.length > 0)
            .filter(stmt => !/^(CREATE DATABASE|USE)\b/i.test(stmt));

        await dbRun('PRAGMA foreign_keys = ON');

        for (const statement of statements) {
            await dbRun(statement);
        }

        console.log('✅ Database schema initialized');
        return true;
    } catch (error) {
        console.error('❌ Database initialization failed:', error);
        return false;
    }
};

// Query helper
const query = async (sql, params = []) => {
    try {
        return await dbAll(sql, params);
    } catch (error) {
        console.error('Query error:', error);
        throw error;
    }
};

// Get single row
const getOne = async (sql, params = []) => {
    try {
        return await dbGet(sql, params);
    } catch (error) {
        console.error('Query error:', error);
        throw error;
    }
};

// Insert and get ID
const insert = async (table, data) => {
    const keys = Object.keys(data);
    const values = Object.values(data);
    const placeholders = keys.map(() => '?').join(', ');
    const sql = `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${placeholders})`;

    try {
        const result = await dbRun(sql, values);
        return result.lastID;
    } catch (error) {
        console.error('Insert error:', error);
        throw error;
    }
};

// Update
const update = async (table, data, where, whereParams = []) => {
    const setClause = Object.keys(data).map(key => `${key} = ?`).join(', ');
    const sql = `UPDATE ${table} SET ${setClause} WHERE ${where}`;
    const params = [...Object.values(data), ...whereParams];

    try {
        const result = await dbRun(sql, params);
        return result.changes;
    } catch (error) {
        console.error('Update error:', error);
        throw error;
    }
};

// Delete
const remove = async (table, where, params = []) => {
    const sql = `DELETE FROM ${table} WHERE ${where}`;

    try {
        const result = await dbRun(sql, params);
        return result.changes;
    } catch (error) {
        console.error('Delete error:', error);
        throw error;
    }
};

// Transaction helper (simplified for SQLite)
const transaction = async (callback) => {
    try {
        await dbRun('BEGIN TRANSACTION');
        const result = await callback(db);
        await dbRun('COMMIT');
        return result;
    } catch (error) {
        await dbRun('ROLLBACK');
        throw error;
    }
};

module.exports = {
    db,
    query,
    getOne,
    insert,
    update,
    remove,
    transaction,
    testConnection,
    initializeDatabase
};