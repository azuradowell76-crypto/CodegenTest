# 销售报表统计系统

一个功能完整的销售数据统计分析系统，提供日、周、月销售报表及热销商品等统计分析功能。

## 🚀 功能特性

### 📊 核心功能
- **销售概览** - 今日、昨日、本月销售数据概览
- **日销售报表** - 按日期范围查询销售数据
- **周销售报表** - 按周统计销售趋势
- **月销售报表** - 按月统计销售数据
- **热销商品统计** - 商品销量排行和利润分析
- **商品分类统计** - 按分类统计销售数据
- **销售趋势分析** - 可视化销售趋势图表

### 🎨 界面特性
- **响应式设计** - 支持桌面端和移动端
- **现代化UI** - 基于Element UI的美观界面
- **数据可视化** - 使用ECharts展示图表
- **实时数据** - 支持数据实时刷新
- **数据导出** - 支持Excel格式导出

## 🏗️ 技术架构

### 前端技术栈
- **Vue.js 2.6** - 渐进式JavaScript框架
- **Element UI** - 基于Vue的组件库
- **ECharts 5.4** - 数据可视化图表库
- **Axios** - HTTP客户端

### 后端技术栈
- **Node.js** - JavaScript运行环境
- **Express.js** - Web应用框架
- **MySQL** - 关系型数据库
- **mysql2** - MySQL数据库驱动
- **XLSX** - Excel文件处理

### 部署技术
- **Docker** - 容器化部署
- **Docker Compose** - 多容器编排
- **Nginx** - 反向代理服务器

## 📁 项目结构

```
├── backend/                 # 后端代码
│   ├── app.js              # 主应用文件
│   ├── package.json        # 依赖配置
│   ├── routes/             # 路由模块
│   │   └── reports.js      # 报表API路由
│   ├── services/           # 业务服务
│   │   └── reportService.js # 报表服务
│   ├── models/             # 数据模型
│   │   └── database.js     # 数据库连接
│   └── utils/              # 工具函数
├── frontend/               # 前端代码
│   ├── index.html          # 主页面
│   ├── css/                # 样式文件
│   │   └── style.css       # 主样式
│   ├── js/                 # JavaScript文件
│   │   └── app.js          # 主应用逻辑
│   └── components/         # 组件目录
├── database/               # 数据库脚本
│   ├── schema.sql          # 数据库结构
│   └── seed_data.sql       # 测试数据
├── docker-compose.yml      # Docker编排配置
└── README.md              # 项目文档
```

## 🚀 快速开始

### 方式一：Docker部署（推荐）

1. **克隆项目**
```bash
git clone <repository-url>
cd CodegenTest
```

2. **启动服务**
```bash
docker-compose up -d
```

3. **访问应用**
- 前端界面：http://localhost
- API服务：http://localhost:3000
- 健康检查：http://localhost:3000/api/health

### 方式二：本地开发

1. **环境要求**
- Node.js 16+
- MySQL 8.0+

2. **数据库设置**
```bash
# 创建数据库
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed_data.sql
```

3. **后端启动**
```bash
cd backend
npm install
cp .env.example .env
# 编辑 .env 文件配置数据库连接
npm start
```

4. **前端访问**
```bash
# 直接打开 index.html 或通过后端访问
open http://localhost:3000
```

## 📊 API接口

### 报表接口
- `GET /api/reports/overview` - 获取销售概览
- `GET /api/reports/daily` - 获取日销售报表
- `GET /api/reports/weekly` - 获取周销售报表
- `GET /api/reports/monthly` - 获取月销售报表
- `GET /api/reports/hot-products` - 获取热销商品统计
- `GET /api/reports/category` - 获取商品分类统计
- `GET /api/reports/trend` - 获取销售趋势数据

### 导出接口
- `GET /api/reports/export/daily` - 导出日销售报表
- `GET /api/reports/export/hot-products` - 导出热销商品报表

### 系统接口
- `GET /api/health` - 健康检查

## 🗄️ 数据库设计

### 核心表结构
- **products** - 商品信息表
- **users** - 用户信息表
- **sales_orders** - 销售订单表
- **order_items** - 订单详情表

### 统计视图
- **daily_sales_report** - 日销售统计视图
- **hot_products_report** - 热销商品统计视图

## 🔧 配置说明

### 环境变量
```bash
# 服务器配置
PORT=3000
NODE_ENV=development

# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=sales_report
```

## 📈 功能截图

### 销售概览
- 今日、昨日、本月销售数据卡片展示
- 销售趋势图表可视化

### 报表功能
- 支持日期范围筛选
- 数据表格展示
- Excel导出功能

### 热销商品
- 商品销量排行
- 利润率分析
- 多维度统计

## 🤝 贡献指南

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

## 📝 更新日志

### v1.0.0 (2024-10-23)
- ✨ 初始版本发布
- 📊 完整的报表统计功能
- 🎨 现代化UI界面
- 🐳 Docker容器化部署
- 📱 响应式设计支持

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情

## 🙋‍♂️ 支持

如有问题或建议，请提交 [Issue](../../issues) 或联系开发团队。

---

**开发团队：Codegen AI** 🤖
