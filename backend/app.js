const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件配置
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 静态文件服务
app.use(express.static(path.join(__dirname, '../frontend')));

// 路由配置
const reportsRouter = require('./routes/reports');
app.use('/api/reports', reportsRouter);

// 健康检查接口
app.get('/api/health', (req, res) => {
    res.json({
        status: 'success',
        message: '销售报表统计模块API服务运行正常',
        timestamp: new Date().toISOString(),
        version: '1.0.0'
    });
});

// 根路径重定向到前端页面
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// 404处理
app.use('*', (req, res) => {
    res.status(404).json({
        status: 'error',
        message: '接口不存在',
        path: req.originalUrl
    });
});

// 错误处理中间件
app.use((err, req, res, next) => {
    console.error('服务器错误:', err);
    res.status(500).json({
        status: 'error',
        message: '服务器内部错误',
        error: process.env.NODE_ENV === 'development' ? err.message : '请联系管理员'
    });
});

// 启动服务器
app.listen(PORT, () => {
    console.log(`🚀 销售报表统计模块API服务已启动`);
    console.log(`📊 服务地址: http://localhost:${PORT}`);
    console.log(`🔗 API文档: http://localhost:${PORT}/api/health`);
    console.log(`📈 前端界面: http://localhost:${PORT}`);
});

module.exports = app;
