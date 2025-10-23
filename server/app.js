const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

// 导入路由
const inventoryRoutes = require('./routes/inventory');
const adjustmentRoutes = require('./routes/adjustment');
const stocktakingRoutes = require('./routes/stocktaking');

// 导入服务
const SyncService = require('./services/syncService');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件配置
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// 静态文件服务
app.use(express.static(path.join(__dirname, '../client')));

// API路由
app.use('/api/inventory', inventoryRoutes);
app.use('/api/adjustment', adjustmentRoutes);
app.use('/api/stocktaking', stocktakingRoutes);

// 根路径重定向到库存管理界面
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/index.html'));
});

// 健康检查接口
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        message: '库存管理系统运行正常',
        timestamp: new Date().toISOString(),
        version: '1.0.0'
    });
});

// API文档接口
app.get('/api/docs', (req, res) => {
    res.json({
        title: '库存管理系统 API 文档',
        version: '1.0.0',
        endpoints: {
            inventory: {
                'GET /api/inventory': '获取库存列表',
                'GET /api/inventory/:id': '获取单个库存信息',
                'POST /api/inventory': '创建库存记录',
                'PUT /api/inventory/:id': '更新库存信息',
                'DELETE /api/inventory/:id': '删除库存记录'
            },
            adjustment: {
                'POST /api/adjustment/in': '入库调整',
                'POST /api/adjustment/out': '出库调整',
                'POST /api/adjustment/transfer': '库存调拨',
                'GET /api/adjustment/logs': '获取调整记录'
            },
            stocktaking: {
                'GET /api/stocktaking': '获取盘点列表',
                'POST /api/stocktaking': '创建盘点计划',
                'PUT /api/stocktaking/:id': '更新盘点信息',
                'POST /api/stocktaking/:id/start': '开始盘点',
                'POST /api/stocktaking/:id/complete': '完成盘点'
            },
            sync: {
                'POST /api/sync/manual': '手动同步',
                'GET /api/sync/status': '同步状态',
                'GET /api/sync/config': '同步配置'
            }
        }
    });
});

// 错误处理中间件
app.use((err, req, res, next) => {
    console.error('服务器错误:', err);
    res.status(500).json({
        success: false,
        message: '服务器内部错误',
        error: process.env.NODE_ENV === 'development' ? err.message : '请联系管理员'
    });
});

// 404处理
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: '接口不存在',
        path: req.path
    });
});

// 启动服务器
app.listen(PORT, () => {
    console.log('🚀 库存管理系统启动成功！');
    console.log(`📡 服务器地址: http://localhost:${PORT}`);
    console.log(`📚 API文档: http://localhost:${PORT}/api/docs`);
    console.log(`💊 健康检查: http://localhost:${PORT}/api/health`);
    
    // 启动自动同步服务
    const syncService = new SyncService();
    syncService.startAutoSync();
    console.log('🔄 自动同步服务已启动');
});

module.exports = app;

