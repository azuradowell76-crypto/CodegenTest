const { verifyToken } = require('../utils/jwt');
const { getQuery } = require('../config/database');
const logger = require('../utils/logger');

/**
 * 认证中间件
 */
async function authenticateToken(req, res, next) {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

        if (!token) {
            return res.status(401).json({
                error: '访问令牌缺失',
                code: 'TOKEN_MISSING'
            });
        }

        // 验证令牌
        const decoded = verifyToken(token);
        
        // 查询用户信息
        const user = await getQuery(`
            SELECT u.*, r.name as role_name, r.display_name as role_display_name
            FROM users u
            JOIN roles r ON u.role_id = r.id
            WHERE u.id = ? AND u.is_active = 1
        `, [decoded.userId]);

        if (!user) {
            return res.status(401).json({
                error: '用户不存在或已被禁用',
                code: 'USER_NOT_FOUND'
            });
        }

        // 将用户信息添加到请求对象
        req.user = {
            id: user.id,
            username: user.username,
            fullName: user.full_name,
            email: user.email,
            roleId: user.role_id,
            roleName: user.role_name,
            roleDisplayName: user.role_display_name
        };

        next();
    } catch (error) {
        logger.error('认证失败:', {
            error: error.message,
            ip: req.ip,
            userAgent: req.get('User-Agent')
        });

        return res.status(401).json({
            error: error.message || '认证失败',
            code: 'AUTH_FAILED'
        });
    }
}

/**
 * 可选认证中间件（不强制要求登录）
 */
async function optionalAuth(req, res, next) {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];

        if (token) {
            const decoded = verifyToken(token);
            const user = await getQuery(`
                SELECT u.*, r.name as role_name, r.display_name as role_display_name
                FROM users u
                JOIN roles r ON u.role_id = r.id
                WHERE u.id = ? AND u.is_active = 1
            `, [decoded.userId]);

            if (user) {
                req.user = {
                    id: user.id,
                    username: user.username,
                    fullName: user.full_name,
                    email: user.email,
                    roleId: user.role_id,
                    roleName: user.role_name,
                    roleDisplayName: user.role_display_name
                };
            }
        }

        next();
    } catch (error) {
        // 可选认证失败时不阻止请求继续
        logger.warn('可选认证失败:', error.message);
        next();
    }
}

module.exports = {
    authenticateToken,
    optionalAuth
};
