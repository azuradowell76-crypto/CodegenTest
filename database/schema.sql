-- 销售报表统计模块数据库设计
-- 创建数据库
CREATE DATABASE IF NOT EXISTS sales_report DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE sales_report;

-- 商品表
CREATE TABLE products (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL COMMENT '商品名称',
    category VARCHAR(100) NOT NULL COMMENT '商品分类',
    price DECIMAL(10,2) NOT NULL COMMENT '商品价格',
    cost DECIMAL(10,2) NOT NULL COMMENT '商品成本',
    description TEXT COMMENT '商品描述',
    status ENUM('active', 'inactive') DEFAULT 'active' COMMENT '商品状态',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) COMMENT '商品信息表';

-- 用户表
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(100) NOT NULL UNIQUE COMMENT '用户名',
    email VARCHAR(255) NOT NULL UNIQUE COMMENT '邮箱',
    phone VARCHAR(20) COMMENT '手机号',
    address TEXT COMMENT '地址',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) COMMENT '用户信息表';

-- 销售订单表
CREATE TABLE sales_orders (
    id INT PRIMARY KEY AUTO_INCREMENT,
    order_no VARCHAR(50) NOT NULL UNIQUE COMMENT '订单号',
    user_id INT NOT NULL COMMENT '用户ID',
    total_amount DECIMAL(12,2) NOT NULL COMMENT '订单总金额',
    discount_amount DECIMAL(10,2) DEFAULT 0 COMMENT '折扣金额',
    final_amount DECIMAL(12,2) NOT NULL COMMENT '实付金额',
    status ENUM('pending', 'paid', 'shipped', 'completed', 'cancelled') DEFAULT 'pending' COMMENT '订单状态',
    order_date DATE NOT NULL COMMENT '订单日期',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    INDEX idx_order_date (order_date),
    INDEX idx_status (status),
    INDEX idx_user_id (user_id)
) COMMENT '销售订单表';

-- 订单详情表
CREATE TABLE order_items (
    id INT PRIMARY KEY AUTO_INCREMENT,
    order_id INT NOT NULL COMMENT '订单ID',
    product_id INT NOT NULL COMMENT '商品ID',
    quantity INT NOT NULL COMMENT '购买数量',
    unit_price DECIMAL(10,2) NOT NULL COMMENT '单价',
    total_price DECIMAL(12,2) NOT NULL COMMENT '小计金额',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES sales_orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id),
    INDEX idx_order_id (order_id),
    INDEX idx_product_id (product_id)
) COMMENT '订单详情表';

-- 销售统计视图（日报表）
CREATE VIEW daily_sales_report AS
SELECT 
    DATE(order_date) as report_date,
    COUNT(DISTINCT id) as order_count,
    COUNT(DISTINCT user_id) as customer_count,
    SUM(final_amount) as total_revenue,
    AVG(final_amount) as avg_order_value,
    SUM(discount_amount) as total_discount
FROM sales_orders 
WHERE status IN ('paid', 'shipped', 'completed')
GROUP BY DATE(order_date)
ORDER BY report_date DESC;

-- 热销商品统计视图
CREATE VIEW hot_products_report AS
SELECT 
    p.id,
    p.name,
    p.category,
    p.price,
    SUM(oi.quantity) as total_sold,
    SUM(oi.total_price) as total_revenue,
    COUNT(DISTINCT oi.order_id) as order_count,
    AVG(oi.quantity) as avg_quantity_per_order
FROM products p
JOIN order_items oi ON p.id = oi.product_id
JOIN sales_orders so ON oi.order_id = so.id
WHERE so.status IN ('paid', 'shipped', 'completed')
GROUP BY p.id, p.name, p.category, p.price
ORDER BY total_sold DESC;
