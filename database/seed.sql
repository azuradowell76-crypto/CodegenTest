-- 收银系统初始数据
-- 创建时间: 2024-10-23

-- 插入角色数据
INSERT OR IGNORE INTO roles (id, name, display_name, description) VALUES
(1, 'admin', '管理员', '系统管理员，拥有所有权限'),
(2, 'cashier', '收银员', '普通收银员，只能进行收银操作');

-- 插入权限数据
INSERT OR IGNORE INTO permissions (name, display_name, description, resource, action) VALUES
-- 用户管理权限
('user.create', '创建用户', '创建新用户账户', 'user', 'create'),
('user.read', '查看用户', '查看用户信息', 'user', 'read'),
('user.update', '更新用户', '更新用户信息', 'user', 'update'),
('user.delete', '删除用户', '删除用户账户', 'user', 'delete'),

-- 角色权限管理
('role.read', '查看角色', '查看角色信息', 'role', 'read'),
('role.manage', '管理角色权限', '分配和管理角色权限', 'role', 'manage'),

-- 商品管理权限
('product.create', '创建商品', '添加新商品', 'product', 'create'),
('product.read', '查看商品', '查看商品信息', 'product', 'read'),
('product.update', '更新商品', '更新商品信息', 'product', 'update'),
('product.delete', '删除商品', '删除商品', 'product', 'delete'),

-- 销售权限
('sale.create', '创建销售订单', '进行销售操作', 'sale', 'create'),
('sale.read', '查看销售记录', '查看销售订单和记录', 'sale', 'read'),
('sale.update', '更新销售订单', '修改销售订单', 'sale', 'update'),
('sale.delete', '删除销售订单', '删除销售订单', 'sale', 'delete'),

-- 库存管理权限
('stock.read', '查看库存', '查看库存信息', 'stock', 'read'),
('stock.update', '更新库存', '调整库存数量', 'stock', 'update'),

-- 报表权限
('report.sales', '销售报表', '查看销售统计报表', 'report', 'read'),
('report.stock', '库存报表', '查看库存统计报表', 'report', 'read'),
('report.financial', '财务报表', '查看财务统计报表', 'report', 'read'),

-- 系统管理权限
('system.config', '系统配置', '修改系统配置', 'system', 'config'),
('system.backup', '数据备份', '执行数据备份操作', 'system', 'backup'),
('system.restore', '数据恢复', '执行数据恢复操作', 'system', 'restore'),
('system.logs', '查看日志', '查看系统操作日志', 'system', 'logs');

-- 分配管理员权限（所有权限）
INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT 1, id FROM permissions;

-- 分配收银员权限（基本操作权限）
INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT 2, id FROM permissions WHERE name IN (
    'product.read',
    'sale.create',
    'sale.read',
    'stock.read'
);

-- 插入默认管理员用户（密码: admin123）
INSERT OR IGNORE INTO users (id, username, password_hash, full_name, email, role_id, is_active) VALUES
(1, 'admin', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/hBSJHd1Ne', '系统管理员', 'admin@cashier.com', 1, 1);

-- 插入示例收银员用户（密码: cashier123）
INSERT OR IGNORE INTO users (id, username, password_hash, full_name, email, role_id, is_active) VALUES
(2, 'cashier01', '$2a$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '收银员01', 'cashier01@cashier.com', 2, 1);

-- 插入商品分类
INSERT OR IGNORE INTO categories (id, name, description) VALUES
(1, '饮料', '各类饮料商品'),
(2, '零食', '休闲零食商品'),
(3, '日用品', '日常生活用品'),
(4, '文具', '办公文具用品');

-- 插入示例商品
INSERT OR IGNORE INTO products (code, name, description, category_id, price, cost, stock_quantity, min_stock, created_by) VALUES
('P001', '可口可乐 330ml', '经典可乐饮料', 1, 3.50, 2.50, 100, 10, 1),
('P002', '薯片 原味', '乐事薯片原味', 2, 8.50, 6.00, 50, 5, 1),
('P003', '牙刷', '软毛牙刷', 3, 12.00, 8.00, 30, 5, 1),
('P004', '圆珠笔', '蓝色圆珠笔', 4, 2.00, 1.20, 200, 20, 1),
('P005', '矿泉水 500ml', '纯净水', 1, 2.00, 1.50, 150, 20, 1),
('P006', '巧克力', '德芙巧克力', 2, 15.00, 10.00, 40, 5, 1),
('P007', '洗发水', '海飞丝洗发水', 3, 25.00, 18.00, 25, 3, 1),
('P008', '笔记本', 'A5笔记本', 4, 10.00, 7.00, 60, 10, 1);

-- 插入系统配置
INSERT OR IGNORE INTO system_configs (config_key, config_value, description, updated_by) VALUES
('system.name', '智能收银系统', '系统名称', 1),
('system.version', '1.0.0', '系统版本', 1),
('backup.auto_enabled', 'true', '是否启用自动备份', 1),
('backup.schedule', '0 2 * * *', '备份计划（每天凌晨2点）', 1),
('backup.retention_days', '30', '备份文件保留天数', 1),
('tax.rate', '0.13', '税率（13%）', 1),
('receipt.footer', '谢谢惠顾，欢迎再次光临！', '小票底部信息', 1);
