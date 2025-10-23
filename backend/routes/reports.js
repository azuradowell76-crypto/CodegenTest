const express = require('express');
const router = express.Router();
const reportService = require('../services/reportService');
const XLSX = require('xlsx');

// 获取销售概览
router.get('/overview', async (req, res) => {
    try {
        const overview = await reportService.getSalesOverview();
        res.json({
            status: 'success',
            data: overview,
            message: '销售概览数据获取成功'
        });
    } catch (error) {
        console.error('获取销售概览失败:', error);
        res.status(500).json({
            status: 'error',
            message: '获取销售概览失败',
            error: error.message
        });
    }
});

// 获取日销售报表
router.get('/daily', async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        
        // 默认查询最近7天
        const end = endDate || new Date().toISOString().split('T')[0];
        const start = startDate || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        
        const data = await reportService.getDailySalesReport(start, end);
        
        res.json({
            status: 'success',
            data: data,
            params: { startDate: start, endDate: end },
            message: '日销售报表获取成功'
        });
    } catch (error) {
        console.error('获取日销售报表失败:', error);
        res.status(500).json({
            status: 'error',
            message: '获取日销售报表失败',
            error: error.message
        });
    }
});

// 获取周销售报表
router.get('/weekly', async (req, res) => {
    try {
        const weeks = parseInt(req.query.weeks) || 4;
        const data = await reportService.getWeeklySalesReport(weeks);
        
        res.json({
            status: 'success',
            data: data,
            params: { weeks },
            message: '周销售报表获取成功'
        });
    } catch (error) {
        console.error('获取周销售报表失败:', error);
        res.status(500).json({
            status: 'error',
            message: '获取周销售报表失败',
            error: error.message
        });
    }
});

// 获取月销售报表
router.get('/monthly', async (req, res) => {
    try {
        const months = parseInt(req.query.months) || 6;
        const data = await reportService.getMonthlySalesReport(months);
        
        res.json({
            status: 'success',
            data: data,
            params: { months },
            message: '月销售报表获取成功'
        });
    } catch (error) {
        console.error('获取月销售报表失败:', error);
        res.status(500).json({
            status: 'error',
            message: '获取月销售报表失败',
            error: error.message
        });
    }
});

// 获取热销商品统计
router.get('/hot-products', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;
        const days = parseInt(req.query.days) || 30;
        const data = await reportService.getHotProductsReport(limit, days);
        
        res.json({
            status: 'success',
            data: data,
            params: { limit, days },
            message: '热销商品统计获取成功'
        });
    } catch (error) {
        console.error('获取热销商品统计失败:', error);
        res.status(500).json({
            status: 'error',
            message: '获取热销商品统计失败',
            error: error.message
        });
    }
});

// 获取商品分类销售统计
router.get('/category', async (req, res) => {
    try {
        const days = parseInt(req.query.days) || 30;
        const data = await reportService.getCategorySalesReport(days);
        
        res.json({
            status: 'success',
            data: data,
            params: { days },
            message: '商品分类销售统计获取成功'
        });
    } catch (error) {
        console.error('获取商品分类销售统计失败:', error);
        res.status(500).json({
            status: 'error',
            message: '获取商品分类销售统计失败',
            error: error.message
        });
    }
});

// 获取销售趋势
router.get('/trend', async (req, res) => {
    try {
        const days = parseInt(req.query.days) || 30;
        const data = await reportService.getSalesTrend(days);
        
        res.json({
            status: 'success',
            data: data,
            params: { days },
            message: '销售趋势数据获取成功'
        });
    } catch (error) {
        console.error('获取销售趋势失败:', error);
        res.status(500).json({
            status: 'error',
            message: '获取销售趋势失败',
            error: error.message
        });
    }
});

// 导出日销售报表为Excel
router.get('/export/daily', async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        
        // 默认查询最近30天
        const end = endDate || new Date().toISOString().split('T')[0];
        const start = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        
        const data = await reportService.getDailySalesReport(start, end);
        
        // 创建工作簿
        const wb = XLSX.utils.book_new();
        
        // 转换数据格式
        const exportData = data.map(row => ({
            '日期': row.report_date,
            '订单数量': row.order_count,
            '客户数量': row.customer_count,
            '总收入': parseFloat(row.total_revenue || 0).toFixed(2),
            '平均订单价值': parseFloat(row.avg_order_value || 0).toFixed(2),
            '总折扣': parseFloat(row.total_discount || 0).toFixed(2)
        }));
        
        // 创建工作表
        const ws = XLSX.utils.json_to_sheet(exportData);
        XLSX.utils.book_append_sheet(wb, ws, '日销售报表');
        
        // 生成Excel文件
        const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
        
        // 设置响应头
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename=daily_sales_report_${start}_${end}.xlsx`);
        
        res.send(buffer);
    } catch (error) {
        console.error('导出日销售报表失败:', error);
        res.status(500).json({
            status: 'error',
            message: '导出日销售报表失败',
            error: error.message
        });
    }
});

// 导出热销商品统计为Excel
router.get('/export/hot-products', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 50;
        const days = parseInt(req.query.days) || 30;
        const data = await reportService.getHotProductsReport(limit, days);
        
        // 创建工作簿
        const wb = XLSX.utils.book_new();
        
        // 转换数据格式
        const exportData = data.map((row, index) => ({
            '排名': index + 1,
            '商品名称': row.name,
            '商品分类': row.category,
            '单价': parseFloat(row.price).toFixed(2),
            '销售数量': row.total_sold,
            '销售收入': parseFloat(row.total_revenue).toFixed(2),
            '订单数量': row.order_count,
            '平均每单数量': parseFloat(row.avg_quantity_per_order).toFixed(2),
            '总利润': parseFloat(row.total_profit || 0).toFixed(2),
            '利润率(%)': parseFloat(row.profit_margin || 0).toFixed(2)
        }));
        
        // 创建工作表
        const ws = XLSX.utils.json_to_sheet(exportData);
        XLSX.utils.book_append_sheet(wb, ws, '热销商品统计');
        
        // 生成Excel文件
        const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
        
        // 设置响应头
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename=hot_products_report_${days}days.xlsx`);
        
        res.send(buffer);
    } catch (error) {
        console.error('导出热销商品统计失败:', error);
        res.status(500).json({
            status: 'error',
            message: '导出热销商品统计失败',
            error: error.message
        });
    }
});

module.exports = router;
