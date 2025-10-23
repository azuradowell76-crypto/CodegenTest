const database = require('../models/database');
const { v4: uuidv4 } = require('uuid');
const moment = require('moment');

// 库存调整控制器
class AdjustmentController {

    // 入库调整
    async stockIn(req, res) {
        try {
            const { product_id, warehouse_code = 'DEFAULT', quantity, reason, reference_no, operator = 'admin' } = req.body;

            // 验证参数
            if (!product_id || !quantity || quantity <= 0) {
                return res.status(400).json({
                    success: false,
                    message: '参数错误：商品ID和数量必须提供且数量必须大于0'
                });
            }

            // 检查商品是否存在
            const product = await database.get('SELECT * FROM products WHERE id = ?', [product_id]);
            if (!product) {
                return res.status(400).json({
                    success: false,
                    message: '商品不存在'
                });
            }

            // 获取当前库存
            let inventory = await database.get(
                'SELECT * FROM inventory WHERE product_id = ? AND warehouse_code = ?',
                [product_id, warehouse_code]
            );

            const quantityBefore = inventory ? inventory.quantity : 0;
            const quantityAfter = quantityBefore + parseInt(quantity);

            // 使用事务处理
            const operations = [];

            if (inventory) {
                // 更新现有库存
                operations.push({
                    sql: 'UPDATE inventory SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
                    params: [quantityAfter, inventory.id]
                });
            } else {
                // 创建新库存记录
                operations.push({
                    sql: 'INSERT INTO inventory (product_id, warehouse_code, quantity) VALUES (?, ?, ?)',
                    params: [product_id, warehouse_code, quantityAfter]
                });
            }

            // 记录库存变动日志
            operations.push({
                sql: `INSERT INTO inventory_logs 
                      (product_id, warehouse_code, change_type, quantity_before, quantity_after, change_quantity, reason, reference_no, operator)
                      VALUES (?, ?, 'in', ?, ?, ?, ?, ?, ?)`,
                params: [product_id, warehouse_code, quantityBefore, quantityAfter, quantity, reason || '入库调整', reference_no, operator]
            });

            await database.transaction(operations);

            res.json({
                success: true,
                message: '入库调整成功',
                data: {
                    product_name: product.name,
                    quantity_before: quantityBefore,
                    quantity_after: quantityAfter,
                    change_quantity: quantity
                }
            });

        } catch (error) {
            console.error('入库调整失败:', error);
            res.status(500).json({
                success: false,
                message: '入库调整失败',
                error: error.message
            });
        }
    }

    // 出库调整
    async stockOut(req, res) {
        try {
            const { product_id, warehouse_code = 'DEFAULT', quantity, reason, reference_no, operator = 'admin' } = req.body;

            // 验证参数
            if (!product_id || !quantity || quantity <= 0) {
                return res.status(400).json({
                    success: false,
                    message: '参数错误：商品ID和数量必须提供且数量必须大于0'
                });
            }

            // 检查商品是否存在
            const product = await database.get('SELECT * FROM products WHERE id = ?', [product_id]);
            if (!product) {
                return res.status(400).json({
                    success: false,
                    message: '商品不存在'
                });
            }

            // 获取当前库存
            const inventory = await database.get(
                'SELECT * FROM inventory WHERE product_id = ? AND warehouse_code = ?',
                [product_id, warehouse_code]
            );

            if (!inventory) {
                return res.status(400).json({
                    success: false,
                    message: '该商品在此仓库无库存记录'
                });
            }

            const quantityBefore = inventory.quantity;
            const quantityAfter = quantityBefore - parseInt(quantity);

            // 检查库存是否足够
            if (quantityAfter < 0) {
                return res.status(400).json({
                    success: false,
                    message: `库存不足，当前库存：${quantityBefore}，出库数量：${quantity}`
                });
            }

            // 使用事务处理
            const operations = [
                {
                    sql: 'UPDATE inventory SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
                    params: [quantityAfter, inventory.id]
                },
                {
                    sql: `INSERT INTO inventory_logs 
                          (product_id, warehouse_code, change_type, quantity_before, quantity_after, change_quantity, reason, reference_no, operator)
                          VALUES (?, ?, 'out', ?, ?, ?, ?, ?, ?)`,
                    params: [product_id, warehouse_code, quantityBefore, quantityAfter, -quantity, reason || '出库调整', reference_no, operator]
                }
            ];

            await database.transaction(operations);

            res.json({
                success: true,
                message: '出库调整成功',
                data: {
                    product_name: product.name,
                    quantity_before: quantityBefore,
                    quantity_after: quantityAfter,
                    change_quantity: -quantity
                }
            });

        } catch (error) {
            console.error('出库调整失败:', error);
            res.status(500).json({
                success: false,
                message: '出库调整失败',
                error: error.message
            });
        }
    }

    // 库存调拨
    async transfer(req, res) {
        try {
            const { 
                product_id, 
                from_warehouse = 'DEFAULT', 
                to_warehouse, 
                quantity, 
                reason, 
                reference_no, 
                operator = 'admin' 
            } = req.body;

            // 验证参数
            if (!product_id || !to_warehouse || !quantity || quantity <= 0) {
                return res.status(400).json({
                    success: false,
                    message: '参数错误：商品ID、目标仓库和数量必须提供且数量必须大于0'
                });
            }

            if (from_warehouse === to_warehouse) {
                return res.status(400).json({
                    success: false,
                    message: '源仓库和目标仓库不能相同'
                });
            }

            // 检查商品是否存在
            const product = await database.get('SELECT * FROM products WHERE id = ?', [product_id]);
            if (!product) {
                return res.status(400).json({
                    success: false,
                    message: '商品不存在'
                });
            }

            // 获取源仓库库存
            const fromInventory = await database.get(
                'SELECT * FROM inventory WHERE product_id = ? AND warehouse_code = ?',
                [product_id, from_warehouse]
            );

            if (!fromInventory || fromInventory.quantity < quantity) {
                return res.status(400).json({
                    success: false,
                    message: `源仓库库存不足，当前库存：${fromInventory ? fromInventory.quantity : 0}，调拨数量：${quantity}`
                });
            }

            // 获取目标仓库库存
            let toInventory = await database.get(
                'SELECT * FROM inventory WHERE product_id = ? AND warehouse_code = ?',
                [product_id, to_warehouse]
            );

            const fromQuantityBefore = fromInventory.quantity;
            const fromQuantityAfter = fromQuantityBefore - parseInt(quantity);
            const toQuantityBefore = toInventory ? toInventory.quantity : 0;
            const toQuantityAfter = toQuantityBefore + parseInt(quantity);

            // 使用事务处理调拨
            const operations = [
                // 更新源仓库库存
                {
                    sql: 'UPDATE inventory SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
                    params: [fromQuantityAfter, fromInventory.id]
                }
            ];

            // 更新或创建目标仓库库存
            if (toInventory) {
                operations.push({
                    sql: 'UPDATE inventory SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
                    params: [toQuantityAfter, toInventory.id]
                });
            } else {
                operations.push({
                    sql: 'INSERT INTO inventory (product_id, warehouse_code, quantity) VALUES (?, ?, ?)',
                    params: [product_id, to_warehouse, toQuantityAfter]
                });
            }

            // 记录源仓库出库日志
            operations.push({
                sql: `INSERT INTO inventory_logs 
                      (product_id, warehouse_code, change_type, quantity_before, quantity_after, change_quantity, reason, reference_no, operator)
                      VALUES (?, ?, 'transfer_out', ?, ?, ?, ?, ?, ?)`,
                params: [product_id, from_warehouse, fromQuantityBefore, fromQuantityAfter, -quantity, reason || `调拨至${to_warehouse}`, reference_no, operator]
            });

            // 记录目标仓库入库日志
            operations.push({
                sql: `INSERT INTO inventory_logs 
                      (product_id, warehouse_code, change_type, quantity_before, quantity_after, change_quantity, reason, reference_no, operator)
                      VALUES (?, ?, 'transfer_in', ?, ?, ?, ?, ?, ?)`,
                params: [product_id, to_warehouse, toQuantityBefore, toQuantityAfter, quantity, reason || `从${from_warehouse}调入`, reference_no, operator]
            });

            await database.transaction(operations);

            res.json({
                success: true,
                message: '库存调拨成功',
                data: {
                    product_name: product.name,
                    from_warehouse,
                    to_warehouse,
                    quantity,
                    from_inventory: {
                        before: fromQuantityBefore,
                        after: fromQuantityAfter
                    },
                    to_inventory: {
                        before: toQuantityBefore,
                        after: toQuantityAfter
                    }
                }
            });

        } catch (error) {
            console.error('库存调拨失败:', error);
            res.status(500).json({
                success: false,
                message: '库存调拨失败',
                error: error.message
            });
        }
    }

    // 批量调整
    async batchAdjust(req, res) {
        try {
            const { adjustments, reason, reference_no, operator = 'admin' } = req.body;

            if (!adjustments || !Array.isArray(adjustments) || adjustments.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: '调整数据不能为空'
                });
            }

            const operations = [];
            const results = [];

            for (const adjustment of adjustments) {
                const { product_id, warehouse_code = 'DEFAULT', quantity, type } = adjustment;

                if (!product_id || !quantity || !type) {
                    continue;
                }

                // 获取当前库存
                let inventory = await database.get(
                    'SELECT * FROM inventory WHERE product_id = ? AND warehouse_code = ?',
                    [product_id, warehouse_code]
                );

                const quantityBefore = inventory ? inventory.quantity : 0;
                let quantityAfter;

                if (type === 'in') {
                    quantityAfter = quantityBefore + parseInt(quantity);
                } else if (type === 'out') {
                    quantityAfter = quantityBefore - parseInt(quantity);
                    if (quantityAfter < 0) {
                        return res.status(400).json({
                            success: false,
                            message: `商品ID ${product_id} 库存不足`
                        });
                    }
                } else {
                    continue;
                }

                // 更新或创建库存记录
                if (inventory) {
                    operations.push({
                        sql: 'UPDATE inventory SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
                        params: [quantityAfter, inventory.id]
                    });
                } else {
                    operations.push({
                        sql: 'INSERT INTO inventory (product_id, warehouse_code, quantity) VALUES (?, ?, ?)',
                        params: [product_id, warehouse_code, quantityAfter]
                    });
                }

                // 记录变动日志
                operations.push({
                    sql: `INSERT INTO inventory_logs 
                          (product_id, warehouse_code, change_type, quantity_before, quantity_after, change_quantity, reason, reference_no, operator)
                          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    params: [
                        product_id, 
                        warehouse_code, 
                        type, 
                        quantityBefore, 
                        quantityAfter, 
                        type === 'in' ? quantity : -quantity, 
                        reason || '批量调整', 
                        reference_no, 
                        operator
                    ]
                });

                results.push({
                    product_id,
                    warehouse_code,
                    quantity_before: quantityBefore,
                    quantity_after: quantityAfter,
                    change_quantity: type === 'in' ? quantity : -quantity
                });
            }

            await database.transaction(operations);

            res.json({
                success: true,
                message: `批量调整成功，共处理 ${results.length} 条记录`,
                data: results
            });

        } catch (error) {
            console.error('批量调整失败:', error);
            res.status(500).json({
                success: false,
                message: '批量调整失败',
                error: error.message
            });
        }
    }

    // 获取调整记录
    async getAdjustmentLogs(req, res) {
        try {
            const { 
                page = 1, 
                limit = 20, 
                product_id, 
                warehouse_code, 
                change_type, 
                start_date, 
                end_date 
            } = req.query;
            
            const offset = (page - 1) * limit;

            let whereClause = 'WHERE 1=1';
            let params = [];

            // 筛选条件
            if (product_id) {
                whereClause += ' AND il.product_id = ?';
                params.push(product_id);
            }

            if (warehouse_code) {
                whereClause += ' AND il.warehouse_code = ?';
                params.push(warehouse_code);
            }

            if (change_type) {
                whereClause += ' AND il.change_type = ?';
                params.push(change_type);
            }

            if (start_date) {
                whereClause += ' AND DATE(il.created_at) >= ?';
                params.push(start_date);
            }

            if (end_date) {
                whereClause += ' AND DATE(il.created_at) <= ?';
                params.push(end_date);
            }

            const sql = `
                SELECT 
                    il.*,
                    p.sku,
                    p.name as product_name
                FROM inventory_logs il
                JOIN products p ON il.product_id = p.id
                ${whereClause}
                ORDER BY il.created_at DESC
                LIMIT ? OFFSET ?
            `;

            const countSql = `
                SELECT COUNT(*) as total
                FROM inventory_logs il
                JOIN products p ON il.product_id = p.id
                ${whereClause}
            `;

            const [logs, countResult] = await Promise.all([
                database.query(sql, [...params, parseInt(limit), offset]),
                database.get(countSql, params)
            ]);

            res.json({
                success: true,
                data: {
                    list: logs,
                    pagination: {
                        page: parseInt(page),
                        limit: parseInt(limit),
                        total: countResult.total,
                        pages: Math.ceil(countResult.total / limit)
                    }
                }
            });

        } catch (error) {
            console.error('获取调整记录失败:', error);
            res.status(500).json({
                success: false,
                message: '获取调整记录失败',
                error: error.message
            });
        }
    }
}

module.exports = new AdjustmentController();

