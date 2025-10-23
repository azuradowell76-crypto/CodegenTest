const jwt = require('jsonwebtoken');
const database = require('../models/database');

// JWT 密钥（生产环境应该使用环境变量）
const JWT_SECRET = process.env.JWT_SECRET || 'cashier_system_secret_key_2024';

// 身份验证中间件
const authMiddleware = async (req, res, next) => {
    try {
        // 从请求头获取 token
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ 
                error: '未提供认证令牌',
                code: 'NO_TOKEN'
            });
        }

        const token = authHeader.substring(7); // 移除 'Bearer ' 前缀

        // 验证 token
        const decoded = jwt.verify(token, JWT_SECRET);
        
        // 从数据库获取用户信息
        const user = await database.get(
            'SELECT id, username, role, name FROM users WHERE id = ? AND username = ?',
            [decoded.userId, decoded.username]
        );

        if (!user) {
            return res.status(401).json({ 
                error: '用户不存在或已被删除',
                code: 'USER_NOT_FOUND'
            });
        }

        // 将用户信息添加到请求对象
        req.user = user;
        next();

    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ 
                error: '无效的认证令牌',
                code: 'INVALID_TOKEN'
            });
        } else if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ 
                error: '认证令牌已过期',
                code: 'TOKEN_EXPIRED'
            });
        } else {
            console.error('认证中间件错误:', error);
            return res.status(500).json({ 
                error: '认证服务异常',
                code: 'AUTH_ERROR'
            });
        }
    }
};

// 角色权限检查中间件
const requireRole = (roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ 
                error: '未认证用户',
                code: 'NOT_AUTHENTICATED'
            });
        }

        const userRole = req.user.role;
        const allowedRoles = Array.isArray(roles) ? roles : [roles];

        if (!allowedRoles.includes(userRole)) {
            return res.status(403).json({ 
                error: '权限不足',
                code: 'INSUFFICIENT_PERMISSIONS',
                required: allowedRoles,
                current: userRole
            });
        }

        next();
    };
};

// 生成 JWT token
const generateToken = (user) => {
    const payload = {
        userId: user.id,
        username: user.username,
        role: user.role
    };

    return jwt.sign(payload, JWT_SECRET, { 
        expiresIn: '24h' // 24小时过期
    });
};

module.exports = {
    authMiddleware,
    requireRole,
    generateToken,
    JWT_SECRET
};
