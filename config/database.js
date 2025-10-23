// 数据库配置文件

const path = require('path');

const config = {
    // SQLite配置
    sqlite: {
        database: path.join(__dirname, '../database/inventory.db'),
        options: {
            // 启用外键约束
            foreign_keys: true,
            // 启用WAL模式提高并发性能
            journal_mode: 'WAL',
            // 设置同步模式
            synchronous: 'NORMAL',
            // 设置缓存大小
            cache_size: -64000, // 64MB
            // 设置临时存储
            temp_store: 'MEMORY'
        }
    },

    // MySQL配置（可选）
    mysql: {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 3306,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'inventory_management',
        charset: 'utf8mb4',
        timezone: '+08:00',
        acquireTimeout: 60000,
        timeout: 60000,
        reconnect: true
    },

    // 连接池配置
    pool: {
        min: 2,
        max: 10,
        acquire: 30000,
        idle: 10000
    }
};

module.exports = config;

