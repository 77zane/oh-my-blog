import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { logger } from 'hono/logger'
import { serveStatic } from '@hono/node-server/serve-static'
import { authRoutes } from './routes/auth.js'
import { categoryRoutes } from './routes/categories.js'
import { postRoutes } from './routes/posts.js'
import { uploadRoutes } from './routes/upload.js'
import { errorHandler } from './middleware/error.js'
import { notFoundHandler } from './middleware/notFound.js'

const app = new Hono()

app.use('*', logger())
app.use('*', errorHandler())

app.get('/', (c) => {
  return c.json({
    success: true,
    message: 'oh-my-blog API is running',
    timestamp: new Date().toISOString(),
  })
})

// 静态文件服务：让 /uploads 下的图片可公开访问
app.use('/uploads/*', serveStatic({ root: './' }))

app.route('/api', authRoutes)
app.route('/api/categories', categoryRoutes)
app.route('/api/posts', postRoutes)
app.route('/api/upload', uploadRoutes)

app.notFound(notFoundHandler)

const port = Number(process.env.PORT) || 3000

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`🚀 API server running at http://localhost:${info.port}`)
})

export default app
