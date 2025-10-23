const database = require('../models/database');
const moment = require('moment');

// 库存控制器
class InventoryController {
    
    // 获取库存列表
    async getInventoryList(req, res) {
        try {
            const { page = 1, limit = 20, search = '', category = '', warehouse = 'DEFAULT' } = req.query;
            const offset = (page - 1) * limit;

            let whereClause = 'WHERE i.warehouse_code = ?';
            let params = [warehouse];

            // 搜索条件
            if (search) {
                whereClause += ' AND (p.name LIKE ? OR p.sku LIKE ?)';
                params.push(`%${search}%`, `%${search}%`);
            }

            // 分类筛选
            if (category) {
                whereClause += ' AND p.category = ?';
                params.push(category);
            }

            const sql = `
                SELECT 
                    i.id,
                    i.product_id,
                    p.sku,
                    p.name,
                    p.category,
                    p.unit,
                    i.warehouse_code,
                    i.quantity,
                    i.reserved_quantity,
                    i.available_quantity,
                    p.min_stock,
                    p.max_stock,
                    CASE 
                        WHEN i.available_quantity <= p.min_stock THEN 'low'
                        WHEN i.available_quantity >= p.max_stock THEN 'high'
                        ELSE 'normal'
                    END as stock_status,
                    i.last_sync_time,
                    i.updated_at
                FROM inventory i
                JOIN products p ON i.product_id = p.id
                ${whereClause}
                ORDER BY i.updated_at DESC
                LIMIT ? OFFSET ?
            `;

            const countSql = `
                SELECT COUNT(*) as total
                FROM inventory i
                JOIN products p ON i.product_id = p.id
                ${whereClause}
            `;

            const [inventoryList, countResult] = await Promise.all([
                database.query(sql, [...params, parseInt(limit), offset]),
                database.get(countSql, params)
            ]);

            res.json({
                success: true,
                data: {
                    list: inventoryList,
                    pagination: {
                        page: parseInt(page),
                        limit: parseInt(limit),
                        total: countResult.total,
                        pages: Math.ceil(countResult.total / limit)
                    }
                }
            });

        } catch (error) {
            console.error('获取库存列表失败:', error);
            res.status(500).json({
                success: false,
                message: '获取库存列表失败',
                error: error.message
            });
        }
    }

    // 获取单个库存详情
    async getInventoryDetail(req, res) {
        try {
            const { id } = req.params;

            const sql = `
                SELECT 
                    i.*,
                    p.sku,
                    p.name,
                    p.description,
                    p.category,
                    p.unit,
                    p.cost_price,
                    p.sale_price,
                    p.min_stock,
                    p.max_stock
                FROM inventory i
                JOIN products p ON i.product_id = p.id
                WHERE i.id = ?
            `;

            const inventory = await database.get(sql, [id]);

            if (!inventory) {
                return res.status(404).json({
                    success: false,
                    message: '库存记录不存在'
                });
            }

            // 获取最近的库存变动记录
            const logsSql = `
                SELECT * FROM inventory_logs 
                WHERE product_id = ? AND warehouse_code = ?
                ORDER BY created_at DESC 
                LIMIT 10
            `;

            const logs = await database.query(logsSql, [inventory.product_id, inventory.warehouse_code]);

            res.json({
                success: true,
                data: {
                    inventory,
                    recent_logs: logs
                }
            });

        } catch (error) {
            console.error('获取库存详情失败:', error);
            res.status(500).json({
                success: false,
                message: '获取库存详情失败',
                error: error.message
            });
        }
    }

    // 获取库存统计信息
    async getInventoryStats(req, res) {
        try {
            const { warehouse = 'DEFAULT' } = req.query;

            const statsSql = `
                SELECT 
                    COUNT(*) as total_products,
                    SUM(i.quantity) as total_quantity,
                    SUM(i.available_quantity) as total_available,
                    SUM(i.reserved_quantity) as total_reserved,
                    SUM(CASE WHEN i.available_quantity <= p.min_stock THEN 1 ELSE 0 END) as low_stock_count,
                    SUM(CASE WHEN i.available_quantity >= p.max_stock THEN 1 ELSE 0 END) as high_stock_count,
                    SUM(i.quantity * p.cost_price) as total_value
                FROM inventory i
                JOIN products p ON i.product_id = p.id
                WHERE i.warehouse_code = ?
            `;

            const stats = await database.get(statsSql, [warehouse]);

            // 获取分类统计
            const categorySql = `
                SELECT 
                    p.category,
                    COUNT(*) as product_count,
                    SUM(i.quantity) as total_quantity,
                    SUM(i.quantity * p.cost_price) as category_value
                FROM inventory i
                JOIN products p ON i.product_id = p.id
                WHERE i.warehouse_code = ?
                GROUP BY p.category
                ORDER BY category_value DESC
            `;

            const categoryStats = await database.query(categorySql, [warehouse]);

            res.json({
                success: true,
                data: {
                    overview: stats,
                    categories: categoryStats
                }
            });

        } catch (error) {
            console.error('获取库存统计失败:', error);
            res.status(500).json({
                success: false,
                message: '获取库存统计失败',
                error: error.message
            });
        }
    }

    // 获取库存预警信息
    async getInventoryAlerts(req, res) {
        try {
            const { warehouse = 'DEFAULT' } = req.query;

            const alertsSql = `
                SELECT 
                    i.id,
                    i.product_id,
                    p.sku,
                    p.name,
                    p.category,
                    i.available_quantity,
                    p.min_stock,
                    p.max_stock,
                    CASE 
                        WHEN i.available_quantity <= p.min_stock THEN 'low_stock'
                        WHEN i.available_quantity >= p.max_stock THEN 'high_stock'
                        WHEN i.available_quantity = 0 THEN 'out_of_stock'
                    END as alert_type,
                    i.updated_at
                FROM inventory i
                JOIN products p ON i.product_id = p.id
                WHERE i.warehouse_code = ?
                AND (i.available_quantity <= p.min_stock OR i.available_quantity >= p.max_stock)
                ORDER BY 
                    CASE 
                        WHEN i.available_quantity = 0 THEN 1
                        WHEN i.available_quantity <= p.min_stock THEN 2
                        WHEN i.available_quantity >= p.max_stock THEN 3
                    END,
                    i.updated_at DESC
            `;

            const alerts = await database.query(alertsSql, [warehouse]);

            res.json({
                success: true,
                data: alerts
            });

        } catch (error) {
            console.error('获取库存预警失败:', error);
            res.status(500).json({
                success: false,
                message: '获取库存预警失败',
                error: error.message
            });
        }
    }

    // 创建库存记录
    async createInventory(req, res) {
        try {
            const { product_id, warehouse_code = 'DEFAULT', quantity = 0 } = req.body;

            // 检查商品是否存在
            const product = await database.get('SELECT * FROM products WHERE id = ?', [product_id]);
            if (!product) {
                return res.status(400).json({
                    success: false,
                    message: '商品不存在'
                });
            }

            // 检查库存记录是否已存在
            const existingInventory = await database.get(
                'SELECT * FROM inventory WHERE product_id = ? AND warehouse_code = ?',
                [product_id, warehouse_code]
            );

            if (existingInventory) {
                return res.status(400).json({
                    success: false,
                    message: '该商品在此仓库的库存记录已存在'
                });
            }

            // 创建库存记录
            const result = await database.run(
                'INSERT INTO inventory (product_id, warehouse_code, quantity) VALUES (?, ?, ?)',
                [product_id, warehouse_code, quantity]
            );

            // 记录库存变动日志
            await database.run(`
                INSERT INTO inventory_logs 
                (product_id, warehouse_code, change_type, quantity_before, quantity_after, change_quantity, reason, operator)
                VALUES (?, ?, 'in', 0, ?, ?, '初始库存', 'system')
            `, [product_id, warehouse_code, quantity, quantity]);

            res.json({
                success: true,
                message: '库存记录创建成功',
                data: { id: result.id }
            });

        } catch (error) {
            console.error('创建库存记录失败:', error);
            res.status(500).json({
                success: false,
                message: '创建库存记录失败',
                error: error.message
            });
        }
    }

    // 更新库存信息
    async updateInventory(req, res) {
        try {
            const { id } = req.params;
            const { quantity, reserved_quantity } = req.body;

            // 获取当前库存信息
            const currentInventory = await database.get('SELECT * FROM inventory WHERE id = ?', [id]);
            if (!currentInventory) {
                return res.status(404).json({
                    success: false,
                    message: '库存记录不存在'
                });
            }

            // 更新库存
            await database.run(
                'UPDATE inventory SET quantity = ?, reserved_quantity = ? WHERE id = ?',
                [quantity, reserved_quantity || currentInventory.reserved_quantity, id]
            );

            // 记录变动日志
            if (quantity !== currentInventory.quantity) {
                await database.run(`
                    INSERT INTO inventory_logs 
                    (product_id, warehouse_code, change_type, quantity_before, quantity_after, change_quantity, reason, operator)
                    VALUES (?, ?, 'adjust', ?, ?, ?, '库存调整', 'admin')
                `, [
                    currentInventory.product_id,
                    currentInventory.warehouse_code,
                    currentInventory.quantity,
                    quantity,
                    quantity - currentInventory.quantity
                ]);
            }

            res.json({
                success: true,
                message: '库存更新成功'
            });

        } catch (error) {
            console.error('更新库存失败:', error);
            res.status(500).json({
                success: false,
                message: '更新库存失败',
                error: error.message
            });
        }
    }

    // 删除库存记录
    async deleteInventory(req, res) {
        try {
            const { id } = req.params;

            // 检查库存记录是否存在
            const inventory = await database.get('SELECT * FROM inventory WHERE id = ?', [id]);
            if (!inventory) {
                return res.status(404).json({
                    success: false,
                    message: '库存记录不存在'
                });
            }

            // 删除库存记录
            await database.run('DELETE FROM inventory WHERE id = ?', [id]);

            res.json({
                success: true,
                message: '库存记录删除成功'
            });

        } catch (error) {
            console.error('删除库存记录失败:', error);
            res.status(500).json({
                success: false,
                message: '删除库存记录失败',
                error: error.message
            });
        }
    }
}

module.exports = new InventoryController();

