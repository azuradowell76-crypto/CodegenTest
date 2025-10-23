const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// 数据库连接管理类
class Database {
    constructor() {
        this.dbPath = path.join(__dirname, '../../database/inventory.db');
        this.db = null;
    }

    // 获取数据库连接
    getConnection() {
        if (!this.db) {
            this.db = new sqlite3.Database(this.dbPath, (err) => {
                if (err) {
                    console.error('数据库连接失败:', err);
                } else {
                    console.log('✅ 数据库连接成功');
                }
            });
        }
        return this.db;
    }

    // 执行查询语句
    query(sql, params = []) {
        return new Promise((resolve, reject) => {
            const db = this.getConnection();
            db.all(sql, params, (err, rows) => {
                if (err) {
                    console.error('查询执行失败:', err);
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    }

    // 执行单条查询
    get(sql, params = []) {
        return new Promise((resolve, reject) => {
            const db = this.getConnection();
            db.get(sql, params, (err, row) => {
                if (err) {
                    console.error('查询执行失败:', err);
                    reject(err);
                } else {
                    resolve(row);
                }
            });
        });
    }

    // 执行插入/更新/删除语句
    run(sql, params = []) {
        return new Promise((resolve, reject) => {
            const db = this.getConnection();
            db.run(sql, params, function(err) {
                if (err) {
                    console.error('语句执行失败:', err);
                    reject(err);
                } else {
                    resolve({
                        id: this.lastID,
                        changes: this.changes
                    });
                }
            });
        });
    }

    // 执行事务
    async transaction(operations) {
        const db = this.getConnection();
        
        return new Promise((resolve, reject) => {
            db.serialize(async () => {
                db.run('BEGIN TRANSACTION');
                
                try {
                    const results = [];
                    for (const operation of operations) {
                        const result = await this.run(operation.sql, operation.params);
                        results.push(result);
                    }
                    
                    db.run('COMMIT', (err) => {
                        if (err) {
                            reject(err);
                        } else {
                            resolve(results);
                        }
                    });
                } catch (error) {
                    db.run('ROLLBACK');
                    reject(error);
                }
            });
        });
    }

    // 关闭数据库连接
    close() {
        if (this.db) {
            this.db.close((err) => {
                if (err) {
                    console.error('关闭数据库连接失败:', err);
                } else {
                    console.log('✅ 数据库连接已关闭');
                }
            });
            this.db = null;
        }
    }
}

// 创建单例实例
const database = new Database();

module.exports = database;

