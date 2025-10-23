const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config();

const { initDatabase } = require('./config/database');
const logger = require('./utils/logger');
const { scheduleBackups } = require('./utils/scheduler');

// 路由导入
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const productRoutes = require('./routes/products');
const salesRoutes = require('./routes/sales');
const backupRoutes = require('./routes/backup');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3001;

// 安全中间件
app.use(helmet());

// CORS配置
app.use(cors({
    origin: process.env.NODE_ENV === 'production' 
        ? ['http://localhost:3000'] 
        : ['http://localhost:3000', 'http://127.0.0.1:3000'],
    credentials: true
}));

// 请求限制
const limiter = rateLimit({
    windowMs: (process.env.RATE_LIMIT_WINDOW || 15) * 60 * 1000, // 15分钟
    max: process.env.RATE_LIMIT_MAX || 100, // 限制每个IP 100个请求
    message: {
        error: '请求过于频繁，请稍后再试'
    }
});
app.use('/api/', limiter);

// 解析JSON和URL编码数据
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 静态文件服务
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 请求日志中间件
app.use((req, res, next) => {
    logger.info(`${req.method} ${req.path}`, {
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        body: req.method === 'POST' ? req.body : undefined
    });
    next();
});

// API路由
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/backup', backupRoutes);
app.use('/api/admin', adminRoutes);

// 健康检查端点
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        version: process.env.npm_package_version || '1.0.0'
    });
});

// 404处理
app.use('/api/*', (req, res) => {
    res.status(404).json({
        error: '接口不存在',
        path: req.path
    });
});

// 全局错误处理中间件
app.use((err, req, res, next) => {
    logger.error('服务器错误:', {
        error: err.message,
        stack: err.stack,
        path: req.path,
        method: req.method,
        ip: req.ip
    });

    // 不要在生产环境中暴露错误堆栈
    const isDevelopment = process.env.NODE_ENV === 'development';
    
    res.status(err.status || 500).json({
        error: err.message || '服务器内部错误',
        ...(isDevelopment && { stack: err.stack })
    });
});

// 启动服务器
async function startServer() {
    try {
        // 初始化数据库
        await initDatabase();
        logger.info('数据库初始化完成');

        // 启动定时备份
        if (process.env.NODE_ENV === 'production') {
            scheduleBackups();
            logger.info('定时备份任务已启动');
        }

        // 启动HTTP服务器
        app.listen(PORT, () => {
            logger.info(`收银系统服务器启动成功`, {
                port: PORT,
                env: process.env.NODE_ENV,
                timestamp: new Date().toISOString()
            });
            
            console.log(`🚀 收银系统服务器运行在 http://localhost:${PORT}`);
            console.log(`📊 API文档: http://localhost:${PORT}/api/health`);
            console.log(`🔐 默认管理员账户: admin / admin123`);
            console.log(`👤 默认收银员账户: cashier01 / cashier123`);
        });

    } catch (error) {
        logger.error('服务器启动失败:', error);
        process.exit(1);
    }
}

// 优雅关闭
process.on('SIGTERM', () => {
    logger.info('收到SIGTERM信号，正在关闭服务器...');
    process.exit(0);
});

process.on('SIGINT', () => {
    logger.info('收到SIGINT信号，正在关闭服务器...');
    process.exit(0);
});

// 启动应用
startServer();

module.exports = app;
