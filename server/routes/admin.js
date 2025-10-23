const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/rbac');
const { allQuery, getQuery } = require('../config/database');
const logger = require('../utils/logger');

const router = express.Router();

// 所有管理员操作都需要认证和管理员权限
router.use(authenticateToken);
router.use(requireAdmin);

/**
 * 获取系统概览统计
 */
router.get('/dashboard', async (req, res) => {
    try {
        // 获取用户统计
        const userStats = await getQuery(`
            SELECT 
                COUNT(*) as total_users,
                COUNT(CASE WHEN is_active = 1 THEN 1 END) as active_users,
                COUNT(CASE WHEN role_id = 1 THEN 1 END) as admin_users,
                COUNT(CASE WHEN role_id = 2 THEN 1 END) as cashier_users
            FROM users
        `);

        // 获取商品统计
        const productStats = await getQuery(`
            SELECT 
                COUNT(*) as total_products,
                COUNT(CASE WHEN is_active = 1 THEN 1 END) as active_products,
                COUNT(CASE WHEN stock_quantity <= min_stock THEN 1 END) as low_stock_products,
                SUM(stock_quantity) as total_stock
            FROM products
        `);

        // 获取今日销售统计
        const today = new Date().toISOString().split('T')[0];
        const todaySales = await getQuery(`
            SELECT 
                COUNT(*) as today_orders,
                COALESCE(SUM(final_amount), 0) as today_revenue
            FROM sales_orders 
            WHERE DATE(created_at) = ?
        `, [today]);

        // 获取本月销售统计
        const thisMonth = new Date().toISOString().substring(0, 7);
        const monthSales = await getQuery(`
            SELECT 
                COUNT(*) as month_orders,
                COALESCE(SUM(final_amount), 0) as month_revenue
            FROM sales_orders 
            WHERE strftime('%Y-%m', created_at) = ?
        `, [thisMonth]);

        // 获取备份统计
        const backupStats = await getQuery(`
            SELECT 
                COUNT(*) as total_backups,
                COUNT(CASE WHEN status = 'completed' THEN 1 END) as successful_backups,
                COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_backups,
                MAX(created_at) as last_backup_time
            FROM backup_records
        `);

        res.json({
            dashboard: {
                users: {
                    total: userStats.total_users || 0,
                    active: userStats.active_users || 0,
                    admins: userStats.admin_users || 0,
                    cashiers: userStats.cashier_users || 0
                },
                products: {
                    total: productStats.total_products || 0,
                    active: productStats.active_products || 0,
                    lowStock: productStats.low_stock_products || 0,
                    totalStock: productStats.total_stock || 0
                },
                sales: {
                    today: {
                        orders: todaySales.today_orders || 0,
                        revenue: todaySales.today_revenue || 0
                    },
                    month: {
                        orders: monthSales.month_orders || 0,
                        revenue: monthSales.month_revenue || 0
                    }
                },
                backups: {
                    total: backupStats.total_backups || 0,
                    successful: backupStats.successful_backups || 0,
                    failed: backupStats.failed_backups || 0,
                    lastBackupTime: backupStats.last_backup_time
                }
            }
        });

    } catch (error) {
        logger.error('获取管理员仪表板数据失败:', error);
        res.status(500).json({
            error: '获取仪表板数据失败'
        });
    }
});

/**
 * 获取系统日志
 */
router.get('/logs', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 50;
        const offset = (page - 1) * limit;
        const action = req.query.action;
        const userId = req.query.userId;

        let sql = `
            SELECT al.*, u.username, u.full_name
            FROM audit_logs al
            LEFT JOIN users u ON al.user_id = u.id
            WHERE 1=1
        `;
        
        const params = [];
        
        if (action) {
            sql += ` AND al.action LIKE ?`;
            params.push(`%${action}%`);
        }
        
        if (userId) {
            sql += ` AND al.user_id = ?`;
            params.push(userId);
        }
        
        sql += ` ORDER BY al.created_at DESC LIMIT ? OFFSET ?`;
        params.push(limit, offset);

        const logs = await allQuery(sql, params);

        res.json({
            logs,
            pagination: {
                page,
                limit,
                total: logs.length
            }
        });

    } catch (error) {
        logger.error('获取系统日志失败:', error);
        res.status(500).json({
            error: '获取系统日志失败'
        });
    }
});

/**
 * 获取低库存商品警告
 */
router.get('/alerts/low-stock', async (req, res) => {
    try {
        const lowStockProducts = await allQuery(`
            SELECT p.*, c.name as category_name
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.is_active = 1 AND p.stock_quantity <= p.min_stock
            ORDER BY (p.stock_quantity - p.min_stock) ASC
        `);

        res.json({
            alerts: lowStockProducts.map(product => ({
                id: product.id,
                code: product.code,
                name: product.name,
                categoryName: product.category_name,
                currentStock: product.stock_quantity,
                minStock: product.min_stock,
                shortage: product.min_stock - product.stock_quantity
            }))
        });

    } catch (error) {
        logger.error('获取低库存警告失败:', error);
        res.status(500).json({
            error: '获取低库存警告失败'
        });
    }
});

/**
 * 获取系统配置
 */
router.get('/config', async (req, res) => {
    try {
        const configs = await allQuery(`
            SELECT sc.*, u.username as updated_by_username
            FROM system_configs sc
            LEFT JOIN users u ON sc.updated_by = u.id
            ORDER BY sc.config_key
        `);

        const configMap = {};
        configs.forEach(config => {
            configMap[config.config_key] = {
                value: config.config_value,
                description: config.description,
                updatedBy: config.updated_by_username,
                updatedAt: config.updated_at
            };
        });

        res.json({
            config: configMap
        });

    } catch (error) {
        logger.error('获取系统配置失败:', error);
        res.status(500).json({
            error: '获取系统配置失败'
        });
    }
});

module.exports = router;
