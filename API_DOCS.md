# 销售报表统计系统 API 文档

## 基础信息

- **Base URL**: `http://localhost:3000/api`
- **Content-Type**: `application/json`
- **响应格式**: JSON

## 通用响应格式

### 成功响应
```json
{
    "status": "success",
    "data": {},
    "message": "操作成功"
}
```

### 错误响应
```json
{
    "status": "error",
    "message": "错误信息",
    "error": "详细错误描述"
}
```

## API 接口列表

### 1. 健康检查

**接口**: `GET /health`

**描述**: 检查API服务状态

**响应示例**:
```json
{
    "status": "success",
    "message": "销售报表统计模块API服务运行正常",
    "timestamp": "2024-10-23T04:56:05.123Z",
    "version": "1.0.0"
}
```

---

### 2. 获取销售概览

**接口**: `GET /reports/overview`

**描述**: 获取今日、昨日、本月销售数据概览

**响应示例**:
```json
{
    "status": "success",
    "data": {
        "today": {
            "today_revenue": 18597.00,
            "today_orders": 3,
            "today_customers": 3
        },
        "yesterday": {
            "yesterday_revenue": 21446.00,
            "yesterday_orders": 4,
            "yesterday_customers": 4
        },
        "thisMonth": {
            "month_revenue": 63940.00,
            "month_orders": 11,
            "month_customers": 10
        }
    },
    "message": "销售概览数据获取成功"
}
```

---

### 3. 获取日销售报表

**接口**: `GET /reports/daily`

**描述**: 获取指定日期范围的日销售报表

**查询参数**:
- `startDate` (可选): 开始日期，格式 YYYY-MM-DD，默认为7天前
- `endDate` (可选): 结束日期，格式 YYYY-MM-DD，默认为今天

**请求示例**:
```
GET /reports/daily?startDate=2024-10-20&endDate=2024-10-23
```

**响应示例**:
```json
{
    "status": "success",
    "data": [
        {
            "report_date": "2024-10-23",
            "order_count": 3,
            "customer_count": 3,
            "total_revenue": 18597.00,
            "avg_order_value": 6199.00,
            "total_discount": 300.00
        },
        {
            "report_date": "2024-10-22",
            "order_count": 4,
            "customer_count": 4,
            "total_revenue": 21446.00,
            "avg_order_value": 5361.50,
            "total_discount": 950.00
        }
    ],
    "params": {
        "startDate": "2024-10-20",
        "endDate": "2024-10-23"
    },
    "message": "日销售报表获取成功"
}
```

---

### 4. 获取周销售报表

**接口**: `GET /reports/weekly`

**描述**: 获取最近几周的销售报表

**查询参数**:
- `weeks` (可选): 查询周数，默认为4周

**请求示例**:
```
GET /reports/weekly?weeks=4
```

**响应示例**:
```json
{
    "status": "success",
    "data": [
        {
            "week_key": "202443",
            "week_label": "2024年第43周",
            "week_start": "2024-10-21",
            "week_end": "2024-10-23",
            "order_count": 7,
            "customer_count": 7,
            "total_revenue": 40043.00,
            "avg_order_value": 5720.43,
            "total_discount": 1250.00
        }
    ],
    "params": {
        "weeks": 4
    },
    "message": "周销售报表获取成功"
}
```

---

### 5. 获取月销售报表

**接口**: `GET /reports/monthly`

**描述**: 获取最近几个月的销售报表

**查询参数**:
- `months` (可选): 查询月数，默认为6个月

**请求示例**:
```
GET /reports/monthly?months=6
```

**响应示例**:
```json
{
    "status": "success",
    "data": [
        {
            "month_key": "2024-10",
            "month_label": "2024年10月",
            "order_count": 11,
            "customer_count": 10,
            "total_revenue": 63940.00,
            "avg_order_value": 5812.73,
            "total_discount": 1950.00
        }
    ],
    "params": {
        "months": 6
    },
    "message": "月销售报表获取成功"
}
```

---

### 6. 获取热销商品统计

**接口**: `GET /reports/hot-products`

**描述**: 获取热销商品排行和统计数据

**查询参数**:
- `limit` (可选): 返回商品数量，默认为10
- `days` (可选): 统计天数，默认为30天

**请求示例**:
```
GET /reports/hot-products?limit=10&days=30
```

**响应示例**:
```json
{
    "status": "success",
    "data": [
        {
            "id": 1,
            "name": "iPhone 15 Pro",
            "category": "手机",
            "price": 7999.00,
            "total_sold": 2,
            "total_revenue": 15998.00,
            "order_count": 2,
            "avg_quantity_per_order": 1.00,
            "total_profit": 4998.00,
            "profit_margin": 31.25
        }
    ],
    "params": {
        "limit": 10,
        "days": 30
    },
    "message": "热销商品统计获取成功"
}
```

---

### 7. 获取商品分类统计

**接口**: `GET /reports/category`

**描述**: 获取商品分类销售统计

**查询参数**:
- `days` (可选): 统计天数，默认为30天

**请求示例**:
```
GET /reports/category?days=30
```

**响应示例**:
```json
{
    "status": "success",
    "data": [
        {
            "category": "手机",
            "product_count": 2,
            "total_sold": 3,
            "total_revenue": 23997.00,
            "order_count": 3,
            "avg_revenue_per_order": 7999.00
        },
        {
            "category": "笔记本",
            "product_count": 2,
            "total_sold": 2,
            "total_revenue": 26997.00,
            "order_count": 2,
            "avg_revenue_per_order": 13498.50
        }
    ],
    "params": {
        "days": 30
    },
    "message": "商品分类销售统计获取成功"
}
```

---

### 8. 获取销售趋势

**接口**: `GET /reports/trend`

**描述**: 获取销售趋势数据

**查询参数**:
- `days` (可选): 统计天数，默认为30天

**请求示例**:
```
GET /reports/trend?days=30
```

**响应示例**:
```json
{
    "status": "success",
    "data": [
        {
            "date": "2024-10-21",
            "order_count": 4,
            "revenue": 13885.00,
            "customer_count": 4
        },
        {
            "date": "2024-10-22",
            "order_count": 4,
            "revenue": 21446.00,
            "customer_count": 4
        },
        {
            "date": "2024-10-23",
            "order_count": 3,
            "revenue": 18597.00,
            "customer_count": 3
        }
    ],
    "params": {
        "days": 30
    },
    "message": "销售趋势数据获取成功"
}
```

---

## 导出接口

### 9. 导出日销售报表

**接口**: `GET /reports/export/daily`

**描述**: 导出日销售报表为Excel文件

**查询参数**:
- `startDate` (可选): 开始日期，格式 YYYY-MM-DD
- `endDate` (可选): 结束日期，格式 YYYY-MM-DD

**请求示例**:
```
GET /reports/export/daily?startDate=2024-10-01&endDate=2024-10-31
```

**响应**: Excel文件下载

---

### 10. 导出热销商品报表

**接口**: `GET /reports/export/hot-products`

**描述**: 导出热销商品统计为Excel文件

**查询参数**:
- `limit` (可选): 返回商品数量，默认为50
- `days` (可选): 统计天数，默认为30天

**请求示例**:
```
GET /reports/export/hot-products?limit=50&days=30
```

**响应**: Excel文件下载

---

## 错误码说明

| 状态码 | 说明 |
|--------|------|
| 200 | 请求成功 |
| 400 | 请求参数错误 |
| 404 | 接口不存在 |
| 500 | 服务器内部错误 |

## 数据字段说明

### 销售数据字段
- `order_count`: 订单数量
- `customer_count`: 客户数量
- `total_revenue`: 总收入（元）
- `avg_order_value`: 平均订单价值（元）
- `total_discount`: 总折扣（元）

### 商品数据字段
- `total_sold`: 销售数量
- `total_profit`: 总利润（元）
- `profit_margin`: 利润率（%）
- `avg_quantity_per_order`: 平均每单数量

## 使用示例

### JavaScript (Axios)
```javascript
// 获取销售概览
const response = await axios.get('/api/reports/overview');
console.log(response.data);

// 获取日报表
const dailyReport = await axios.get('/api/reports/daily', {
    params: {
        startDate: '2024-10-01',
        endDate: '2024-10-31'
    }
});
```

### cURL
```bash
# 获取销售概览
curl -X GET "http://localhost:3000/api/reports/overview"

# 获取热销商品
curl -X GET "http://localhost:3000/api/reports/hot-products?limit=5&days=7"

# 导出日报表
curl -X GET "http://localhost:3000/api/reports/export/daily?startDate=2024-10-01&endDate=2024-10-31" \
     -o daily_report.xlsx
```

---

**更新时间**: 2024-10-23  
**版本**: v1.0.0
