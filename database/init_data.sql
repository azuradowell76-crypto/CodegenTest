-- 初始化数据

-- 插入默认管理员用户 (密码: admin123)
INSERT OR IGNORE INTO users (username, password, role, name) VALUES 
('admin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', '系统管理员'),
('cashier1', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'cashier', '收银员1');

-- 插入商品分类
INSERT OR IGNORE INTO categories (name, description) VALUES 
('食品饮料', '各类食品和饮料'),
('日用百货', '日常生活用品'),
('烟酒茶叶', '烟草、酒类、茶叶'),
('文具用品', '办公文具用品'),
('清洁用品', '清洁护理用品'),
('个人护理', '个人卫生护理用品');

-- 插入示例商品
INSERT OR IGNORE INTO products (barcode, name, category_id, purchase_price, selling_price, stock_quantity, min_stock, unit) VALUES 
('6901028089296', '可口可乐 330ml', 1, 2.50, 3.50, 100, 20, '瓶'),
('6901028089302', '雪碧 330ml', 1, 2.50, 3.50, 80, 20, '瓶'),
('6902083891234', '康师傅红烧牛肉面', 1, 3.20, 4.50, 50, 10, '包'),
('6901234567890', '中华牙膏 120g', 6, 8.50, 12.00, 30, 5, '支'),
('6901234567891', '洗洁精 500ml', 5, 4.20, 6.50, 25, 5, '瓶'),
('6901234567892', '抽纸 3层200抽', 2, 6.80, 9.50, 40, 10, '包'),
('6901234567893', '圆珠笔 蓝色', 4, 1.20, 2.00, 100, 20, '支'),
('6901234567894', 'A4复印纸 500张', 4, 18.50, 25.00, 15, 3, '包');

-- 插入供应商
INSERT OR IGNORE INTO suppliers (name, contact_person, phone, address) VALUES 
('可口可乐公司', '张经理', '13800138001', '北京市朝阳区可口可乐大厦'),
('康师傅食品', '李经理', '13800138002', '天津市康师傅工业园'),
('宝洁公司', '王经理', '13800138003', '广州市天河区宝洁大厦'),
('晨光文具', '赵经理', '13800138004', '上海市松江区晨光工业园');

-- 插入系统配置
INSERT OR IGNORE INTO system_config (config_key, config_value, description) VALUES 
('store_name', '便民超市', '商店名称'),
('store_address', '北京市朝阳区XX街道XX号', '商店地址'),
('store_phone', '010-12345678', '商店电话'),
('tax_rate', '0.13', '税率'),
('receipt_footer', '谢谢惠顾，欢迎再次光临！', '小票底部信息'),
('low_stock_alert', '1', '低库存提醒开关 (1开启 0关闭)'),
('auto_print_receipt', '1', '自动打印小票 (1开启 0关闭)');
