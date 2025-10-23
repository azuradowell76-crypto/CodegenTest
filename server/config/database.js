const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs').promises;
const logger = require('../utils/logger');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../database/cashier.db');
const SCHEMA_PATH = path.join(__dirname, '../../database/schema.sql');
const SEED_PATH = path.join(__dirname, '../../database/seed.sql');

let db = null;

/**
 * 获取数据库连接
 */
function getDatabase() {
    if (!db) {
        throw new Error('数据库未初始化，请先调用 initDatabase()');
    }
    return db;
}

/**
 * 初始化数据库
 */
async function initDatabase() {
    try {
        // 确保数据库目录存在
        const dbDir = path.dirname(DB_PATH);
        await fs.mkdir(dbDir, { recursive: true });

        // 创建数据库连接
        db = new sqlite3.Database(DB_PATH, (err) => {
            if (err) {
                logger.error('数据库连接失败:', err);
                throw err;
            }
            logger.info(`数据库连接成功: ${DB_PATH}`);
        });

        // 启用外键约束
        await runQuery('PRAGMA foreign_keys = ON');
        
        // 执行数据库结构创建
        await executeSchemaFile();
        
        // 插入初始数据
        await executeSeedFile();
        
        logger.info('数据库初始化完成');
        
    } catch (error) {
        logger.error('数据库初始化失败:', error);
        throw error;
    }
}

/**
 * 执行数据库结构文件
 */
async function executeSchemaFile() {
    try {
        const schema = await fs.readFile(SCHEMA_PATH, 'utf8');
        const statements = schema.split(';').filter(stmt => stmt.trim());
        
        for (const statement of statements) {
            if (statement.trim()) {
                await runQuery(statement);
            }
        }
        
        logger.info('数据库结构创建完成');
    } catch (error) {
        logger.error('执行数据库结构文件失败:', error);
        throw error;
    }
}

/**
 * 执行数据库种子文件
 */
async function executeSeedFile() {
    try {
        const seed = await fs.readFile(SEED_PATH, 'utf8');
        const statements = seed.split(';').filter(stmt => stmt.trim());
        
        for (const statement of statements) {
            if (statement.trim()) {
                await runQuery(statement);
            }
        }
        
        logger.info('初始数据插入完成');
    } catch (error) {
        logger.error('执行数据库种子文件失败:', error);
        throw error;
    }
}

/**
 * 执行查询（Promise封装）
 */
function runQuery(sql, params = []) {
    return new Promise((resolve, reject) => {
        if (!db) {
            reject(new Error('数据库未初始化'));
            return;
        }

        db.run(sql, params, function(err) {
            if (err) {
                logger.error('SQL执行失败:', { sql, params, error: err.message });
                reject(err);
            } else {
                resolve({ 
                    lastID: this.lastID, 
                    changes: this.changes 
                });
            }
        });
    });
}

/**
 * 查询单行数据
 */
function getQuery(sql, params = []) {
    return new Promise((resolve, reject) => {
        if (!db) {
            reject(new Error('数据库未初始化'));
            return;
        }

        db.get(sql, params, (err, row) => {
            if (err) {
                logger.error('SQL查询失败:', { sql, params, error: err.message });
                reject(err);
            } else {
                resolve(row);
            }
        });
    });
}

/**
 * 查询多行数据
 */
function allQuery(sql, params = []) {
    return new Promise((resolve, reject) => {
        if (!db) {
            reject(new Error('数据库未初始化'));
            return;
        }

        db.all(sql, params, (err, rows) => {
            if (err) {
                logger.error('SQL查询失败:', { sql, params, error: err.message });
                reject(err);
            } else {
                resolve(rows || []);
            }
        });
    });
}

/**
 * 开始事务
 */
function beginTransaction() {
    return runQuery('BEGIN TRANSACTION');
}

/**
 * 提交事务
 */
function commitTransaction() {
    return runQuery('COMMIT');
}

/**
 * 回滚事务
 */
function rollbackTransaction() {
    return runQuery('ROLLBACK');
}

/**
 * 执行事务
 */
async function executeTransaction(callback) {
    try {
        await beginTransaction();
        const result = await callback();
        await commitTransaction();
        return result;
    } catch (error) {
        await rollbackTransaction();
        throw error;
    }
}

/**
 * 关闭数据库连接
 */
function closeDatabase() {
    return new Promise((resolve, reject) => {
        if (db) {
            db.close((err) => {
                if (err) {
                    logger.error('关闭数据库失败:', err);
                    reject(err);
                } else {
                    logger.info('数据库连接已关闭');
                    db = null;
                    resolve();
                }
            });
        } else {
            resolve();
        }
    });
}

/**
 * 备份数据库
 */
async function backupDatabase(backupPath) {
    try {
        const data = await fs.readFile(DB_PATH);
        await fs.writeFile(backupPath, data);
        logger.info(`数据库备份完成: ${backupPath}`);
        return true;
    } catch (error) {
        logger.error('数据库备份失败:', error);
        throw error;
    }
}

/**
 * 恢复数据库
 */
async function restoreDatabase(backupPath) {
    try {
        // 关闭当前连接
        if (db) {
            await closeDatabase();
        }
        
        // 复制备份文件
        const data = await fs.readFile(backupPath);
        await fs.writeFile(DB_PATH, data);
        
        // 重新初始化数据库连接
        await initDatabase();
        
        logger.info(`数据库恢复完成: ${backupPath}`);
        return true;
    } catch (error) {
        logger.error('数据库恢复失败:', error);
        throw error;
    }
}

module.exports = {
    initDatabase,
    getDatabase,
    runQuery,
    getQuery,
    allQuery,
    beginTransaction,
    commitTransaction,
    rollbackTransaction,
    executeTransaction,
    closeDatabase,
    backupDatabase,
    restoreDatabase
};
