const database = require('../models/database');
const moment = require('moment');

// 库存盘点控制器
class StocktakingController {

    // 获取盘点列表
    async getStocktakingList(req, res) {
        try {
            const { page = 1, limit = 20, status, warehouse_code, start_date, end_date } = req.query;
            const offset = (page - 1) * limit;

            let whereClause = 'WHERE 1=1';
            let params = [];

            // 筛选条件
            if (status) {
                whereClause += ' AND status = ?';
                params.push(status);
            }

            if (warehouse_code) {
                whereClause += ' AND warehouse_code = ?';
                params.push(warehouse_code);
            }

            if (start_date) {
                whereClause += ' AND DATE(created_at) >= ?';
                params.push(start_date);
            }

            if (end_date) {
                whereClause += ' AND DATE(created_at) <= ?';
                params.push(end_date);
            }

            const sql = `
                SELECT 
                    s.*,
                    COUNT(sd.id) as total_items,
                    SUM(CASE WHEN sd.status = 'counted' THEN 1 ELSE 0 END) as counted_items,
                    SUM(CASE WHEN sd.difference_quantity != 0 THEN 1 ELSE 0 END) as difference_items
                FROM stocktaking s
                LEFT JOIN stocktaking_details sd ON s.id = sd.stocktaking_id
                ${whereClause}
                GROUP BY s.id
                ORDER BY s.created_at DESC
                LIMIT ? OFFSET ?
            `;

            const countSql = `
                SELECT COUNT(DISTINCT s.id) as total
                FROM stocktaking s
                LEFT JOIN stocktaking_details sd ON s.id = sd.stocktaking_id
                ${whereClause}
            `;

            const [stocktakingList, countResult] = await Promise.all([
                database.query(sql, [...params, parseInt(limit), offset]),
                database.get(countSql, params)
            ]);

            res.json({
                success: true,
                data: {
                    list: stocktakingList,
                    pagination: {
                        page: parseInt(page),
                        limit: parseInt(limit),
                        total: countResult.total,
                        pages: Math.ceil(countResult.total / limit)
                    }
                }
            });

        } catch (error) {
            console.error('获取盘点列表失败:', error);
            res.status(500).json({
                success: false,
                message: '获取盘点列表失败',
                error: error.message
            });
        }
    }

    // 获取盘点详情
    async getStocktakingDetail(req, res) {
        try {
            const { id } = req.params;

            // 获取盘点基本信息
            const stocktaking = await database.get('SELECT * FROM stocktaking WHERE id = ?', [id]);
            if (!stocktaking) {
                return res.status(404).json({
                    success: false,
                    message: '盘点记录不存在'
                });
            }

            // 获取盘点明细
            const detailsSql = `
                SELECT 
                    sd.*,
                    p.sku,
                    p.name as product_name,
                    p.category,
                    p.unit
                FROM stocktaking_details sd
                JOIN products p ON sd.product_id = p.id
                WHERE sd.stocktaking_id = ?
                ORDER BY p.category, p.name
            `;

            const details = await database.query(detailsSql, [id]);

            // 计算统计信息
            const stats = {
                total_items: details.length,
                counted_items: details.filter(d => d.status === 'counted').length,
                pending_items: details.filter(d => d.status === 'pending').length,
                confirmed_items: details.filter(d => d.status === 'confirmed').length,
                difference_items: details.filter(d => d.difference_quantity !== 0).length,
                total_system_quantity: details.reduce((sum, d) => sum + d.system_quantity, 0),
                total_actual_quantity: details.reduce((sum, d) => sum + (d.actual_quantity || 0), 0),
                total_difference: details.reduce((sum, d) => sum + d.difference_quantity, 0)
            };

            res.json({
                success: true,
                data: {
                    stocktaking,
                    details,
                    stats
                }
            });

        } catch (error) {
            console.error('获取盘点详情失败:', error);
            res.status(500).json({
                success: false,
                message: '获取盘点详情失败',
                error: error.message
            });
        }
    }

    // 创建盘点计划
    async createStocktaking(req, res) {
        try {
            const { 
                title, 
                warehouse_code = 'DEFAULT', 
                type = 'full', 
                planned_date, 
                product_ids = [], 
                operator = 'admin',
                notes 
            } = req.body;

            if (!title) {
                return res.status(400).json({
                    success: false,
                    message: '盘点标题不能为空'
                });
            }

            // 生成盘点单号
            const stocktaking_no = `ST${moment().format('YYYYMMDD')}${String(Date.now()).slice(-6)}`;

            // 创建盘点记录
            const stocktakingResult = await database.run(`
                INSERT INTO stocktaking 
                (stocktaking_no, title, warehouse_code, type, planned_date, operator, notes, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, 'planning')
            `, [stocktaking_no, title, warehouse_code, type, planned_date, operator, notes]);

            const stocktakingId = stocktakingResult.id;

            // 获取需要盘点的商品
            let productsToCount;
            if (type === 'full') {
                // 全盘：获取该仓库所有有库存的商品
                productsToCount = await database.query(`
                    SELECT i.product_id, i.quantity as system_quantity
                    FROM inventory i
                    WHERE i.warehouse_code = ?
                `, [warehouse_code]);
            } else {
                // 抽盘：根据指定的商品ID
                if (product_ids.length === 0) {
                    return res.status(400).json({
                        success: false,
                        message: '抽盘模式下必须指定商品'
                    });
                }

                const placeholders = product_ids.map(() => '?').join(',');
                productsToCount = await database.query(`
                    SELECT i.product_id, i.quantity as system_quantity
                    FROM inventory i
                    WHERE i.warehouse_code = ? AND i.product_id IN (${placeholders})
                `, [warehouse_code, ...product_ids]);
            }

            // 创建盘点明细
            const detailOperations = productsToCount.map(product => ({
                sql: `INSERT INTO stocktaking_details 
                      (stocktaking_id, product_id, system_quantity, status)
                      VALUES (?, ?, ?, 'pending')`,
                params: [stocktakingId, product.product_id, product.system_quantity]
            }));

            if (detailOperations.length > 0) {
                await database.transaction(detailOperations);
            }

            res.json({
                success: true,
                message: '盘点计划创建成功',
                data: {
                    id: stocktakingId,
                    stocktaking_no,
                    total_items: productsToCount.length
                }
            });

        } catch (error) {
            console.error('创建盘点计划失败:', error);
            res.status(500).json({
                success: false,
                message: '创建盘点计划失败',
                error: error.message
            });
        }
    }

    // 开始盘点
    async startStocktaking(req, res) {
        try {
            const { id } = req.params;

            // 检查盘点记录是否存在
            const stocktaking = await database.get('SELECT * FROM stocktaking WHERE id = ?', [id]);
            if (!stocktaking) {
                return res.status(404).json({
                    success: false,
                    message: '盘点记录不存在'
                });
            }

            if (stocktaking.status !== 'planning') {
                return res.status(400).json({
                    success: false,
                    message: '只有计划中的盘点才能开始执行'
                });
            }

            // 更新盘点状态
            await database.run(`
                UPDATE stocktaking 
                SET status = 'in_progress', start_time = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            `, [id]);

            res.json({
                success: true,
                message: '盘点已开始'
            });

        } catch (error) {
            console.error('开始盘点失败:', error);
            res.status(500).json({
                success: false,
                message: '开始盘点失败',
                error: error.message
            });
        }
    }

    // 录入盘点数据
    async updateStocktakingItem(req, res) {
        try {
            const { id, item_id } = req.params;
            const { actual_quantity, notes } = req.body;

            if (actual_quantity === undefined || actual_quantity < 0) {
                return res.status(400).json({
                    success: false,
                    message: '实际数量必须提供且不能小于0'
                });
            }

            // 检查盘点明细是否存在
            const detail = await database.get(`
                SELECT sd.*, s.status as stocktaking_status
                FROM stocktaking_details sd
                JOIN stocktaking s ON sd.stocktaking_id = s.id
                WHERE sd.id = ? AND sd.stocktaking_id = ?
            `, [item_id, id]);

            if (!detail) {
                return res.status(404).json({
                    success: false,
                    message: '盘点明细不存在'
                });
            }

            if (detail.stocktaking_status !== 'in_progress') {
                return res.status(400).json({
                    success: false,
                    message: '只有进行中的盘点才能录入数据'
                });
            }

            // 计算差异数量
            const difference_quantity = parseInt(actual_quantity) - detail.system_quantity;

            // 更新盘点明细
            await database.run(`
                UPDATE stocktaking_details 
                SET actual_quantity = ?, difference_quantity = ?, notes = ?, status = 'counted', updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            `, [actual_quantity, difference_quantity, notes, item_id]);

            res.json({
                success: true,
                message: '盘点数据录入成功',
                data: {
                    system_quantity: detail.system_quantity,
                    actual_quantity: parseInt(actual_quantity),
                    difference_quantity
                }
            });

        } catch (error) {
            console.error('录入盘点数据失败:', error);
            res.status(500).json({
                success: false,
                message: '录入盘点数据失败',
                error: error.message
            });
        }
    }

    // 完成盘点
    async completeStocktaking(req, res) {
        try {
            const { id } = req.params;
            const { apply_differences = false } = req.body;

            // 检查盘点记录
            const stocktaking = await database.get('SELECT * FROM stocktaking WHERE id = ?', [id]);
            if (!stocktaking) {
                return res.status(404).json({
                    success: false,
                    message: '盘点记录不存在'
                });
            }

            if (stocktaking.status !== 'in_progress') {
                return res.status(400).json({
                    success: false,
                    message: '只有进行中的盘点才能完成'
                });
            }

            // 检查是否所有商品都已盘点
            const pendingCount = await database.get(`
                SELECT COUNT(*) as count
                FROM stocktaking_details
                WHERE stocktaking_id = ? AND status = 'pending'
            `, [id]);

            if (pendingCount.count > 0) {
                return res.status(400).json({
                    success: false,
                    message: `还有 ${pendingCount.count} 个商品未完成盘点`
                });
            }

            const operations = [];

            // 更新盘点状态
            operations.push({
                sql: `UPDATE stocktaking 
                      SET status = 'completed', end_time = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
                      WHERE id = ?`,
                params: [id]
            });

            // 如果选择应用差异，则更新库存
            if (apply_differences) {
                const differences = await database.query(`
                    SELECT sd.*, i.id as inventory_id
                    FROM stocktaking_details sd
                    JOIN inventory i ON sd.product_id = i.product_id AND i.warehouse_code = ?
                    WHERE sd.stocktaking_id = ? AND sd.difference_quantity != 0
                `, [stocktaking.warehouse_code, id]);

                for (const diff of differences) {
                    // 更新库存数量
                    operations.push({
                        sql: 'UPDATE inventory SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
                        params: [diff.actual_quantity, diff.inventory_id]
                    });

                    // 记录库存变动日志
                    operations.push({
                        sql: `INSERT INTO inventory_logs 
                              (product_id, warehouse_code, change_type, quantity_before, quantity_after, change_quantity, reason, reference_no, operator)
                              VALUES (?, ?, 'stocktaking', ?, ?, ?, ?, ?, 'system')`,
                        params: [
                            diff.product_id,
                            stocktaking.warehouse_code,
                            diff.system_quantity,
                            diff.actual_quantity,
                            diff.difference_quantity,
                            `盘点调整 - ${stocktaking.title}`,
                            stocktaking.stocktaking_no
                        ]
                    });

                    // 更新盘点明细状态
                    operations.push({
                        sql: 'UPDATE stocktaking_details SET status = "confirmed" WHERE id = ?',
                        params: [diff.id]
                    });
                }
            }

            await database.transaction(operations);

            // 获取盘点结果统计
            const resultStats = await database.get(`
                SELECT 
                    COUNT(*) as total_items,
                    SUM(CASE WHEN difference_quantity != 0 THEN 1 ELSE 0 END) as difference_items,
                    SUM(difference_quantity) as total_difference,
                    SUM(system_quantity) as total_system_quantity,
                    SUM(actual_quantity) as total_actual_quantity
                FROM stocktaking_details
                WHERE stocktaking_id = ?
            `, [id]);

            res.json({
                success: true,
                message: '盘点完成',
                data: {
                    applied_differences: apply_differences,
                    stats: resultStats
                }
            });

        } catch (error) {
            console.error('完成盘点失败:', error);
            res.status(500).json({
                success: false,
                message: '完成盘点失败',
                error: error.message
            });
        }
    }

    // 取消盘点
    async cancelStocktaking(req, res) {
        try {
            const { id } = req.params;
            const { reason } = req.body;

            // 检查盘点记录
            const stocktaking = await database.get('SELECT * FROM stocktaking WHERE id = ?', [id]);
            if (!stocktaking) {
                return res.status(404).json({
                    success: false,
                    message: '盘点记录不存在'
                });
            }

            if (stocktaking.status === 'completed' || stocktaking.status === 'cancelled') {
                return res.status(400).json({
                    success: false,
                    message: '已完成或已取消的盘点不能再次取消'
                });
            }

            // 更新盘点状态
            await database.run(`
                UPDATE stocktaking 
                SET status = 'cancelled', notes = COALESCE(notes || ' | ', '') || ?, updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            `, [reason || '盘点已取消', id]);

            res.json({
                success: true,
                message: '盘点已取消'
            });

        } catch (error) {
            console.error('取消盘点失败:', error);
            res.status(500).json({
                success: false,
                message: '取消盘点失败',
                error: error.message
            });
        }
    }

    // 获取盘点报告
    async getStocktakingReport(req, res) {
        try {
            const { id } = req.params;

            // 获取盘点基本信息
            const stocktaking = await database.get('SELECT * FROM stocktaking WHERE id = ?', [id]);
            if (!stocktaking) {
                return res.status(404).json({
                    success: false,
                    message: '盘点记录不存在'
                });
            }

            // 获取差异明细
            const differencesSql = `
                SELECT 
                    sd.*,
                    p.sku,
                    p.name as product_name,
                    p.category,
                    p.unit,
                    p.cost_price,
                    (sd.difference_quantity * p.cost_price) as difference_value
                FROM stocktaking_details sd
                JOIN products p ON sd.product_id = p.id
                WHERE sd.stocktaking_id = ? AND sd.difference_quantity != 0
                ORDER BY ABS(sd.difference_quantity) DESC
            `;

            const differences = await database.query(differencesSql, [id]);

            // 计算汇总统计
            const summary = await database.get(`
                SELECT 
                    COUNT(*) as total_items,
                    SUM(CASE WHEN difference_quantity > 0 THEN 1 ELSE 0 END) as surplus_items,
                    SUM(CASE WHEN difference_quantity < 0 THEN 1 ELSE 0 END) as shortage_items,
                    SUM(CASE WHEN difference_quantity = 0 THEN 1 ELSE 0 END) as matched_items,
                    SUM(system_quantity) as total_system_quantity,
                    SUM(actual_quantity) as total_actual_quantity,
                    SUM(difference_quantity) as total_difference
                FROM stocktaking_details
                WHERE stocktaking_id = ?
            `, [id]);

            // 按分类统计
            const categoryStats = await database.query(`
                SELECT 
                    p.category,
                    COUNT(*) as item_count,
                    SUM(sd.system_quantity) as system_quantity,
                    SUM(sd.actual_quantity) as actual_quantity,
                    SUM(sd.difference_quantity) as difference_quantity,
                    SUM(sd.difference_quantity * p.cost_price) as difference_value
                FROM stocktaking_details sd
                JOIN products p ON sd.product_id = p.id
                WHERE sd.stocktaking_id = ?
                GROUP BY p.category
                ORDER BY ABS(difference_value) DESC
            `, [id]);

            res.json({
                success: true,
                data: {
                    stocktaking,
                    summary,
                    differences,
                    category_stats: categoryStats
                }
            });

        } catch (error) {
            console.error('获取盘点报告失败:', error);
            res.status(500).json({
                success: false,
                message: '获取盘点报告失败',
                error: error.message
            });
        }
    }
}

module.exports = new StocktakingController();

