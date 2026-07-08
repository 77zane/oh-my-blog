#!/bin/sh
set -e

echo "==> [1/4] 生成 Prisma 客户端..."
pnpm --filter @oh-my-blog/api prisma generate

echo "==> [2/4] 执行数据库迁移..."
pnpm --filter @oh-my-blog/api prisma migrate deploy

echo "==> [3/4] 执行 seed..."
node packages/api/dist/seed.js || echo "警告: seed 失败（可能数据已存在），继续启动"

echo "==> [4/4] 启动应用..."
exec node packages/api/dist/index.js
