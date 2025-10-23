const { query, formatDate } = require('../models/database');
const moment = require('moment');

class ReportService {
    
    /**
     * 获取日销售报表
     * @param {string} startDate - 开始日期 YYYY-MM-DD
     * @param {string} endDate - 结束日期 YYYY-MM-DD
     */
    async getDailySalesReport(startDate, endDate) {
        const sql = `
            SELECT 
                report_date,
                order_count,
                customer_count,
                total_revenue,
                avg_order_value,
                total_discount
            FROM daily_sales_report 
            WHERE report_date BETWEEN ? AND ?
            ORDER BY report_date DESC
        `;
        
        return await query(sql, [startDate, endDate]);
    }

    /**
     * 获取周销售报表
     * @param {number} weeks - 最近几周，默认4周
     */
    async getWeeklySalesReport(weeks = 4) {
        const sql = `
            SELECT 
                YEARWEEK(order_date, 1) as week_key,
                CONCAT(YEAR(order_date), '年第', WEEK(order_date, 1), '周') as week_label,
                MIN(order_date) as week_start,
                MAX(order_date) as week_end,
                COUNT(DISTINCT id) as order_count,
                COUNT(DISTINCT user_id) as customer_count,
                SUM(final_amount) as total_revenue,
                AVG(final_amount) as avg_order_value,
                SUM(discount_amount) as total_discount
            FROM sales_orders 
            WHERE status IN ('paid', 'shipped', 'completed')
                AND order_date >= DATE_SUB(CURDATE(), INTERVAL ? WEEK)
            GROUP BY YEARWEEK(order_date, 1)
            ORDER BY week_key DESC
        `;
        
        return await query(sql, [weeks]);
    }

    /**
     * 获取月销售报表
     * @param {number} months - 最近几个月，默认6个月
     */
    async getMonthlySalesReport(months = 6) {
        const sql = `
            SELECT 
                DATE_FORMAT(order_date, '%Y-%m') as month_key,
                DATE_FORMAT(order_date, '%Y年%m月') as month_label,
                COUNT(DISTINCT id) as order_count,
                COUNT(DISTINCT user_id) as customer_count,
                SUM(final_amount) as total_revenue,
                AVG(final_amount) as avg_order_value,
                SUM(discount_amount) as total_discount
            FROM sales_orders 
            WHERE status IN ('paid', 'shipped', 'completed')
                AND order_date >= DATE_SUB(CURDATE(), INTERVAL ? MONTH)
            GROUP BY DATE_FORMAT(order_date, '%Y-%m')
            ORDER BY month_key DESC
        `;
        
        return await query(sql, [months]);
    }

    /**
     * 获取热销商品统计
     * @param {number} limit - 返回商品数量，默认10
     * @param {number} days - 统计天数，默认30天
     */
    async getHotProductsReport(limit = 10, days = 30) {
        const sql = `
            SELECT 
                p.id,
                p.name,
                p.category,
                p.price,
                SUM(oi.quantity) as total_sold,
                SUM(oi.total_price) as total_revenue,
                COUNT(DISTINCT oi.order_id) as order_count,
                AVG(oi.quantity) as avg_quantity_per_order,
                ROUND((SUM(oi.total_price) - SUM(oi.quantity * p.cost)), 2) as total_profit,
                ROUND((SUM(oi.total_price) - SUM(oi.quantity * p.cost)) / SUM(oi.total_price) * 100, 2) as profit_margin
            FROM products p
            JOIN order_items oi ON p.id = oi.product_id
            JOIN sales_orders so ON oi.order_id = so.id
            WHERE so.status IN ('paid', 'shipped', 'completed')
                AND so.order_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
            GROUP BY p.id, p.name, p.category, p.price, p.cost
            ORDER BY total_sold DESC
            LIMIT ?
        `;
        
        return await query(sql, [days, limit]);
    }

    /**
     * 获取商品分类销售统计
     * @param {number} days - 统计天数，默认30天
     */
    async getCategorySalesReport(days = 30) {
        const sql = `
            SELECT 
                p.category,
                COUNT(DISTINCT p.id) as product_count,
                SUM(oi.quantity) as total_sold,
                SUM(oi.total_price) as total_revenue,
                COUNT(DISTINCT oi.order_id) as order_count,
                AVG(oi.total_price) as avg_revenue_per_order
            FROM products p
            JOIN order_items oi ON p.id = oi.product_id
            JOIN sales_orders so ON oi.order_id = so.id
            WHERE so.status IN ('paid', 'shipped', 'completed')
                AND so.order_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
            GROUP BY p.category
            ORDER BY total_revenue DESC
        `;
        
        return await query(sql, [days]);
    }

    /**
     * 获取销售趋势数据
     * @param {number} days - 统计天数，默认30天
     */
    async getSalesTrend(days = 30) {
        const sql = `
            SELECT 
                DATE(order_date) as date,
                COUNT(DISTINCT id) as order_count,
                SUM(final_amount) as revenue,
                COUNT(DISTINCT user_id) as customer_count
            FROM sales_orders 
            WHERE status IN ('paid', 'shipped', 'completed')
                AND order_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
            GROUP BY DATE(order_date)
            ORDER BY date ASC
        `;
        
        return await query(sql, [days]);
    }

    /**
     * 获取销售概览数据
     */
    async getSalesOverview() {
        // 今日销售
        const todaySql = `
            SELECT 
                COUNT(DISTINCT id) as today_orders,
                COALESCE(SUM(final_amount), 0) as today_revenue,
                COUNT(DISTINCT user_id) as today_customers
            FROM sales_orders 
            WHERE DATE(order_date) = CURDATE()
                AND status IN ('paid', 'shipped', 'completed')
        `;

        // 昨日销售
        const yesterdaySql = `
            SELECT 
                COUNT(DISTINCT id) as yesterday_orders,
                COALESCE(SUM(final_amount), 0) as yesterday_revenue,
                COUNT(DISTINCT user_id) as yesterday_customers
            FROM sales_orders 
            WHERE DATE(order_date) = DATE_SUB(CURDATE(), INTERVAL 1 DAY)
                AND status IN ('paid', 'shipped', 'completed')
        `;

        // 本月销售
        const thisMonthSql = `
            SELECT 
                COUNT(DISTINCT id) as month_orders,
                COALESCE(SUM(final_amount), 0) as month_revenue,
                COUNT(DISTINCT user_id) as month_customers
            FROM sales_orders 
            WHERE DATE_FORMAT(order_date, '%Y-%m') = DATE_FORMAT(CURDATE(), '%Y-%m')
                AND status IN ('paid', 'shipped', 'completed')
        `;

        const [todayData] = await query(todaySql);
        const [yesterdayData] = await query(yesterdaySql);
        const [monthData] = await query(thisMonthSql);

        return {
            today: todayData,
            yesterday: yesterdayData,
            thisMonth: monthData
        };
    }
}

module.exports = new ReportService();
