import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { logger } from 'hono/logger'
import { serveStatic } from '@hono/node-server/serve-static'
import fs from 'node:fs'
import path from 'node:path'
import { authRoutes } from './routes/auth.js'
import { categoryRoutes } from './routes/categories.js'
import { postRoutes } from './routes/posts.js'
import { uploadRoutes } from './routes/upload.js'
import { errorHandler } from './middleware/error.js'
import { notFoundHandler } from './middleware/notFound.js'

// 部署到子路径时设置 BASE_PATH（如 /blog）
// 应用所有路径都会挂到该前缀下，配合 nginx 的 location /blog/ 转发
// 必须以 / 开头，不能以 / 结尾（下面拼接时会加）
const BASE_PATH = (process.env.BASE_PATH || '').replace(/\/$/, '')

const app = new Hono()

app.use('*', logger())
app.use('*', errorHandler())

// 健康检查（用于容器健康检查和负载均衡）
// 注意：健康检查路径不挂 BASE_PATH，方便 Docker HEALTHCHECK 和负载均衡器探测
app.get('/health', (c) => c.json({ status: 'ok' }))

// 静态文件服务：让 /uploads 下的图片可公开访问
// 注意：serveStatic root 是文件系统路径，URL 路径需要去掉 BASE_PATH 前缀
//       否则 /blog/uploads/xxx.jpg 会被解析为 ./blog/uploads/xxx.jpg（找不到）
app.use(
  `${BASE_PATH}/uploads/*`,
  serveStatic({
    root: './',
    rewriteRequestPath: (p) => {
      if (BASE_PATH && p.startsWith(BASE_PATH)) {
        return p.slice(BASE_PATH.length) || '/'
      }
      return p
    },
  }),
)

app.route(`${BASE_PATH}/api`, authRoutes)
app.route(`${BASE_PATH}/api/categories`, categoryRoutes)
app.route(`${BASE_PATH}/api/posts`, postRoutes)
app.route(`${BASE_PATH}/api/upload`, uploadRoutes)

// 生产环境：serve 前端 SPA 静态文件
// 前端构建产物位于 packages/web/dist，通过 Docker 多阶段构建复制到容器内 ./public
const PUBLIC_DIR = process.env.PUBLIC_DIR || './public'
if (fs.existsSync(PUBLIC_DIR)) {
  // 尝试 serve 静态文件（/assets/*.js、/assets/*.css、favicon 等）
  // serveStatic 找不到文件时会调用 next()，继续到下面的 SPA fallback
  // 注意：serveStatic 的 root 是文件系统根，URL 路径需要去掉 BASE_PATH 前缀
  //       这里通过 rewriteRequestPath 把 /blog/assets/xxx 重写为 /assets/xxx
  app.get(
    `${BASE_PATH}/*`,
    serveStatic({
      root: PUBLIC_DIR,
      rewriteRequestPath: (p) => {
        // 去掉 BASE_PATH 前缀，让 serveStatic 能找到文件
        if (BASE_PATH && p.startsWith(BASE_PATH)) {
          return p.slice(BASE_PATH.length) || '/'
        }
        return p
      },
    }),
  )

  // SPA fallback：未匹配静态文件的 GET 请求返回 index.html
  // 让前端路由（/posts/xxx、/admin/login 等）由客户端路由处理
  app.get(`${BASE_PATH}/*`, (c) => {
    const indexPath = path.join(PUBLIC_DIR, 'index.html')
    if (fs.existsSync(indexPath)) {
      const html = fs.readFileSync(indexPath, 'utf-8')
      return c.html(html)
    }
    return c.json({ success: false, message: 'Not Found' }, 404)
  })
} else {
  // 开发环境：没有前端构建产物时，根路径返回 API 状态
  app.get(`${BASE_PATH}/`, (c) => {
    return c.json({
      success: true,
      message: 'oh-my-blog API is running',
      hint: '前端开发服务器请访问 http://localhost:5173',
      timestamp: new Date().toISOString(),
    })
  })
  app.notFound(notFoundHandler)
}

const port = Number(process.env.PORT) || 3000
serve({ fetch: app.fetch, port }, (info) => {
  console.log(`🚀 oh-my-blog running at http://localhost:${info.port}${BASE_PATH}`)
})

export default app

