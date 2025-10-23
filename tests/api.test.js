// API测试文件

const request = require('supertest');
const app = require('../server/app');

describe('库存管理系统 API 测试', () => {
    
    // 健康检查测试
    describe('GET /api/health', () => {
        it('应该返回系统健康状态', async () => {
            const response = await request(app)
                .get('/api/health')
                .expect(200);
            
            expect(response.body.status).toBe('ok');
            expect(response.body.message).toBe('库存管理系统运行正常');
        });
    });

    // API文档测试
    describe('GET /api/docs', () => {
        it('应该返回API文档', async () => {
            const response = await request(app)
                .get('/api/docs')
                .expect(200);
            
            expect(response.body.title).toBe('库存管理系统 API 文档');
            expect(response.body.endpoints).toBeDefined();
        });
    });

    // 库存管理API测试
    describe('库存管理 API', () => {
        it('GET /api/inventory - 应该返回库存列表', async () => {
            const response = await request(app)
                .get('/api/inventory')
                .expect(200);
            
            expect(response.body.success).toBe(true);
            expect(response.body.data).toBeDefined();
            expect(response.body.data.list).toBeInstanceOf(Array);
        });

        it('GET /api/inventory/stats - 应该返回库存统计', async () => {
            const response = await request(app)
                .get('/api/inventory/stats')
                .expect(200);
            
            expect(response.body.success).toBe(true);
            expect(response.body.data.overview).toBeDefined();
        });

        it('GET /api/inventory/alerts - 应该返回库存预警', async () => {
            const response = await request(app)
                .get('/api/inventory/alerts')
                .expect(200);
            
            expect(response.body.success).toBe(true);
            expect(response.body.data).toBeInstanceOf(Array);
        });
    });

    // 库存调整API测试
    describe('库存调整 API', () => {
        it('POST /api/adjustment/in - 应该能够入库调整', async () => {
            const adjustmentData = {
                product_id: 1,
                warehouse_code: 'DEFAULT',
                quantity: 10,
                reason: '测试入库',
                operator: 'test_user'
            };

            const response = await request(app)
                .post('/api/adjustment/in')
                .send(adjustmentData)
                .expect(200);
            
            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('入库调整成功');
        });

        it('GET /api/adjustment/logs - 应该返回调整记录', async () => {
            const response = await request(app)
                .get('/api/adjustment/logs')
                .expect(200);
            
            expect(response.body.success).toBe(true);
            expect(response.body.data.list).toBeInstanceOf(Array);
        });
    });

    // 库存盘点API测试
    describe('库存盘点 API', () => {
        it('GET /api/stocktaking - 应该返回盘点列表', async () => {
            const response = await request(app)
                .get('/api/stocktaking')
                .expect(200);
            
            expect(response.body.success).toBe(true);
            expect(response.body.data.list).toBeInstanceOf(Array);
        });

        it('POST /api/stocktaking - 应该能够创建盘点计划', async () => {
            const stocktakingData = {
                title: '测试盘点',
                warehouse_code: 'DEFAULT',
                type: 'full',
                planned_date: '2024-12-01',
                operator: 'test_user',
                notes: '测试创建盘点计划'
            };

            const response = await request(app)
                .post('/api/stocktaking')
                .send(stocktakingData)
                .expect(200);
            
            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('盘点计划创建成功');
        });
    });

    // 错误处理测试
    describe('错误处理', () => {
        it('应该处理不存在的路由', async () => {
            const response = await request(app)
                .get('/api/nonexistent')
                .expect(404);
            
            expect(response.body.success).toBe(false);
            expect(response.body.message).toBe('接口不存在');
        });

        it('应该处理无效的库存调整请求', async () => {
            const invalidData = {
                // 缺少必需字段
                quantity: -1 // 无效数量
            };

            const response = await request(app)
                .post('/api/adjustment/in')
                .send(invalidData)
                .expect(400);
            
            expect(response.body.success).toBe(false);
        });
    });
});

// 数据库测试
describe('数据库操作测试', () => {
    const database = require('../server/models/database');

    it('应该能够连接数据库', async () => {
        const result = await database.query('SELECT 1 as test');
        expect(result).toBeDefined();
        expect(result[0].test).toBe(1);
    });

    it('应该能够查询商品数据', async () => {
        const products = await database.query('SELECT * FROM products LIMIT 5');
        expect(products).toBeInstanceOf(Array);
    });

    it('应该能够查询库存数据', async () => {
        const inventory = await database.query('SELECT * FROM inventory LIMIT 5');
        expect(inventory).toBeInstanceOf(Array);
    });
});

// 业务逻辑测试
describe('业务逻辑测试', () => {
    const SyncService = require('../server/services/syncService');

    it('同步服务应该能够正确初始化', () => {
        const syncService = new SyncService();
        expect(syncService).toBeDefined();
        expect(syncService.syncJobs).toBeDefined();
        expect(syncService.isRunning).toBe(false);
    });

    it('应该能够计算正确的cron表达式', () => {
        const syncService = new SyncService();
        
        // 测试不同间隔的cron表达式
        expect(syncService.getCronExpression(30)).toBe('* * * * *'); // 小于1分钟
        expect(syncService.getCronExpression(300)).toBe('*/5 * * * *'); // 5分钟
        expect(syncService.getCronExpression(3600)).toBe('0 */1 * * *'); // 1小时
        expect(syncService.getCronExpression(86400)).toBe('0 0 */1 * *'); // 1天
    });
});

