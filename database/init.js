const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

// 数据库文件路径
const dbPath = path.join(__dirname, 'cashier_system.db');

// 创建数据库连接
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('数据库连接失败:', err.message);
        return;
    }
    console.log('已连接到 SQLite 数据库');
});

// 读取并执行 SQL 文件
function executeSqlFile(filename) {
    return new Promise((resolve, reject) => {
        const sqlPath = path.join(__dirname, filename);
        const sql = fs.readFileSync(sqlPath, 'utf8');
        
        db.exec(sql, (err) => {
            if (err) {
                console.error(`执行 ${filename} 失败:`, err.message);
                reject(err);
            } else {
                console.log(`✅ ${filename} 执行成功`);
                resolve();
            }
        });
    });
}

// 初始化数据库
async function initDatabase() {
    try {
        console.log('🚀 开始初始化数据库...');
        
        // 执行表结构创建
        await executeSqlFile('schema.sql');
        
        // 执行初始数据插入
        await executeSqlFile('init_data.sql');
        
        console.log('✅ 数据库初始化完成！');
        console.log(`📁 数据库文件位置: ${dbPath}`);
        
    } catch (error) {
        console.error('❌ 数据库初始化失败:', error);
    } finally {
        // 关闭数据库连接
        db.close((err) => {
            if (err) {
                console.error('关闭数据库连接失败:', err.message);
            } else {
                console.log('数据库连接已关闭');
            }
        });
    }
}

// 如果直接运行此文件，则执行初始化
if (require.main === module) {
    initDatabase();
}

module.exports = { initDatabase };
