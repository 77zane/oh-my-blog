# 个人博客系统技术方案

## 1. 项目概述

本项目是一个面向开发者的**极客风格个人博客系统**，采用现代化技术栈和 TDD 开发流程，专注于提供优质的技术内容创作和阅读体验。

---

## 2. 技术栈选择

| 分类 | 技术 | 版本 | 选择理由 |
|:---|:---|:---|:---|
| **语言** | TypeScript | 5.x | 类型安全、现代JS特性、生态成熟 |
| **Monorepo** | pnpm workspace + turbo | latest | 轻量快速、构建优化、任务编排 |
| **前端框架** | React | 19.x | 生态丰富、社区活跃、性能优秀 |
| **后端框架** | Hono | 4.x | 高性能、TypeScript原生、API简洁 |
| **数据库** | PostgreSQL | 16.x | 关系型数据库、性能稳定、生态成熟 |
| **ORM** | Prisma | 6.x | 类型安全、自动迁移、开发者体验优秀 |
| **UI组件库** | shadcn/ui | latest | 高质量组件、Tailwind集成、可定制 |
| **样式方案** | Tailwind CSS | 3.x | 原子化CSS、开发效率高、响应式友好 |
| **测试框架** | Playwright | latest | 端到端测试、支持多浏览器、录制功能强大 |

---

## 3. 架构设计

### 3.1 三层架构

```
┌─────────────────────────────────────────────────────────┐
│  web 层（前端展示层）                                     │
│  • React + shadcn/ui + Tailwind CSS                     │
│  • 访客前端：文章列表、详情、分类页                        │
│  • 管理前端：登录、文章CRUD、分类管理                      │
├─────────────────────────────────────────────────────────┤
│  client 层（API 客户端层）                                │
│  • TypeScript 函数 + 类型定义                             │
│  • 封装所有 API 调用                                      │
│  • 提供类型安全的接口，支持集成测试                         │
├─────────────────────────────────────────────────────────┤
│  api 层（后端服务层）                                     │
│  • Hono + TypeScript + Prisma                            │
│  • 业务逻辑处理、数据库操作                                │
│  • RESTful API 设计                                      │
└─────────────────────────────────────────────────────────┘
```

### 3.2 Client 层的作用

| 场景 | 作用 |
|:---|:---|
| **集成测试** | 无需等待前端完成，直接调用 client 测试 API |
| **前端开发** | 自动获得类型提示，无需手写 fetch 和类型定义 |
| **代码复用** | 访客端和管理端共用同一套 API 调用逻辑 |

### 3.3 目录结构

```
oh-my-blog/
├── packages/
│   ├── api/                 # 后端服务
│   │   ├── src/
│   │   │   ├── controllers/ # API 控制器
│   │   │   ├── routes/      # 路由定义
│   │   │   ├── middleware/  # 中间件（认证等）
│   │   │   └── index.ts     # 应用入口
│   │   ├── prisma/          # Prisma 配置和迁移
│   │   └── package.json
│   ├── client/              # API 客户端
│   │   ├── src/
│   │   │   ├── posts.ts     # 文章相关 API 调用
│   │   │   ├── categories.ts # 分类相关 API 调用
│   │   │   ├── auth.ts      # 认证相关 API 调用
│   │   │   └── index.ts     # 导出所有 client 函数
│   │   └── package.json
│   └── web/                 # 前端应用
│       ├── src/
│       │   ├── components/  # 通用组件
│       │   ├── pages/       # 页面组件
│       │   │   ├── guest/   # 访客页面
│       │   │   └── admin/   # 管理页面
│       │   ├── lib/         # 工具函数
│       │   └── index.tsx    # 应用入口
│       └── package.json
├── turbo.json               # Turbo 配置
├── tsconfig.json            # 根级别 TypeScript 配置
└── pnpm-workspace.yaml      # pnpm workspace 配置
```

---

## 4. 功能需求

### 4.1 访客前端功能

| 功能模块 | 功能点 | 需求描述 |
|:---|:---|:---|
| **首页** | 文章列表 | 按发布时间倒序展示，显示标题、摘要、发布时间 |
| **文章详情** | 内容渲染 | Markdown 前端渲染，代码高亮 + 可复制 |
| **分类页** | 分类列表 | 展示所有分类及文章数量，点击查看分类下文章 |
| **主题切换** | 暗黑模式 | 跟随系统 + 手动切换，localStorage 持久化 |
| **响应式** | 多端适配 | 手机、平板、桌面端适配 |

### 4.2 管理前端功能

| 功能模块 | 功能点 | 需求描述 |
|:---|:---|:---|
| **认证** | 登录 | 账号密码登录，Session 管理 |
| **文章管理** | 列表展示 | 显示标题、分类、发布时间、状态（草稿/已发布） |
| | 新建文章 | Markdown 编辑器 + 实时预览，选择分类，自动/手动生成 slug |
| | 编辑文章 | 修改所有字段，支持草稿转发布、发布转草稿 |
| | 删除文章 | 软删除，标记删除时间 |
| **分类管理** | 列表展示 | 显示分类名称、文章数量 |
| | 新增分类 | 输入分类名称 |
| | 编辑分类 | 修改分类名称 |
| | 删除分类 | 允许删除，分类下文章变为无分类 |
| **图片上传** | 拖拽上传 | 支持拖拽或点击上传图片，自动插入 Markdown 语法 |

---

## 5. 数据库设计

### 5.1 表结构

#### 5.1.1 `users` 表（管理员用户）

| 字段名 | 类型 | 约束 | 说明 |
|:---|:---|:---|:---|
| `id` | `SERIAL` | `PRIMARY KEY` | 自增主键 |
| `username` | `VARCHAR(50)` | `UNIQUE NOT NULL` | 用户名 |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | 密码哈希值 |
| `created_at` | `TIMESTAMP` | `DEFAULT NOW()` | 创建时间 |
| `updated_at` | `TIMESTAMP` | `DEFAULT NOW()` | 更新时间 |

#### 5.1.2 `categories` 表（文章分类）

| 字段名 | 类型 | 约束 | 说明 |
|:---|:---|:---|:---|
| `id` | `SERIAL` | `PRIMARY KEY` | 自增主键 |
| `name` | `VARCHAR(100)` | `UNIQUE NOT NULL` | 分类名称 |
| `created_at` | `TIMESTAMP` | `DEFAULT NOW()` | 创建时间 |
| `updated_at` | `TIMESTAMP` | `DEFAULT NOW()` | 更新时间 |

#### 5.1.3 `posts` 表（文章）

| 字段名 | 类型 | 约束 | 说明 |
|:---|:---|:---|:---|
| `id` | `SERIAL` | `PRIMARY KEY` | 自增主键 |
| `title` | `VARCHAR(255)` | `NOT NULL` | 文章标题 |
| `content` | `TEXT` | `NOT NULL` | 文章内容（Markdown 格式） |
| `slug` | `VARCHAR(255)` | `UNIQUE NOT NULL` | URL 别名 |
| `category_id` | `INT` | `FOREIGN KEY REFERENCES categories(id)` | 所属分类 ID |
| `status` | `VARCHAR(20)` | `DEFAULT 'draft'` | 状态：draft / published |
| `created_at` | `TIMESTAMP` | `DEFAULT NOW()` | 创建时间 |
| `updated_at` | `TIMESTAMP` | `DEFAULT NOW()` | 更新时间 |
| `deleted_at` | `TIMESTAMP` | `NULL` | 删除时间（软删除） |

#### 5.1.4 `images` 表（图片存储）

| 字段名 | 类型 | 约束 | 说明 |
|:---|:---|:---|:---|
| `id` | `SERIAL` | `PRIMARY KEY` | 自增主键 |
| `filename` | `VARCHAR(255)` | `UNIQUE NOT NULL` | 文件名 |
| `original_name` | `VARCHAR(255)` | `NOT NULL` | 原始文件名 |
| `path` | `VARCHAR(500)` | `NOT NULL` | 存储路径 |
| `url` | `VARCHAR(500)` | `NOT NULL` | 访问 URL |
| `size` | `BIGINT` | `NOT NULL` | 文件大小（字节） |
| `created_at` | `TIMESTAMP` | `DEFAULT NOW()` | 创建时间 |

### 5.2 ER 图

```
users
  │
  └── 1 (管理员)
      │
      └── 管理 ───────────────────────────────────┐
                                                  │
posts ◄───────── 1:N ─────── categories           │
  │                    │                          │
  │  1:N               │ 1:N                      │
  └── images           │                          │
      │                │                          │
      │                └──────────────────────────┘
      └── 存储于服务器 public/uploads/
```

---

## 6. API 接口设计

### 6.1 认证接口

| 方法 | 路径 | 功能 | Controller |
|:---|:---|:---|:---|
| `POST` | `/api/login` | 用户登录 | `auth.controller.ts` |
| `POST` | `/api/logout` | 用户登出 | `auth.controller.ts` |
| `GET` | `/api/me` | 获取当前用户 | `auth.controller.ts` |

### 6.2 文章接口

| 方法 | 路径 | 功能 | Controller |
|:---|:---|:---|:---|
| `GET` | `/api/posts` | 获取文章列表 | `posts.controller.ts` |
| `GET` | `/api/posts/:slug` | 获取单篇文章 | `posts.controller.ts` |
| `POST` | `/api/posts` | 创建文章 | `posts.controller.ts` |
| `PUT` | `/api/posts/:id` | 更新文章 | `posts.controller.ts` |
| `DELETE` | `/api/posts/:id` | 删除文章（软删除） | `posts.controller.ts` |

### 6.3 分类接口

| 方法 | 路径 | 功能 | Controller |
|:---|:---|:---|:---|
| `GET` | `/api/categories` | 获取分类列表 | `categories.controller.ts` |
| `GET` | `/api/categories/:id` | 获取单分类 | `categories.controller.ts` |
| `POST` | `/api/categories` | 创建分类 | `categories.controller.ts` |
| `PUT` | `/api/categories/:id` | 更新分类 | `categories.controller.ts` |
| `DELETE` | `/api/categories/:id` | 删除分类 | `categories.controller.ts` |

### 6.4 图片接口

| 方法 | 路径 | 功能 | Controller |
|:---|:---|:---|:---|
| `POST` | `/api/upload` | 上传图片 | `upload.controller.ts` |

---

## 7. 开发流程

### 7.1 TDD 开发流程

```
┌─────────────────────────────────────────────────────────┐
│  1. 需求分析 → 编写测试用例                              │
│     • 在 client 层编写集成测试                            │
│     • 定义预期的 API 响应结构                            │
├─────────────────────────────────────────────────────────┤
│  2. 实现 API → 使测试通过                                │
│     • 在 api 层实现 Controller                          │
│     • 运行 client 层测试验证                            │
├─────────────────────────────────────────────────────────┤
│  3. 开发前端 → 调用 client 函数                          │
│     • 在 web 层实现 UI 组件                              │
│     • 直接使用 client 层函数，自动获得类型提示            │
├─────────────────────────────────────────────────────────┤
│  4. E2E 测试 → Playwright 端到端验证                     │
│     • 模拟真实用户操作                                  │
│     • 验证完整业务流程                                  │
└─────────────────────────────────────────────────────────┘
```

### 7.2 代码提交规范

采用 Conventional Commits 规范：

| 类型 | 说明 |
|:---|:---|
| `feat` | 新增功能 |
| `fix` | 修复 Bug |
| `docs` | 文档更新 |
| `style` | 代码风格 |
| `refactor` | 代码重构 |
| `test` | 测试相关 |
| `chore` | 构建/工具 |

---

## 8. UI 风格设计

### 8.1 极客技术风设计规范

#### 8.1.1 颜色方案

| 颜色 | 变量名 | 值 | 用途 |
|:---|:---|:---|:---|
| 主背景 | `--color-bg` | `#0f172a` | 页面主背景 |
| 卡片背景 | `--color-card` | `#1e293b` | 卡片、容器背景 |
| 边框 | `--color-border` | `#334155` | 分隔线、边框 |
| 主文本 | `--color-text` | `#f1f5f9` | 正文、标题 |
| 次要文本 | `--color-text-secondary` | `#94a3b8` | 辅助文字、占位符 |
| 强调色 | `--color-primary` | `#06b6d4` | 主按钮、链接、高亮 |
| 成功色 | `--color-success` | `#22c55e` | 成功状态、消息 |
| 警告色 | `--color-warning` | `#f59e0b` | 警告状态、提示 |
| 错误色 | `--color-error` | `#ef4444` | 错误状态、删除 |

#### 8.1.2 字体方案

| 用途 | 字体 | 大小 | 行高 |
|:---|:---|:---|:---|
| 正文 | `JetBrains Mono`, `Fira Code`, monospace | 16px | 1.75 |
| 标题 | `Inter`, system-ui, sans-serif | 24-32px | 1.25 |
| 代码块 | `JetBrains Mono`, `Fira Code`, monospace | 14px | 1.6 |

---

## 9. 安全考虑

| 安全点 | 措施 |
|:---|:---|
| **密码安全** | 使用 bcrypt 哈希存储，禁止明文 |
| **SQL 注入** | 使用 Prisma ORM，自动参数化查询 |
| **XSS 攻击** | 前端使用 React 自动转义，后端输出时进行 HTML 转义 |
| **文件上传** | 限制文件类型、大小，存储路径不暴露 |
| **Session 安全** | 设置 HttpOnly、Secure 标志，配置合理过期时间 |
| **权限控制** | 管理接口需要登录验证，禁止未授权访问 |
| **CORS 配置** | 限制允许的来源域名 |

---

## 附录：功能优先级

| 优先级 | 功能模块 |
|:---|:---|
| **P0** | 后端 API |
| **P0** | Client 层 |
| **P1** | 访客前端 |
| **P1** | 管理前端 |
| **P2** | E2E 测试 |
| **P2** | SEO 优化 |
| **P3** | 进阶功能 |

---

**文档版本**：v1.0  
**创建时间**：2026-07-08  
**最后更新**：2026-07-08