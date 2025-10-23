-- 库存管理系统数据库结构设计

-- 商品表
CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sku VARCHAR(50) UNIQUE NOT NULL,           -- 商品SKU
    name VARCHAR(200) NOT NULL,                -- 商品名称
    description TEXT,                          -- 商品描述
    category VARCHAR(100),                     -- 商品分类
    unit VARCHAR(20) DEFAULT '件',             -- 计量单位
    cost_price DECIMAL(10,2) DEFAULT 0,        -- 成本价
    sale_price DECIMAL(10,2) DEFAULT 0,        -- 销售价
    min_stock INTEGER DEFAULT 0,               -- 最小库存预警
    max_stock INTEGER DEFAULT 0,               -- 最大库存预警
    status VARCHAR(20) DEFAULT 'active',       -- 状态：active/inactive
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 库存表
CREATE TABLE IF NOT EXISTS inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,               -- 商品ID
    warehouse_code VARCHAR(50) DEFAULT 'DEFAULT', -- 仓库代码
    quantity INTEGER NOT NULL DEFAULT 0,       -- 当前库存数量
    reserved_quantity INTEGER DEFAULT 0,       -- 预留库存数量
    available_quantity INTEGER DEFAULT 0,      -- 可用库存数量
    last_sync_time DATETIME,                   -- 最后同步时间
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id),
    UNIQUE(product_id, warehouse_code)
);

-- 库存变动记录表
CREATE TABLE IF NOT EXISTS inventory_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,               -- 商品ID
    warehouse_code VARCHAR(50) DEFAULT 'DEFAULT', -- 仓库代码
    change_type VARCHAR(20) NOT NULL,          -- 变动类型：in/out/adjust/sync/stocktaking
    quantity_before INTEGER NOT NULL,          -- 变动前数量
    quantity_after INTEGER NOT NULL,           -- 变动后数量
    change_quantity INTEGER NOT NULL,          -- 变动数量
    reason VARCHAR(200),                       -- 变动原因
    reference_no VARCHAR(100),                 -- 参考单号
    operator VARCHAR(100),                     -- 操作人
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 盘点记录表
CREATE TABLE IF NOT EXISTS stocktaking (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    stocktaking_no VARCHAR(50) UNIQUE NOT NULL, -- 盘点单号
    title VARCHAR(200) NOT NULL,               -- 盘点标题
    warehouse_code VARCHAR(50) DEFAULT 'DEFAULT', -- 仓库代码
    type VARCHAR(20) DEFAULT 'full',           -- 盘点类型：full/partial
    status VARCHAR(20) DEFAULT 'planning',     -- 状态：planning/in_progress/completed/cancelled
    planned_date DATE,                         -- 计划盘点日期
    start_time DATETIME,                       -- 开始时间
    end_time DATETIME,                         -- 结束时间
    operator VARCHAR(100),                     -- 操作人
    notes TEXT,                                -- 备注
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 盘点明细表
CREATE TABLE IF NOT EXISTS stocktaking_details (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    stocktaking_id INTEGER NOT NULL,           -- 盘点ID
    product_id INTEGER NOT NULL,               -- 商品ID
    system_quantity INTEGER NOT NULL,          -- 系统库存数量
    actual_quantity INTEGER,                   -- 实际盘点数量
    difference_quantity INTEGER DEFAULT 0,     -- 差异数量
    status VARCHAR(20) DEFAULT 'pending',      -- 状态：pending/counted/confirmed
    notes TEXT,                                -- 备注
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (stocktaking_id) REFERENCES stocktaking(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 同步配置表
CREATE TABLE IF NOT EXISTS sync_config (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL,                -- 配置名称
    type VARCHAR(50) NOT NULL,                 -- 同步类型：auto/manual
    source_system VARCHAR(100),                -- 源系统
    sync_url VARCHAR(500),                     -- 同步URL
    sync_interval INTEGER DEFAULT 3600,        -- 同步间隔(秒)
    last_sync_time DATETIME,                   -- 最后同步时间
    status VARCHAR(20) DEFAULT 'active',       -- 状态：active/inactive
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_inventory_product_warehouse ON inventory(product_id, warehouse_code);
CREATE INDEX IF NOT EXISTS idx_inventory_logs_product ON inventory_logs(product_id);
CREATE INDEX IF NOT EXISTS idx_inventory_logs_created_at ON inventory_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_stocktaking_status ON stocktaking(status);
CREATE INDEX IF NOT EXISTS idx_stocktaking_details_stocktaking ON stocktaking_details(stocktaking_id);

-- 创建触发器：自动更新库存表的可用数量
CREATE TRIGGER IF NOT EXISTS update_available_quantity
AFTER UPDATE OF quantity, reserved_quantity ON inventory
BEGIN
    UPDATE inventory 
    SET available_quantity = NEW.quantity - NEW.reserved_quantity,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = NEW.id;
END;

-- 创建触发器：自动更新商品和库存的更新时间
CREATE TRIGGER IF NOT EXISTS update_products_timestamp
AFTER UPDATE ON products
BEGIN
    UPDATE products SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS update_inventory_timestamp
AFTER UPDATE ON inventory
BEGIN
    UPDATE inventory SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

