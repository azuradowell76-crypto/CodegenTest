const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

// 数据库初始化脚本
class DatabaseInitializer {
    constructor() {
        this.dbPath = path.join(__dirname, 'inventory.db');
        this.schemaPath = path.join(__dirname, 'schema.sql');
    }

    // 初始化数据库
    async initialize() {
        try {
            console.log('🚀 开始初始化数据库...');
            
            // 创建数据库连接
            const db = new sqlite3.Database(this.dbPath);
            
            // 读取SQL架构文件
            const schema = fs.readFileSync(this.schemaPath, 'utf8');
            
            // 执行SQL语句创建表结构
            await this.executeSQL(db, schema);
            
            // 插入初始数据
            await this.insertInitialData(db);
            
            // 关闭数据库连接
            db.close();
            
            console.log('✅ 数据库初始化完成！');
            console.log(`📁 数据库文件位置: ${this.dbPath}`);
            
        } catch (error) {
            console.error('❌ 数据库初始化失败:', error);
            throw error;
        }
    }

    // 执行SQL语句
    executeSQL(db, sql) {
        return new Promise((resolve, reject) => {
            db.exec(sql, (err) => {
                if (err) {
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    }

    // 插入初始数据
    async insertInitialData(db) {
        console.log('📝 插入初始数据...');
        
        const initialData = `
            -- 插入示例商品数据
            INSERT OR IGNORE INTO products (sku, name, description, category, unit, cost_price, sale_price, min_stock, max_stock) VALUES
            ('SKU001', 'iPhone 14 Pro', 'Apple iPhone 14 Pro 128GB', '手机', '台', 6000.00, 8999.00, 5, 100),
            ('SKU002', 'MacBook Air M2', 'Apple MacBook Air M2 8GB+256GB', '笔记本', '台', 7000.00, 9999.00, 3, 50),
            ('SKU003', 'AirPods Pro', 'Apple AirPods Pro 第二代', '耳机', '副', 1200.00, 1999.00, 10, 200),
            ('SKU004', 'iPad Air', 'Apple iPad Air 64GB WiFi版', '平板', '台', 3000.00, 4399.00, 5, 80),
            ('SKU005', 'Apple Watch', 'Apple Watch Series 8 GPS版', '手表', '块', 2000.00, 2999.00, 8, 120);

            -- 插入初始库存数据
            INSERT OR IGNORE INTO inventory (product_id, warehouse_code, quantity, reserved_quantity) VALUES
            (1, 'DEFAULT', 50, 5),
            (2, 'DEFAULT', 25, 2),
            (3, 'DEFAULT', 100, 10),
            (4, 'DEFAULT', 40, 3),
            (5, 'DEFAULT', 60, 8);

            -- 插入同步配置
            INSERT OR IGNORE INTO sync_config (name, type, source_system, sync_interval, status) VALUES
            ('默认自动同步', 'auto', 'ERP系统', 3600, 'active'),
            ('手动同步配置', 'manual', '外部API', 0, 'active');
        `;

        await this.executeSQL(db, initialData);
        console.log('✅ 初始数据插入完成');
    }

    // 重置数据库
    async reset() {
        try {
            if (fs.existsSync(this.dbPath)) {
                fs.unlinkSync(this.dbPath);
                console.log('🗑️  已删除现有数据库文件');
            }
            await this.initialize();
        } catch (error) {
            console.error('❌ 重置数据库失败:', error);
            throw error;
        }
    }
}

// 如果直接运行此文件，则初始化数据库
if (require.main === module) {
    const initializer = new DatabaseInitializer();
    
    // 检查命令行参数
    const args = process.argv.slice(2);
    if (args.includes('--reset')) {
        initializer.reset().catch(console.error);
    } else {
        initializer.initialize().catch(console.error);
    }
}

module.exports = DatabaseInitializer;

