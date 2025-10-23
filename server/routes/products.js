const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');
const { allQuery, getQuery, runQuery } = require('../config/database');
const logger = require('../utils/logger');

const router = express.Router();

// 所有商品相关操作都需要认证
router.use(authenticateToken);

/**
 * 获取商品列表
 */
router.get('/', requirePermission('product', 'read'), async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;
        const search = req.query.search || '';
        const categoryId = req.query.categoryId;

        let sql = `
            SELECT p.*, c.name as category_name, u.username as created_by_username
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            LEFT JOIN users u ON p.created_by = u.id
            WHERE p.is_active = 1
        `;
        
        const params = [];
        
        if (search) {
            sql += ` AND (p.name LIKE ? OR p.code LIKE ?)`;
            params.push(`%${search}%`, `%${search}%`);
        }
        
        if (categoryId) {
            sql += ` AND p.category_id = ?`;
            params.push(categoryId);
        }
        
        sql += ` ORDER BY p.created_at DESC LIMIT ? OFFSET ?`;
        params.push(limit, offset);

        const products = await allQuery(sql, params);

        res.json({
            products,
            pagination: {
                page,
                limit,
                total: products.length
            }
        });

    } catch (error) {
        logger.error('获取商品列表失败:', error);
        res.status(500).json({
            error: '获取商品列表失败'
        });
    }
});

/**
 * 创建商品
 */
router.post('/', requirePermission('product', 'create'), [
    body('code').trim().notEmpty().withMessage('商品编码不能为空'),
    body('name').trim().notEmpty().withMessage('商品名称不能为空'),
    body('price').isFloat({ min: 0 }).withMessage('价格必须是非负数'),
    body('categoryId').optional().isInt({ min: 1 }).withMessage('分类ID必须是正整数')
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

        const { code, name, description, categoryId, price, cost, stockQuantity, minStock } = req.body;

        // 检查商品编码是否已存在
        const existingProduct = await getQuery('SELECT id FROM products WHERE code = ?', [code]);
        if (existingProduct) {
            return res.status(400).json({
                error: '商品编码已存在'
            });
        }

        // 创建商品
        const result = await runQuery(`
            INSERT INTO products (code, name, description, category_id, price, cost, stock_quantity, min_stock, created_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [code, name, description, categoryId, price, cost || 0, stockQuantity || 0, minStock || 0, req.user.id]);

        logger.audit('PRODUCT_CREATE', {
            productId: result.lastID,
            productCode: code,
            productName: name,
            createdBy: req.user.id,
            username: req.user.username,
            ip: req.ip
        });

        res.status(201).json({
            message: '商品创建成功',
            product: {
                id: result.lastID,
                code,
                name,
                description,
                categoryId,
                price,
                cost,
                stockQuantity,
                minStock
            }
        });

    } catch (error) {
        logger.error('创建商品失败:', error);
        res.status(500).json({
            error: '创建商品失败'
        });
    }
});

/**
 * 获取商品分类列表
 */
router.get('/categories', requirePermission('product', 'read'), async (req, res) => {
    try {
        const categories = await allQuery(`
            SELECT c.*, COUNT(p.id) as product_count
            FROM categories c
            LEFT JOIN products p ON c.id = p.category_id AND p.is_active = 1
            WHERE c.is_active = 1
            GROUP BY c.id
            ORDER BY c.name
        `);

        res.json({
            categories
        });

    } catch (error) {
        logger.error('获取商品分类失败:', error);
        res.status(500).json({
            error: '获取商品分类失败'
        });
    }
});

module.exports = router;
