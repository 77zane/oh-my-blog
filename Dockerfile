# ============================================
# 多阶段构建：构建前端 + 后端 → 运行
# ============================================

# Stage 1: 基础镜像，安装依赖
# node:22-slim 满足 pnpm 11 对 Node >= 22.13 的要求
FROM node:22-slim AS deps
WORKDIR /app

# 复制 pnpm 配置和 lockfile
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/api/package.json ./packages/api/
COPY packages/client/package.json ./packages/client/
COPY packages/web/package.json ./packages/web/

# 安装 pnpm（版本与 package.json 的 packageManager 字段保持一致）
# HTTP_PROXY / HTTPS_PROXY 由 docker-compose build args 传入（用于服务器代理）
RUN corepack enable && corepack prepare pnpm@11.10.0 --activate \
  && pnpm install --frozen-lockfile

# ============================================
# Stage 2: 构建前端和后端
FROM deps AS builder
WORKDIR /app

# 复制所有源代码
COPY tsconfig.json turbo.json ./
COPY packages/api/ ./packages/api/
COPY packages/client/ ./packages/client/
COPY packages/web/ ./packages/web/

# 生成 Prisma 客户端
RUN pnpm --filter @oh-my-blog/api prisma generate

# 构建前端：传入 VITE_BASE_PATH 让 Vite 生成 /blog/ 前缀的静态资源路径
# 后端运行时也用 BASE_PATH=/blog，配合 nginx 的 location /blog/ 转发
ARG VITE_BASE_PATH=/
ENV VITE_BASE_PATH=$VITE_BASE_PATH

# 构建前端（输出到 packages/web/dist）和后端（输出到 packages/api/dist）
RUN pnpm --filter @oh-my-blog/web build
RUN pnpm --filter @oh-my-blog/api build

# ============================================
# Stage 3: 生产镜像（最小化）
FROM node:22-slim AS runner
WORKDIR /app

# 安装 openssl（Prisma 运行时需要），ca-certificates 用于 https 请求
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

# 安装 pnpm（生产镜像也需要，用于 workspace 依赖解析 + prisma/tsx 运行 seed）
RUN corepack enable && corepack prepare pnpm@11.10.0 --activate

# 复制 package.json 和 lockfile
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/api/package.json ./packages/api/
COPY packages/client/package.json ./packages/client/

# 安装全部依赖（包含 prisma CLI 和 tsx，用于 migrate + seed）
RUN pnpm install --frozen-lockfile

# 复制构建产物
COPY --from=builder /app/packages/api/dist ./packages/api/dist
COPY --from=builder /app/packages/api/prisma ./packages/api/prisma
COPY --from=builder /app/packages/web/dist ./packages/api/public

# 复制启动脚本
COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

# 创建上传目录
RUN mkdir -p /app/uploads

# 环境变量默认值
ENV NODE_ENV=production
ENV PORT=3000
ENV PUBLIC_DIR=./packages/api/public
ENV UPLOAD_DIR=/app/uploads
ENV DATABASE_URL="postgresql://postgres:postgres@localhost:5432/oh_my_blog?schema=public"

EXPOSE 3000

# 健康检查
HEALTHCHECK --interval=30s --timeout=3s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://localhost:'+(process.env.PORT||3000)+'/health').then(r=>r.ok?process.exit(0):process.exit(1)).catch(()=>process.exit(1))"

# 启动命令：先 migrate + seed，再启动应用
ENTRYPOINT ["/docker-entrypoint.sh"]
