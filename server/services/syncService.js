const database = require('../models/database');
const cron = require('node-cron');
const moment = require('moment');

// 库存同步服务
class SyncService {
    constructor() {
        this.syncJobs = new Map(); // 存储定时任务
        this.isRunning = false;
    }

    // 启动自动同步服务
    async startAutoSync() {
        try {
            console.log('🔄 启动自动同步服务...');
            
            // 获取所有激活的同步配置
            const configs = await database.query(
                'SELECT * FROM sync_config WHERE status = "active" AND type = "auto"'
            );

            for (const config of configs) {
                await this.scheduleSync(config);
            }

            this.isRunning = true;
            console.log(`✅ 自动同步服务启动成功，共配置 ${configs.length} 个同步任务`);

        } catch (error) {
            console.error('❌ 启动自动同步服务失败:', error);
        }
    }

    // 停止自动同步服务
    stopAutoSync() {
        console.log('🛑 停止自动同步服务...');
        
        // 停止所有定时任务
        for (const [configId, task] of this.syncJobs) {
            task.stop();
            console.log(`停止同步任务: ${configId}`);
        }
        
        this.syncJobs.clear();
        this.isRunning = false;
        console.log('✅ 自动同步服务已停止');
    }

    // 调度同步任务
    async scheduleSync(config) {
        try {
            // 计算cron表达式
            const cronExpression = this.getCronExpression(config.sync_interval);
            
            console.log(`📅 配置同步任务: ${config.name}, 间隔: ${config.sync_interval}秒, Cron: ${cronExpression}`);

            // 创建定时任务
            const task = cron.schedule(cronExpression, async () => {
                await this.executeSync(config);
            }, {
                scheduled: false
            });

            // 启动任务
            task.start();
            
            // 保存任务引用
            this.syncJobs.set(config.id, task);

        } catch (error) {
            console.error(`配置同步任务失败 [${config.name}]:`, error);
        }
    }

    // 执行同步
    async executeSync(config) {
        const startTime = new Date();
        console.log(`🔄 开始执行同步任务: ${config.name} [${moment().format('YYYY-MM-DD HH:mm:ss')}]`);

        try {
            let syncResult;

            // 根据源系统类型执行不同的同步逻辑
            switch (config.source_system) {
                case 'ERP系统':
                    syncResult = await this.syncFromERP(config);
                    break;
                case '外部API':
                    syncResult = await this.syncFromAPI(config);
                    break;
                case '文件导入':
                    syncResult = await this.syncFromFile(config);
                    break;
                default:
                    syncResult = await this.mockSync(config);
            }

            // 更新同步配置的最后同步时间
            await database.run(
                'UPDATE sync_config SET last_sync_time = CURRENT_TIMESTAMP WHERE id = ?',
                [config.id]
            );

            const duration = new Date() - startTime;
            console.log(`✅ 同步任务完成: ${config.name}, 耗时: ${duration}ms, 结果: ${JSON.stringify(syncResult)}`);

        } catch (error) {
            console.error(`❌ 同步任务失败 [${config.name}]:`, error);
        }
    }

    // 从ERP系统同步
    async syncFromERP(config) {
        // 模拟ERP系统同步逻辑
        console.log('📡 从ERP系统同步库存数据...');
        
        // 这里应该是实际的ERP系统API调用
        // 为了演示，我们模拟一些数据变化
        const mockUpdates = [
            { product_id: 1, warehouse_code: 'DEFAULT', new_quantity: Math.floor(Math.random() * 100) + 20 },
            { product_id: 2, warehouse_code: 'DEFAULT', new_quantity: Math.floor(Math.random() * 50) + 10 },
            { product_id: 3, warehouse_code: 'DEFAULT', new_quantity: Math.floor(Math.random() * 200) + 50 }
        ];

        let updatedCount = 0;
        const operations = [];

        for (const update of mockUpdates) {
            // 获取当前库存
            const currentInventory = await database.get(
                'SELECT * FROM inventory WHERE product_id = ? AND warehouse_code = ?',
                [update.product_id, update.warehouse_code]
            );

            if (currentInventory && currentInventory.quantity !== update.new_quantity) {
                // 更新库存
                operations.push({
                    sql: 'UPDATE inventory SET quantity = ?, last_sync_time = CURRENT_TIMESTAMP WHERE id = ?',
                    params: [update.new_quantity, currentInventory.id]
                });

                // 记录同步日志
                operations.push({
                    sql: `INSERT INTO inventory_logs 
                          (product_id, warehouse_code, change_type, quantity_before, quantity_after, change_quantity, reason, operator)
                          VALUES (?, ?, 'sync', ?, ?, ?, ?, 'system')`,
                    params: [
                        update.product_id,
                        update.warehouse_code,
                        currentInventory.quantity,
                        update.new_quantity,
                        update.new_quantity - currentInventory.quantity,
                        `ERP系统自动同步 - ${config.name}`
                    ]
                });

                updatedCount++;
            }
        }

        if (operations.length > 0) {
            await database.transaction(operations);
        }

        return {
            source: 'ERP系统',
            updated_count: updatedCount,
            total_checked: mockUpdates.length
        };
    }

    // 从外部API同步
    async syncFromAPI(config) {
        console.log('🌐 从外部API同步库存数据...');
        
        // 这里应该是实际的API调用
        // 模拟API响应
        const mockApiResponse = {
            success: true,
            data: [
                { sku: 'SKU001', quantity: Math.floor(Math.random() * 80) + 30 },
                { sku: 'SKU002', quantity: Math.floor(Math.random() * 40) + 15 },
                { sku: 'SKU004', quantity: Math.floor(Math.random() * 60) + 25 }
            ]
        };

        let updatedCount = 0;
        const operations = [];

        for (const item of mockApiResponse.data) {
            // 根据SKU查找商品
            const product = await database.get('SELECT * FROM products WHERE sku = ?', [item.sku]);
            if (!product) continue;

            // 获取当前库存
            const currentInventory = await database.get(
                'SELECT * FROM inventory WHERE product_id = ? AND warehouse_code = ?',
                [product.id, 'DEFAULT']
            );

            if (currentInventory && currentInventory.quantity !== item.quantity) {
                // 更新库存
                operations.push({
                    sql: 'UPDATE inventory SET quantity = ?, last_sync_time = CURRENT_TIMESTAMP WHERE id = ?',
                    params: [item.quantity, currentInventory.id]
                });

                // 记录同步日志
                operations.push({
                    sql: `INSERT INTO inventory_logs 
                          (product_id, warehouse_code, change_type, quantity_before, quantity_after, change_quantity, reason, operator)
                          VALUES (?, ?, 'sync', ?, ?, ?, ?, 'system')`,
                    params: [
                        product.id,
                        'DEFAULT',
                        currentInventory.quantity,
                        item.quantity,
                        item.quantity - currentInventory.quantity,
                        `外部API自动同步 - ${config.name}`
                    ]
                });

                updatedCount++;
            }
        }

        if (operations.length > 0) {
            await database.transaction(operations);
        }

        return {
            source: '外部API',
            updated_count: updatedCount,
            total_checked: mockApiResponse.data.length
        };
    }

    // 从文件导入同步
    async syncFromFile(config) {
        console.log('📁 从文件导入同步库存数据...');
        
        // 这里应该是实际的文件读取和解析逻辑
        // 模拟文件数据
        return {
            source: '文件导入',
            updated_count: 0,
            total_checked: 0,
            message: '文件导入功能待实现'
        };
    }

    // 模拟同步（用于测试）
    async mockSync(config) {
        console.log('🎭 执行模拟同步...');
        
        // 随机选择一些商品进行库存微调
        const products = await database.query('SELECT id FROM products LIMIT 3');
        let updatedCount = 0;
        const operations = [];

        for (const product of products) {
            const currentInventory = await database.get(
                'SELECT * FROM inventory WHERE product_id = ? AND warehouse_code = ?',
                [product.id, 'DEFAULT']
            );

            if (currentInventory) {
                // 随机调整库存 (-5 到 +5)
                const adjustment = Math.floor(Math.random() * 11) - 5;
                if (adjustment !== 0) {
                    const newQuantity = Math.max(0, currentInventory.quantity + adjustment);
                    
                    operations.push({
                        sql: 'UPDATE inventory SET quantity = ?, last_sync_time = CURRENT_TIMESTAMP WHERE id = ?',
                        params: [newQuantity, currentInventory.id]
                    });

                    operations.push({
                        sql: `INSERT INTO inventory_logs 
                              (product_id, warehouse_code, change_type, quantity_before, quantity_after, change_quantity, reason, operator)
                              VALUES (?, ?, 'sync', ?, ?, ?, ?, 'system')`,
                        params: [
                            product.id,
                            'DEFAULT',
                            currentInventory.quantity,
                            newQuantity,
                            adjustment,
                            `模拟自动同步 - ${config.name}`
                        ]
                    });

                    updatedCount++;
                }
            }
        }

        if (operations.length > 0) {
            await database.transaction(operations);
        }

        return {
            source: '模拟同步',
            updated_count: updatedCount,
            total_checked: products.length
        };
    }

    // 手动触发同步
    async manualSync(configId) {
        try {
            const config = await database.get('SELECT * FROM sync_config WHERE id = ?', [configId]);
            if (!config) {
                throw new Error('同步配置不存在');
            }

            console.log(`🔄 手动触发同步: ${config.name}`);
            await this.executeSync(config);
            
            return {
                success: true,
                message: '手动同步完成',
                config_name: config.name
            };

        } catch (error) {
            console.error('手动同步失败:', error);
            throw error;
        }
    }

    // 获取同步状态
    async getSyncStatus() {
        try {
            const configs = await database.query('SELECT * FROM sync_config ORDER BY updated_at DESC');
            
            const status = {
                service_running: this.isRunning,
                active_jobs: this.syncJobs.size,
                configs: configs.map(config => ({
                    id: config.id,
                    name: config.name,
                    type: config.type,
                    status: config.status,
                    last_sync_time: config.last_sync_time,
                    sync_interval: config.sync_interval,
                    next_sync: config.type === 'auto' && config.status === 'active' 
                        ? this.getNextSyncTime(config.last_sync_time, config.sync_interval)
                        : null
                }))
            };

            return status;

        } catch (error) {
            console.error('获取同步状态失败:', error);
            throw error;
        }
    }

    // 计算下次同步时间
    getNextSyncTime(lastSyncTime, interval) {
        if (!lastSyncTime) return '待首次同步';
        
        const nextTime = moment(lastSyncTime).add(interval, 'seconds');
        return nextTime.format('YYYY-MM-DD HH:mm:ss');
    }

    // 将秒数转换为cron表达式
    getCronExpression(seconds) {
        if (seconds < 60) {
            // 小于1分钟，每分钟执行
            return '* * * * *';
        } else if (seconds < 3600) {
            // 小于1小时，按分钟间隔
            const minutes = Math.floor(seconds / 60);
            return `*/${minutes} * * * *`;
        } else if (seconds < 86400) {
            // 小于1天，按小时间隔
            const hours = Math.floor(seconds / 3600);
            return `0 */${hours} * * *`;
        } else {
            // 按天间隔
            const days = Math.floor(seconds / 86400);
            return `0 0 */${days} * *`;
        }
    }
}

module.exports = SyncService;

