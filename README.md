# 智能收银系统

一个功能完整的收银系统，具备权限管理与数据备份功能。

## 🚀 项目特性

### 🔐 权限管理系统
- **管理员角色**：用户管理、系统配置、数据备份、查看所有数据
- **普通收银员角色**：基本收银操作、商品查询、销售记录
- 基于RBAC（基于角色的访问控制）的权限体系
- JWT令牌认证，安全可靠

### 💾 数据备份与恢复
- 手动备份和定时备份（每天凌晨2点自动备份）
- 支持数据库备份和JSON格式导出
- 备份历史管理和恢复点选择
- 自动清理过期备份文件（默认保留30天）
- 只有管理员可执行备份和恢复操作

### 💰 收银业务功能
- 商品管理：增删改查、分类管理、库存管理
- 销售管理：创建订单、库存扣减、销售统计
- 支持多种支付方式：现金、刷卡、移动支付
- 实时库存监控和低库存警告

### 📊 数据统计与报表
- 管理员仪表板：用户统计、商品统计、销售统计、备份统计
- 收银员工作台：个人销售数据、支付方式统计
- 支持按日期范围查询销售数据

## 🏗️ 技术架构

### 后端技术栈
- **Node.js + Express** - 服务器框架
- **SQLite** - 数据库（便于部署和备份）
- **JWT** - 身份认证
- **bcryptjs** - 密码加密
- **Winston** - 日志记录
- **node-cron** - 定时任务

### 前端技术栈
- **React 18** - 前端框架
- **Ant Design** - UI组件库
- **React Router** - 路由管理
- **Axios** - HTTP客户端

### 安全特性
- JWT令牌认证
- 密码加密存储
- 请求频率限制
- 输入验证和SQL注入防护
- 操作日志记录

## 📦 安装与运行

### 环境要求
- Node.js 16+
- npm 或 yarn

### 安装依赖
```bash
# 安装所有依赖（根目录、服务端、客户端）
npm run install-all

# 或者分别安装
npm install                    # 根目录依赖
cd server && npm install      # 服务端依赖
cd client && npm install      # 客户端依赖
```

### 配置环境变量
```bash
# 复制环境变量模板
cp server/.env.example server/.env

# 编辑环境变量（可选，默认配置即可运行）
nano server/.env
```

### 启动应用

#### 开发模式（推荐）
```bash
# 同时启动前后端服务
npm run dev
```

#### 生产模式
```bash
# 构建前端
npm run build

# 启动后端服务
npm start
```

### 访问应用
- 前端地址：http://localhost:3000
- 后端API：http://localhost:3001
- 健康检查：http://localhost:3001/api/health

## 👤 默认账户

系统预置了以下测试账户：

| 角色 | 用户名 | 密码 | 权限 |
|------|--------|------|------|
| 管理员 | admin | admin123 | 所有权限 |
| 收银员 | cashier01 | cashier123 | 基本收银权限 |

## 📁 项目结构

```
cashier-system/
├── client/                 # 前端React应用
│   ├── public/            # 静态资源
│   ├── src/
│   │   ├── components/    # React组件
│   │   ├── services/      # API服务
│   │   └── ...
│   └── package.json
├── server/                # 后端Node.js应用
│   ├── config/           # 数据库配置
│   ├── controllers/      # 控制器
│   ├── middleware/       # 中间件
│   ├── models/          # 数据模型
│   ├── routes/          # 路由
│   ├── services/        # 业务服务
│   ├── utils/           # 工具函数
│   └── app.js           # 应用入口
├── database/            # 数据库文件
│   ├── schema.sql       # 数据库结构
│   └── seed.sql         # 初始数据
└── package.json         # 项目配置
```

## 🔧 API接口

### 认证接口
- `POST /api/auth/login` - 用户登录
- `POST /api/auth/register` - 用户注册（仅管理员）
- `GET /api/auth/me` - 获取当前用户信息
- `PUT /api/auth/change-password` - 修改密码
- `POST /api/auth/logout` - 用户登出

### 用户管理接口
- `GET /api/users` - 获取用户列表
- `GET /api/users/:id` - 获取用户详情
- `PUT /api/users/:id` - 更新用户信息
- `DELETE /api/users/:id` - 删除用户

### 商品管理接口
- `GET /api/products` - 获取商品列表
- `POST /api/products` - 创建商品
- `GET /api/products/categories` - 获取商品分类

### 销售管理接口
- `GET /api/sales` - 获取销售订单列表
- `POST /api/sales` - 创建销售订单
- `GET /api/sales/stats` - 获取销售统计

### 备份管理接口
- `POST /api/backup/create` - 创建手动备份
- `POST /api/backup/export-json` - 创建JSON备份
- `GET /api/backup/list` - 获取备份列表
- `GET /api/backup/stats` - 获取备份统计
- `DELETE /api/backup/:id` - 删除备份

### 管理员接口
- `GET /api/admin/dashboard` - 获取管理员仪表板数据
- `GET /api/admin/logs` - 获取系统日志
- `GET /api/admin/alerts/low-stock` - 获取低库存警告

## 🛡️ 权限说明

### 管理员权限
- 用户管理：创建、查看、更新、删除用户
- 角色权限管理：分配和管理角色权限
- 商品管理：完整的商品CRUD操作
- 销售管理：查看所有销售数据和统计
- 系统管理：系统配置、数据备份、查看日志
- 报表查看：所有统计报表和数据分析

### 收银员权限
- 商品查看：查看商品信息和库存
- 销售操作：创建销售订单、处理支付
- 个人数据：查看自己的销售记录和统计
- 库存查看：查看商品库存状态

## 📝 开发说明

### 数据库初始化
系统启动时会自动：
1. 创建数据库表结构
2. 插入初始数据（角色、权限、默认用户等）
3. 建立索引优化查询性能

### 定时任务
- 每天凌晨2点自动执行数据备份
- 自动清理超过30天的旧备份文件
- 可通过环境变量配置备份计划

### 日志记录
- 所有用户操作都会记录审计日志
- 系统错误和异常会记录到错误日志
- 日志文件自动轮转，避免文件过大

### 安全措施
- 密码使用bcrypt加密存储
- JWT令牌有效期24小时
- API请求频率限制
- 输入验证防止SQL注入
- 敏感操作需要权限验证

## 🤝 贡献指南

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情

## 🆘 常见问题

### Q: 忘记管理员密码怎么办？
A: 可以直接修改数据库中的密码哈希，或者删除数据库文件重新初始化。

### Q: 如何修改备份计划？
A: 修改 `.env` 文件中的 `BACKUP_SCHEDULE` 变量，使用cron表达式格式。

### Q: 如何扩展权限系统？
A: 在 `database/seed.sql` 中添加新的权限，然后在相应的路由中使用 `requirePermission` 中间件。

### Q: 数据库文件在哪里？
A: 默认位置是 `server/database/cashier.db`，可通过环境变量 `DB_PATH` 修改。

## 📞 技术支持

如有问题或建议，请通过以下方式联系：
- 创建 GitHub Issue
- 发送邮件至项目维护者

---

**开发团队：Codegen AI** 🤖
