const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const { generateToken } = require('../utils/jwt');
const { getQuery, runQuery } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * 用户登录
 */
router.post('/login', [
    body('username').trim().notEmpty().withMessage('用户名不能为空'),
    body('password').notEmpty().withMessage('密码不能为空')
], async (req, res) => {
    try {
        // 验证输入
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                error: '输入验证失败',
                details: errors.array()
            });
        }

        const { username, password } = req.body;

        // 查询用户
        const user = await getQuery(`
            SELECT u.*, r.name as role_name, r.display_name as role_display_name
            FROM users u
            JOIN roles r ON u.role_id = r.id
            WHERE u.username = ? AND u.is_active = 1
        `, [username]);

        if (!user) {
            logger.warn('登录失败 - 用户不存在:', {
                username,
                ip: req.ip,
                userAgent: req.get('User-Agent')
            });
            
            return res.status(401).json({
                error: '用户名或密码错误'
            });
        }

        // 验证密码
        const isValidPassword = await bcrypt.compare(password, user.password_hash);
        if (!isValidPassword) {
            logger.warn('登录失败 - 密码错误:', {
                username,
                userId: user.id,
                ip: req.ip,
                userAgent: req.get('User-Agent')
            });
            
            return res.status(401).json({
                error: '用户名或密码错误'
            });
        }

        // 更新最后登录时间
        await runQuery('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?', [user.id]);

        // 生成JWT令牌
        const token = generateToken({
            userId: user.id,
            username: user.username,
            roleId: user.role_id,
            roleName: user.role_name
        });

        // 记录登录日志
        logger.audit('USER_LOGIN', {
            userId: user.id,
            username: user.username,
            role: user.role_name,
            ip: req.ip,
            userAgent: req.get('User-Agent')
        });

        res.json({
            message: '登录成功',
            token,
            user: {
                id: user.id,
                username: user.username,
                fullName: user.full_name,
                email: user.email,
                role: {
                    id: user.role_id,
                    name: user.role_name,
                    displayName: user.role_display_name
                },
                lastLogin: new Date().toISOString()
            }
        });

    } catch (error) {
        logger.error('登录处理失败:', error);
        res.status(500).json({
            error: '登录处理失败'
        });
    }
});

/**
 * 用户注册（仅管理员可用）
 */
router.post('/register', authenticateToken, [
    body('username').trim().isLength({ min: 3, max: 50 }).withMessage('用户名长度必须在3-50字符之间'),
    body('password').isLength({ min: 6 }).withMessage('密码长度至少6个字符'),
    body('fullName').trim().notEmpty().withMessage('姓名不能为空'),
    body('email').optional().isEmail().withMessage('邮箱格式不正确'),
    body('roleId').isInt({ min: 1 }).withMessage('角色ID必须是正整数')
], async (req, res) => {
    try {
        // 只有管理员可以注册新用户
        if (req.user.roleName !== 'admin') {
            return res.status(403).json({
                error: '只有管理员可以注册新用户'
            });
        }

        // 验证输入
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                error: '输入验证失败',
                details: errors.array()
            });
        }

        const { username, password, fullName, email, phone, roleId } = req.body;

        // 检查用户名是否已存在
        const existingUser = await getQuery('SELECT id FROM users WHERE username = ?', [username]);
        if (existingUser) {
            return res.status(400).json({
                error: '用户名已存在'
            });
        }

        // 检查角色是否存在
        const role = await getQuery('SELECT id, name FROM roles WHERE id = ?', [roleId]);
        if (!role) {
            return res.status(400).json({
                error: '指定的角色不存在'
            });
        }

        // 加密密码
        const saltRounds = parseInt(process.env.BCRYPT_ROUNDS) || 12;
        const passwordHash = await bcrypt.hash(password, saltRounds);

        // 创建用户
        const result = await runQuery(`
            INSERT INTO users (username, password_hash, full_name, email, phone, role_id)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [username, passwordHash, fullName, email, phone, roleId]);

        // 记录操作日志
        logger.audit('USER_REGISTER', {
            newUserId: result.lastID,
            newUsername: username,
            newUserRole: role.name,
            createdBy: req.user.id,
            createdByUsername: req.user.username,
            ip: req.ip
        });

        res.status(201).json({
            message: '用户注册成功',
            user: {
                id: result.lastID,
                username,
                fullName,
                email,
                phone,
                roleId,
                roleName: role.name
            }
        });

    } catch (error) {
        logger.error('用户注册失败:', error);
        res.status(500).json({
            error: '用户注册失败'
        });
    }
});

/**
 * 获取当前用户信息
 */
router.get('/me', authenticateToken, async (req, res) => {
    try {
        const user = await getQuery(`
            SELECT u.id, u.username, u.full_name, u.email, u.phone, u.last_login,
                   r.id as role_id, r.name as role_name, r.display_name as role_display_name
            FROM users u
            JOIN roles r ON u.role_id = r.id
            WHERE u.id = ?
        `, [req.user.id]);

        if (!user) {
            return res.status(404).json({
                error: '用户不存在'
            });
        }

        res.json({
            user: {
                id: user.id,
                username: user.username,
                fullName: user.full_name,
                email: user.email,
                phone: user.phone,
                lastLogin: user.last_login,
                role: {
                    id: user.role_id,
                    name: user.role_name,
                    displayName: user.role_display_name
                }
            }
        });

    } catch (error) {
        logger.error('获取用户信息失败:', error);
        res.status(500).json({
            error: '获取用户信息失败'
        });
    }
});

/**
 * 修改密码
 */
router.put('/change-password', authenticateToken, [
    body('currentPassword').notEmpty().withMessage('当前密码不能为空'),
    body('newPassword').isLength({ min: 6 }).withMessage('新密码长度至少6个字符')
], async (req, res) => {
    try {
        // 验证输入
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                error: '输入验证失败',
                details: errors.array()
            });
        }

        const { currentPassword, newPassword } = req.body;

        // 获取当前用户密码
        const user = await getQuery('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
        if (!user) {
            return res.status(404).json({
                error: '用户不存在'
            });
        }

        // 验证当前密码
        const isValidPassword = await bcrypt.compare(currentPassword, user.password_hash);
        if (!isValidPassword) {
            return res.status(400).json({
                error: '当前密码错误'
            });
        }

        // 加密新密码
        const saltRounds = parseInt(process.env.BCRYPT_ROUNDS) || 12;
        const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);

        // 更新密码
        await runQuery('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', 
            [newPasswordHash, req.user.id]);

        // 记录操作日志
        logger.audit('PASSWORD_CHANGE', {
            userId: req.user.id,
            username: req.user.username,
            ip: req.ip
        });

        res.json({
            message: '密码修改成功'
        });

    } catch (error) {
        logger.error('修改密码失败:', error);
        res.status(500).json({
            error: '修改密码失败'
        });
    }
});

/**
 * 用户登出
 */
router.post('/logout', authenticateToken, (req, res) => {
    try {
        // 记录登出日志
        logger.audit('USER_LOGOUT', {
            userId: req.user.id,
            username: req.user.username,
            ip: req.ip
        });

        res.json({
            message: '登出成功'
        });

    } catch (error) {
        logger.error('登出处理失败:', error);
        res.status(500).json({
            error: '登出处理失败'
        });
    }
});

module.exports = router;
