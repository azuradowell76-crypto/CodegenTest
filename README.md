# 库存管理系统

一个功能完整的库存管理系统，支持库存自动同步、手动调整、盘点等核心功能。

## 🚀 功能特性

### 📊 仪表盘
- 库存统计概览
- 实时预警信息
- 最近活动记录
- 分类统计分析

### 📦 库存管理
- 库存查询和搜索
- 多仓库支持
- 库存状态监控
- 预警阈值设置

### 🔄 库存调整
- **入库调整** - 支持商品入库操作
- **出库调整** - 支持商品出库操作  
- **库存调拨** - 支持仓库间调拨
- **批量调整** - 支持批量库存操作
- **操作日志** - 完整的变动记录

### 📋 库存盘点
- **盘点计划** - 创建全盘/抽盘计划
- **盘点执行** - 实时录入盘点数据
- **差异分析** - 自动计算盘点差异
- **结果确认** - 盘点结果应用到库存

### 🔄 自动同步
- **定时同步** - 支持多种同步间隔
- **实时同步** - 支持实时数据同步
- **多源同步** - 支持ERP、API、文件等数据源
- **同步监控** - 同步状态和日志监控

## 🛠️ 技术栈

- **后端**: Node.js + Express
- **数据库**: SQLite (开发) / MySQL (生产)
- **前端**: HTML5 + CSS3 + JavaScript (原生)
- **特性**: RESTful API、响应式设计、实时数据更新

## 📁 项目结构

```
├── server/                 # 后端代码
│   ├── controllers/        # 控制器
│   ├── routes/            # 路由
│   ├── models/            # 数据模型
│   ├── services/          # 业务服务
│   ├── middleware/        # 中间件
│   └── app.js            # 应用入口
├── client/                # 前端代码
│   ├── css/              # 样式文件
│   ├── js/               # JavaScript文件
│   └── index.html        # 主页面
├── database/             # 数据库相关
│   ├── schema.sql        # 数据库结构
│   └── init.js          # 初始化脚本
├── config/               # 配置文件
├── tests/                # 测试文件
└── package.json          # 项目配置
```

## 🚀 快速开始

### 1. 安装依赖
```bash
npm install
```

### 2. 初始化数据库
```bash
npm run init-db
```

### 3. 启动服务
```bash
# 开发模式
npm run dev

# 生产模式
npm start
```

### 4. 访问系统
打开浏览器访问: http://localhost:3000

## 📚 API 文档

### 库存管理 API
- `GET /api/inventory` - 获取库存列表
- `GET /api/inventory/:id` - 获取库存详情
- `GET /api/inventory/stats` - 获取库存统计
- `GET /api/inventory/alerts` - 获取库存预警
- `POST /api/inventory` - 创建库存记录
- `PUT /api/inventory/:id` - 更新库存信息
- `DELETE /api/inventory/:id` - 删除库存记录

### 库存调整 API
- `POST /api/adjustment/in` - 入库调整
- `POST /api/adjustment/out` - 出库调整
- `POST /api/adjustment/transfer` - 库存调拨
- `POST /api/adjustment/batch` - 批量调整
- `GET /api/adjustment/logs` - 获取调整记录

### 库存盘点 API
- `GET /api/stocktaking` - 获取盘点列表
- `GET /api/stocktaking/:id` - 获取盘点详情
- `GET /api/stocktaking/:id/report` - 获取盘点报告
- `POST /api/stocktaking` - 创建盘点计划
- `POST /api/stocktaking/:id/start` - 开始盘点
- `PUT /api/stocktaking/:id/items/:item_id` - 录入盘点数据
- `POST /api/stocktaking/:id/complete` - 完成盘点
- `POST /api/stocktaking/:id/cancel` - 取消盘点

### 系统 API
- `GET /api/health` - 健康检查
- `GET /api/docs` - API文档

## 🗄️ 数据库设计

### 核心表结构
- **products** - 商品表
- **inventory** - 库存表
- **inventory_logs** - 库存变动记录表
- **stocktaking** - 盘点记录表
- **stocktaking_details** - 盘点明细表
- **sync_config** - 同步配置表

## 🔧 配置说明

### 环境变量
```bash
PORT=3000                    # 服务端口
NODE_ENV=development         # 运行环境
DB_HOST=localhost           # 数据库主机
DB_PORT=3306               # 数据库端口
DB_USER=root               # 数据库用户
DB_PASSWORD=               # 数据库密码
DB_NAME=inventory_management # 数据库名称
```

## 🧪 测试

```bash
# 运行测试
npm test

# 运行API测试
npm run test:api
```

## 📝 开发说明

### 添加新功能
1. 在 `server/controllers/` 中添加控制器
2. 在 `server/routes/` 中添加路由
3. 在 `client/js/` 中添加前端逻辑
4. 更新数据库结构（如需要）

### 代码规范
- 使用 ES6+ 语法
- 遵循 RESTful API 设计
- 添加适当的错误处理
- 编写必要的注释

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License

---

**开发者**: Codegen AI  
**版本**: 1.0.0  
**最后更新**: 2024年10月
