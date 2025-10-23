const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');
const { allQuery, getQuery, runQuery, executeTransaction } = require('../config/database');
const logger = require('../utils/logger');

const router = express.Router();

// 所有销售相关操作都需要认证
router.use(authenticateToken);

/**
 * 获取销售订单列表
 */
router.get('/', requirePermission('sale', 'read'), async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;
        const startDate = req.query.startDate;
        const endDate = req.query.endDate;

        let sql = `
            SELECT so.*, u.username as cashier_username, u.full_name as cashier_name
            FROM sales_orders so
            JOIN users u ON so.cashier_id = u.id
            WHERE 1=1
        `;
        
        const params = [];
        
        if (startDate) {
            sql += ` AND DATE(so.created_at) >= ?`;
            params.push(startDate);
        }
        
        if (endDate) {
            sql += ` AND DATE(so.created_at) <= ?`;
            params.push(endDate);
        }
        
        // 普通收银员只能查看自己的销售记录
        if (req.user.roleName !== 'admin') {
            sql += ` AND so.cashier_id = ?`;
            params.push(req.user.id);
        }
        
        sql += ` ORDER BY so.created_at DESC LIMIT ? OFFSET ?`;
        params.push(limit, offset);

        const orders = await allQuery(sql, params);

        res.json({
            orders,
            pagination: {
                page,
                limit,
                total: orders.length
            }
        });

    } catch (error) {
        logger.error('获取销售订单列表失败:', error);
        res.status(500).json({
            error: '获取销售订单列表失败'
        });
    }
});

/**
 * 创建销售订单
 */
router.post('/', requirePermission('sale', 'create'), [
    body('items').isArray({ min: 1 }).withMessage('订单项目不能为空'),
    body('items.*.productId').isInt({ min: 1 }).withMessage('商品ID必须是正整数'),
    body('items.*.quantity').isInt({ min: 1 }).withMessage('数量必须是正整数'),
    body('paymentMethod').isIn(['cash', 'card', 'mobile']).withMessage('支付方式无效')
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

        const { items, customerName, customerPhone, paymentMethod, discountAmount = 0, notes } = req.body;

        // 在事务中处理订单创建
        const result = await executeTransaction(async () => {
            // 生成订单号
            const orderNumber = `SO${Date.now()}${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;
            
            let totalAmount = 0;
            const orderItems = [];

            // 验证商品并计算总金额
            for (const item of items) {
                const product = await getQuery('SELECT * FROM products WHERE id = ? AND is_active = 1', [item.productId]);
                if (!product) {
                    throw new Error(`商品ID ${item.productId} 不存在或已下架`);
                }

                if (product.stock_quantity < item.quantity) {
                    throw new Error(`商品 ${product.name} 库存不足，当前库存：${product.stock_quantity}`);
                }

                const itemTotal = product.price * item.quantity;
                totalAmount += itemTotal;

                orderItems.push({
                    productId: product.id,
                    productCode: product.code,
                    productName: product.name,
                    quantity: item.quantity,
                    unitPrice: product.price,
                    totalPrice: itemTotal
                });
            }

            // 计算最终金额
            const taxRate = 0.13; // 从配置中获取
            const taxAmount = totalAmount * taxRate;
            const finalAmount = totalAmount + taxAmount - discountAmount;

            // 创建销售订单
            const orderResult = await runQuery(`
                INSERT INTO sales_orders (order_number, customer_name, customer_phone, total_amount, 
                                        discount_amount, tax_amount, final_amount, payment_method, 
                                        notes, cashier_id)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, [orderNumber, customerName, customerPhone, totalAmount, discountAmount, 
                taxAmount, finalAmount, paymentMethod, notes, req.user.id]);

            const orderId = orderResult.lastID;

            // 创建订单项目并更新库存
            for (const item of orderItems) {
                // 插入订单项目
                await runQuery(`
                    INSERT INTO sales_order_items (order_id, product_id, product_code, product_name, 
                                                 quantity, unit_price, total_price)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                `, [orderId, item.productId, item.productCode, item.productName, 
                    item.quantity, item.unitPrice, item.totalPrice]);

                // 更新商品库存
                await runQuery('UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?', 
                    [item.quantity, item.productId]);

                // 记录库存变动
                await runQuery(`
                    INSERT INTO stock_movements (product_id, movement_type, quantity, reference_type, 
                                               reference_id, created_by)
                    VALUES (?, 'out', ?, 'sale', ?, ?)
                `, [item.productId, item.quantity, orderId, req.user.id]);
            }

            return {
                orderId,
                orderNumber,
                totalAmount,
                taxAmount,
                discountAmount,
                finalAmount,
                items: orderItems
            };
        });

        logger.audit('SALE_CREATE', {
            orderId: result.orderId,
            orderNumber: result.orderNumber,
            finalAmount: result.finalAmount,
            itemCount: items.length,
            cashierId: req.user.id,
            username: req.user.username,
            ip: req.ip
        });

        res.status(201).json({
            message: '销售订单创建成功',
            order: result
        });

    } catch (error) {
        logger.error('创建销售订单失败:', error);
        res.status(500).json({
            error: '创建销售订单失败',
            details: error.message
        });
    }
});

/**
 * 获取销售统计
 */
router.get('/stats', requirePermission('sale', 'read'), async (req, res) => {
    try {
        const startDate = req.query.startDate || new Date().toISOString().split('T')[0];
        const endDate = req.query.endDate || new Date().toISOString().split('T')[0];

        let whereClause = 'WHERE DATE(created_at) BETWEEN ? AND ?';
        let params = [startDate, endDate];

        // 普通收银员只能查看自己的统计
        if (req.user.roleName !== 'admin') {
            whereClause += ' AND cashier_id = ?';
            params.push(req.user.id);
        }

        const stats = await getQuery(`
            SELECT 
                COUNT(*) as total_orders,
                SUM(final_amount) as total_revenue,
                AVG(final_amount) as avg_order_value,
                SUM(CASE WHEN payment_method = 'cash' THEN final_amount ELSE 0 END) as cash_revenue,
                SUM(CASE WHEN payment_method = 'card' THEN final_amount ELSE 0 END) as card_revenue,
                SUM(CASE WHEN payment_method = 'mobile' THEN final_amount ELSE 0 END) as mobile_revenue
            FROM sales_orders 
            ${whereClause}
        `, params);

        res.json({
            stats: {
                totalOrders: stats.total_orders || 0,
                totalRevenue: stats.total_revenue || 0,
                avgOrderValue: stats.avg_order_value || 0,
                paymentMethods: {
                    cash: stats.cash_revenue || 0,
                    card: stats.card_revenue || 0,
                    mobile: stats.mobile_revenue || 0
                }
            },
            period: {
                startDate,
                endDate
            }
        });

    } catch (error) {
        logger.error('获取销售统计失败:', error);
        res.status(500).json({
            error: '获取销售统计失败'
        });
    }
});

module.exports = router;
