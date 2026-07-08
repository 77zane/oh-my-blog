import { Hono } from 'hono'
import { prisma } from '../lib/prisma.js'
import { requireAuth } from '../middleware/session.js'
import fs from 'node:fs/promises'
import path from 'node:path'

export const uploadRoutes = new Hono()

// 上传目录
const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads'
// 文件大小限制（默认 5MB）
const MAX_FILE_SIZE = Number(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024
// 允许的图片类型
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
// 允许的扩展名
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp']

// 确保上传目录存在
async function ensureUploadDir() {
  await fs.mkdir(UPLOAD_DIR, { recursive: true })
}

// 生成唯一文件名
function generateFilename(originalName: string): string {
  const ext = path.extname(originalName).toLowerCase()
  const timestamp = Date.now()
  const random = Math.random().toString(36).slice(2, 8)
  return `${timestamp}-${random}${ext}`
}

// POST /api/upload - 上传图片（需登录）
uploadRoutes.post('/', requireAuth, async (c) => {
  await ensureUploadDir()

  // 解析 multipart/form-data
  const formData = await c.req.formData()
  const file = formData.get('file')

  if (!file || !(file instanceof File)) {
    return c.json({ success: false, message: '请选择文件' }, 400)
  }

  // 检查文件类型
  if (!ALLOWED_TYPES.includes(file.type)) {
    return c.json(
      { success: false, message: `不支持的文件类型: ${file.type}，仅允许 JPG/PNG/GIF/WebP` },
      400,
    )
  }

  // 检查文件扩展名
  const ext = path.extname(file.name).toLowerCase()
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return c.json({ success: false, message: `不支持的文件扩展名: ${ext}` }, 400)
  }

  // 检查文件大小
  if (file.size > MAX_FILE_SIZE) {
    const maxMB = Math.floor(MAX_FILE_SIZE / 1024 / 1024)
    return c.json({ success: false, message: `文件大小超过限制（最大 ${maxMB}MB）` }, 400)
  }

  if (file.size === 0) {
    return c.json({ success: false, message: '文件为空' }, 400)
  }

  // 生成文件名和路径
  const filename = generateFilename(file.name)
  const filePath = path.join(UPLOAD_DIR, filename)

  // 写入文件
  const buffer = Buffer.from(await file.arrayBuffer())
  await fs.writeFile(filePath, buffer)

  // 构建访问 URL
  // 部署到子路径时（BASE_PATH 非空），URL 需要带 BASE_PATH 前缀
  // 这样前端 markdown 中渲染 <img src="/blog/uploads/xxx.jpg"> 时浏览器请求正确路径
  const BASE_PATH = (process.env.BASE_PATH || '').replace(/\/$/, '')
  const url = `${BASE_PATH}/uploads/${filename}`

  // 存入数据库
  const image = await prisma.image.create({
    data: {
      filename,
      originalName: file.name,
      path: filePath,
      url,
      size: BigInt(file.size),
    },
  })

  return c.json({
    success: true,
    data: {
      id: image.id,
      filename: image.filename,
      originalName: image.originalName,
      url: image.url,
      size: Number(image.size),
      createdAt: image.createdAt.toISOString(),
    },
  })
})
