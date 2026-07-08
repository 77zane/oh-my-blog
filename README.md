# oh-my-blog

一个面向开发者的极客风格个人博客系统，采用 TypeScript 全栈 + Monorepo 架构，TDD 驱动开发。

## 技术栈

| 分类 | 技术 |
|:---|:---|
| 语言 | TypeScript 5.x |
| Monorepo | pnpm workspace + turbo |
| 前端 | React 19 + Vite + Tailwind CSS |
| 后端 | Hono + Prisma |
| 数据库 | PostgreSQL 16 |
| E2E 测试 | Playwright |
| 单元/集成测试 | Vitest |

## 架构

三层结构，职责清晰：

```
packages/
├── api/      # 后端服务（Hono + Prisma）
├── client/   # API 客户端（类型安全的 HTTP 调用封装）
├── web/      # 前端应用（React + Vite）
└── e2e/      # 端到端测试（Playwright）
```

**client 层的作用**：封装所有 API 调用，前后端共用。支持独立集成测试，无需等待前端完成。

## 功能

### 访客端
- 首页文章列表（摘要、阅读时间、分类标签）
- 文章详情页（Markdown 渲染、代码高亮、复制按钮）
- 分类列表 / 分类详情
- 暗黑/明亮主题切换（跟随系统 + 手动切换，localStorage 持久化）
- 响应式布局

### 管理端
- 登录 / 登出（Session 认证）
- 文章管理（列表、状态筛选、新建、编辑、软删除）
- Markdown 编辑器（实时预览、图片粘贴上传）
- 分类管理（增删改查）
- 文章支持草稿/已发布两种状态

## 快速开始

### 环境要求

- Node.js >= 18
- pnpm >= 9
- PostgreSQL（或使用 Docker）

### 安装

```bash
# 克隆仓库
git clone <repo-url>
cd oh-my-blog

# 安装依赖
pnpm install

# 复制环境变量
cp .env.example .env
# 编辑 .env，设置数据库连接和 SESSION_SECRET

# 启动数据库（可选，如果已有本地 PostgreSQL 可跳过）
docker compose up -d

# 生成 Prisma 客户端 + 数据库迁移 + 初始数据
pnpm db:generate
pnpm db:migrate
pnpm --filter @oh-my-blog/api seed
```

### 开发

```bash
# 同时启动 API 和 Web（API: 3001, Web: 5173）
pnpm dev

# 单独启动
pnpm --filter @oh-my-blog/api dev      # 仅 API
pnpm --filter @oh-my-blog/web dev      # 仅 Web
```

访问：
- 访客端：http://localhost:5173
- 管理端：http://localhost:5173/admin/login
- API：http://localhost:3001

### 测试

```bash
# 集成测试（需先启动 API 和数据库）
pnpm --filter @oh-my-blog/client test

# E2E 测试（自动启动 API 和 Web）
pnpm e2e

# E2E 测试（带界面）
pnpm --filter @oh-my-blog/e2e test:headed
```

## 默认账号

首次 `seed` 后会创建管理员账号。**请登录后立即修改密码**（目前需通过数据库操作，后续会支持 UI 修改）。

## 构建

```bash
# 构建所有包
pnpm build

# 单独构建
pnpm --filter @oh-my-blog/api build    # 输出到 packages/api/dist
pnpm --filter @oh-my-blog/web build     # 输出到 packages/web/dist
```

## 项目结构

```
oh-my-blog/
├── packages/
│   ├── api/                  # Hono 后端
│   │   ├── prisma/
│   │   │   ├── schema.prisma       # 数据模型
│   │   │   └── seed.ts              # 初始数据
│   │   ├── src/
│   │   │   ├── routes/              # API 路由
│   │   │   ├── middleware/          # 中间件（session、错误处理）
│   │   │   └── lib/                 # 工具（prisma、auth）
│   │   └── uploads/                 # 图片上传目录
│   ├── client/               # API 客户端
│   │   ├── src/
│   │   └── tests/                   # 集成测试
│   ├── web/                  # React 前端
│   │   └── src/
│   │       ├── components/          # 通用组件
│   │       ├── layouts/             # 布局
│   │       └── pages/                # 页面
│   │           ├── guest/            # 访客页
│   │           └── admin/           # 管理页
│   └── e2e/                  # Playwright E2E 测试
├── docker-compose.yml        # PostgreSQL 容器
├── .env.example
└── turbo.json                # turbo 任务编排
```

## 关键设计

- **文章 URL 用 slug**（人类可读），不用数据库 ID
- **文章删除是软删除**（标记 deletedAt，不物理删除）
- **删除分类时，文章的 categoryId 自动设为 null**（变成未分类）
- **Session 存在 Cookie 中**（HttpOnly，生产环境启用 Secure）
- **图片上传到本地** `packages/api/uploads/`，通过 `/uploads` 静态服务访问

## 测试原则

- 集成测试通过 client 层验证 API，**不写薄测试**
- **禁止为了通过测试而修改测试**（测试是规格，实现要适配测试）
- E2E 测试覆盖访客和管理员核心流程

## License

MIT
