const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const { requirePermission, getUserPermissions } = require('../middleware/rbac');
const { allQuery, getQuery, runQuery } = require('../config/database');
const logger = require('../utils/logger');

const router = express.Router();

// 所有用户相关操作都需要认证
router.use(authenticateToken);

/**
 * 获取用户列表（仅管理员）
 */
router.get('/', requirePermission('user', 'read'), async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;
        const search = req.query.search || '';

        let sql = `
            SELECT u.id, u.username, u.full_name, u.email, u.phone, 
                   u.is_active, u.created_at, u.last_login,
                   r.name as role_name, r.display_name as role_display_name
            FROM users u
            JOIN roles r ON u.role_id = r.id
        `;
        
        const params = [];
        
        if (search) {
            sql += ` WHERE u.username LIKE ? OR u.full_name LIKE ? OR u.email LIKE ?`;
            params.push(`%${search}%`, `%${search}%`, `%${search}%`);
        }
        
        sql += ` ORDER BY u.created_at DESC LIMIT ? OFFSET ?`;
        params.push(limit, offset);

        const users = await allQuery(sql, params);

        res.json({
            users: users.map(user => ({
                id: user.id,
                username: user.username,
                fullName: user.full_name,
                email: user.email,
                phone: user.phone,
                isActive: user.is_active,
                createdAt: user.created_at,
                lastLogin: user.last_login,
                role: {
                    name: user.role_name,
                    displayName: user.role_display_name
                }
            })),
            pagination: {
                page,
                limit,
                total: users.length
            }
        });

    } catch (error) {
        logger.error('获取用户列表失败:', error);
        res.status(500).json({
            error: '获取用户列表失败'
        });
    }
});

/**
 * 获取用户详情
 */
router.get('/:id', requirePermission('user', 'read'), async (req, res) => {
    try {
        const userId = parseInt(req.params.id);
        
        const user = await getQuery(`
            SELECT u.id, u.username, u.full_name, u.email, u.phone, 
                   u.is_active, u.created_at, u.last_login,
                   r.id as role_id, r.name as role_name, r.display_name as role_display_name
            FROM users u
            JOIN roles r ON u.role_id = r.id
            WHERE u.id = ?
        `, [userId]);

        if (!user) {
            return res.status(404).json({
                error: '用户不存在'
            });
        }

        // 获取用户权限
        const permissions = await getUserPermissions(userId);

        res.json({
            user: {
                id: user.id,
                username: user.username,
                fullName: user.full_name,
                email: user.email,
                phone: user.phone,
                isActive: user.is_active,
                createdAt: user.created_at,
                lastLogin: user.last_login,
                role: {
                    id: user.role_id,
                    name: user.role_name,
                    displayName: user.role_display_name
                },
                permissions
            }
        });

    } catch (error) {
        logger.error('获取用户详情失败:', error);
        res.status(500).json({
            error: '获取用户详情失败'
        });
    }
});

/**
 * 更新用户信息
 */
router.put('/:id', requirePermission('user', 'update'), [
    body('fullName').optional().trim().notEmpty().withMessage('姓名不能为空'),
    body('email').optional().isEmail().withMessage('邮箱格式不正确'),
    body('phone').optional().trim(),
    body('roleId').optional().isInt({ min: 1 }).withMessage('角色ID必须是正整数'),
    body('isActive').optional().isBoolean().withMessage('状态必须是布尔值')
], async (req, res) => {
    try {
        const userId = parseInt(req.params.id);
        
        // 验证输入
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                error: '输入验证失败',
                details: errors.array()
            });
        }

        // 检查用户是否存在
        const existingUser = await getQuery('SELECT id FROM users WHERE id = ?', [userId]);
        if (!existingUser) {
            return res.status(404).json({
                error: '用户不存在'
            });
        }

        const { fullName, email, phone, roleId, isActive } = req.body;
        const updateFields = [];
        const updateValues = [];

        if (fullName !== undefined) {
            updateFields.push('full_name = ?');
            updateValues.push(fullName);
        }
        
        if (email !== undefined) {
            updateFields.push('email = ?');
            updateValues.push(email);
        }
        
        if (phone !== undefined) {
            updateFields.push('phone = ?');
            updateValues.push(phone);
        }
        
        if (roleId !== undefined) {
            // 验证角色是否存在
            const role = await getQuery('SELECT id FROM roles WHERE id = ?', [roleId]);
            if (!role) {
                return res.status(400).json({
                    error: '指定的角色不存在'
                });
            }
            updateFields.push('role_id = ?');
            updateValues.push(roleId);
        }
        
        if (isActive !== undefined) {
            updateFields.push('is_active = ?');
            updateValues.push(isActive ? 1 : 0);
        }

        if (updateFields.length === 0) {
            return res.status(400).json({
                error: '没有提供要更新的字段'
            });
        }

        updateFields.push('updated_at = CURRENT_TIMESTAMP');
        updateValues.push(userId);

        const sql = `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`;
        await runQuery(sql, updateValues);

        // 记录操作日志
        logger.audit('USER_UPDATE', {
            targetUserId: userId,
            updatedBy: req.user.id,
            username: req.user.username,
            changes: req.body,
            ip: req.ip
        });

        res.json({
            message: '用户信息更新成功'
        });

    } catch (error) {
        logger.error('更新用户信息失败:', error);
        res.status(500).json({
            error: '更新用户信息失败'
        });
    }
});

/**
 * 删除用户（软删除）
 */
router.delete('/:id', requirePermission('user', 'delete'), async (req, res) => {
    try {
        const userId = parseInt(req.params.id);
        
        // 不能删除自己
        if (userId === req.user.id) {
            return res.status(400).json({
                error: '不能删除自己的账户'
            });
        }

        // 检查用户是否存在
        const user = await getQuery('SELECT username FROM users WHERE id = ?', [userId]);
        if (!user) {
            return res.status(404).json({
                error: '用户不存在'
            });
        }

        // 软删除（设置为非活跃状态）
        await runQuery('UPDATE users SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [userId]);

        // 记录操作日志
        logger.audit('USER_DELETE', {
            targetUserId: userId,
            targetUsername: user.username,
            deletedBy: req.user.id,
            username: req.user.username,
            ip: req.ip
        });

        res.json({
            message: '用户已被禁用'
        });

    } catch (error) {
        logger.error('删除用户失败:', error);
        res.status(500).json({
            error: '删除用户失败'
        });
    }
});

/**
 * 获取角色列表
 */
router.get('/roles/list', requirePermission('role', 'read'), async (req, res) => {
    try {
        const roles = await allQuery(`
            SELECT r.*, COUNT(u.id) as user_count
            FROM roles r
            LEFT JOIN users u ON r.id = u.role_id AND u.is_active = 1
            GROUP BY r.id
            ORDER BY r.id
        `);

        res.json({
            roles: roles.map(role => ({
                id: role.id,
                name: role.name,
                displayName: role.display_name,
                description: role.description,
                userCount: role.user_count,
                createdAt: role.created_at
            }))
        });

    } catch (error) {
        logger.error('获取角色列表失败:', error);
        res.status(500).json({
            error: '获取角色列表失败'
        });
    }
});

module.exports = router;
