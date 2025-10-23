const { allQuery } = require('../config/database');
const logger = require('../utils/logger');

/**
 * 基于角色的访问控制中间件
 */
function requirePermission(resource, action) {
    return async (req, res, next) => {
        try {
            if (!req.user) {
                return res.status(401).json({
                    error: '用户未认证',
                    code: 'NOT_AUTHENTICATED'
                });
            }

            // 管理员拥有所有权限
            if (req.user.roleName === 'admin') {
                return next();
            }

            // 查询用户权限
            const permissions = await allQuery(`
                SELECT p.name, p.resource, p.action
                FROM permissions p
                JOIN role_permissions rp ON p.id = rp.permission_id
                WHERE rp.role_id = ?
            `, [req.user.roleId]);

            // 检查是否有所需权限
            const hasPermission = permissions.some(perm => 
                perm.resource === resource && perm.action === action
            );

            if (!hasPermission) {
                logger.warn('权限不足:', {
                    userId: req.user.id,
                    username: req.user.username,
                    role: req.user.roleName,
                    requiredResource: resource,
                    requiredAction: action,
                    ip: req.ip
                });

                return res.status(403).json({
                    error: '权限不足',
                    code: 'INSUFFICIENT_PERMISSIONS',
                    required: `${resource}.${action}`
                });
            }

            next();
        } catch (error) {
            logger.error('权限检查失败:', error);
            return res.status(500).json({
                error: '权限检查失败',
                code: 'PERMISSION_CHECK_FAILED'
            });
        }
    };
}

/**
 * 要求特定角色
 */
function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                error: '用户未认证',
                code: 'NOT_AUTHENTICATED'
            });
        }

        if (!roles.includes(req.user.roleName)) {
            logger.warn('角色权限不足:', {
                userId: req.user.id,
                username: req.user.username,
                userRole: req.user.roleName,
                requiredRoles: roles,
                ip: req.ip
            });

            return res.status(403).json({
                error: '角色权限不足',
                code: 'INSUFFICIENT_ROLE',
                required: roles
            });
        }

        next();
    };
}

/**
 * 只允许管理员访问
 */
function requireAdmin(req, res, next) {
    return requireRole('admin')(req, res, next);
}

/**
 * 只允许用户访问自己的资源或管理员访问
 */
function requireOwnershipOrAdmin(userIdField = 'userId') {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                error: '用户未认证',
                code: 'NOT_AUTHENTICATED'
            });
        }

        // 管理员可以访问所有资源
        if (req.user.roleName === 'admin') {
            return next();
        }

        // 检查资源所有权
        const resourceUserId = req.params[userIdField] || req.body[userIdField];
        
        if (!resourceUserId || parseInt(resourceUserId) !== req.user.id) {
            logger.warn('资源访问权限不足:', {
                userId: req.user.id,
                username: req.user.username,
                resourceUserId,
                ip: req.ip
            });

            return res.status(403).json({
                error: '只能访问自己的资源',
                code: 'RESOURCE_ACCESS_DENIED'
            });
        }

        next();
    };
}

/**
 * 获取用户权限列表
 */
async function getUserPermissions(userId) {
    try {
        const permissions = await allQuery(`
            SELECT DISTINCT p.name, p.display_name, p.resource, p.action
            FROM permissions p
            JOIN role_permissions rp ON p.id = rp.permission_id
            JOIN users u ON u.role_id = rp.role_id
            WHERE u.id = ? AND u.is_active = 1
        `, [userId]);

        return permissions;
    } catch (error) {
        logger.error('获取用户权限失败:', error);
        return [];
    }
}

/**
 * 检查用户是否有特定权限
 */
async function hasPermission(userId, resource, action) {
    try {
        const permissions = await getUserPermissions(userId);
        return permissions.some(perm => 
            perm.resource === resource && perm.action === action
        );
    } catch (error) {
        logger.error('权限检查失败:', error);
        return false;
    }
}

module.exports = {
    requirePermission,
    requireRole,
    requireAdmin,
    requireOwnershipOrAdmin,
    getUserPermissions,
    hasPermission
};
