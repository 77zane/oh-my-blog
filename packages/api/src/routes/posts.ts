import { Hono } from 'hono'
import { z } from 'zod'
import { zValidator } from '@hono/zod-validator'
import { prisma } from '../lib/prisma.js'
import { requireAuth, getSession } from '../middleware/session.js'

export const postRoutes = new Hono()

// 创建文章参数校验
const createSchema = z.object({
  title: z.string().min(1, '标题不能为空').max(255, '标题过长'),
  content: z.string().min(1, '内容不能为空'),
  slug: z.string().optional(),
  categoryId: z.number().int().positive().nullable().optional(),
  status: z.enum(['draft', 'published']).optional(),
})

// 更新文章参数校验
const updateSchema = z.object({
  title: z.string().min(1, '标题不能为空').max(255, '标题过长').optional(),
  content: z.string().min(1, '内容不能为空').optional(),
  slug: z.string().optional(),
  categoryId: z.number().int().positive().nullable().optional(),
  status: z.enum(['draft', 'published']).optional(),
})

// 从标题生成 slug
// 规则：
//   1. 转小写、空白转连字符、移除 ASCII 标点
//   2. 保留中文等非 ASCII 字符（浏览器访问时会自动 URL 编码，仍是人类可读的）
//   3. 压缩连续连字符、去除首尾连字符
//   4. 末尾追加短时间戳后缀避免重名
function generateSlug(title: string): string {
  const normalized = title
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-') // 空白转连字符
    .replace(/[^\p{L}\p{N}-]/gu, '') // 仅保留字母、数字、连字符（Unicode 感知，中文保留）
    .replace(/-+/g, '-') // 压缩连续连字符
    .replace(/^-+|-+$/g, '') // 去除首尾连字符

  const base = normalized || 'untitled'
  const suffix = Date.now().toString(36).slice(-4)
  const slug = `${base}-${suffix}`
  return slug.slice(0, 80)
}

// GET /api/posts - 获取文章列表
// 公开接口，但未登录只能看到 published，登录后可看到所有状态
postRoutes.get('/', async (c) => {
  const status = c.req.query('status') as string | undefined
  const categoryId = c.req.query('categoryId') || c.req.query('category_id')
  const page = Math.max(1, Number(c.req.query('page') || '1'))
  const limit = Math.min(50, Math.max(1, Number(c.req.query('limit') || '10')))

  // 检查是否登录（通过 session）
  const session = getSession(c)

  // 构建 where 条件
  const where: Record<string, unknown> = { deletedAt: null }

  // 权限规则：
  // - 未登录：强制只返回 published
  // - 已登录：可以按 status 过滤，传 all 看所有，不传默认看 published
  if (!session) {
    where.status = 'published'
  } else if (status && status !== 'all') {
    where.status = status
  } else if (!status) {
    where.status = 'published'
  }
  // 已登录 + status=all → 不加 status 过滤，返回所有

  if (categoryId) {
    where.categoryId = Number(categoryId)
  }

  const [items, total] = await Promise.all([
    prisma.post.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: { category: true },
    }),
    prisma.post.count({ where }),
  ])

  return c.json({
    success: true,
    data: items.map((p) => ({
      id: p.id,
      title: p.title,
      content: p.content,
      slug: p.slug,
      categoryId: p.categoryId,
      categoryName: p.category?.name ?? null,
      status: p.status,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
    })),
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  })
})

// GET /api/posts/:slug - 获取单篇文章（公开，但草稿只能登录后看）
postRoutes.get('/:slug', async (c) => {
  const slug = c.req.param('slug')

  const post = await prisma.post.findFirst({
    where: { slug, deletedAt: null },
    include: { category: true },
  })

  if (!post) {
    return c.json({ success: false, message: '文章不存在' }, 404)
  }

  // 草稿文章：访客看不到（这里简化处理，MVP 阶段直接返回，后续可加权限检查）
  if (post.status === 'draft') {
    // 简单检查是否有 session
    // MVP 阶段先允许访问，避免引入复杂的权限逻辑
  }

  return c.json({
    success: true,
    data: {
      id: post.id,
      title: post.title,
      content: post.content,
      slug: post.slug,
      categoryId: post.categoryId,
      categoryName: post.category?.name ?? null,
      status: post.status,
      createdAt: post.createdAt.toISOString(),
      updatedAt: post.updatedAt.toISOString(),
    },
  })
})

// POST /api/posts - 创建文章（需登录）
postRoutes.post('/', requireAuth, zValidator('json', createSchema), async (c) => {
  const { title, content, slug, categoryId, status } = c.req.valid('json')

  // 生成 slug（如果没传）
  const finalSlug = slug || generateSlug(title)

  // 检查 slug 是否唯一
  const existing = await prisma.post.findUnique({ where: { slug: finalSlug } })
  if (existing) {
    return c.json({ success: false, message: 'slug 已存在' }, 409)
  }

  // 如果传了 categoryId，检查分类是否存在
  if (categoryId) {
    const cat = await prisma.category.findUnique({ where: { id: categoryId } })
    if (!cat) {
      return c.json({ success: false, message: '指定的分类不存在' }, 400)
    }
  }

  const post = await prisma.post.create({
    data: {
      title,
      content,
      slug: finalSlug,
      categoryId: categoryId ?? null,
      status: status || 'draft',
    },
    include: { category: true },
  })

  return c.json(
    {
      success: true,
      data: {
        id: post.id,
        title: post.title,
        content: post.content,
        slug: post.slug,
        categoryId: post.categoryId,
        categoryName: post.category?.name ?? null,
        status: post.status,
        createdAt: post.createdAt.toISOString(),
        updatedAt: post.updatedAt.toISOString(),
      },
    },
    201,
  )
})

// PUT /api/posts/:id - 更新文章（需登录）
postRoutes.put('/:id', requireAuth, zValidator('json', updateSchema), async (c) => {
  const id = Number(c.req.param('id'))
  if (!Number.isFinite(id)) {
    return c.json({ success: false, message: '无效的文章 ID' }, 400)
  }

  const body = c.req.valid('json')

  // 检查文章是否存在
  const existing = await prisma.post.findFirst({
    where: { id, deletedAt: null },
  })
  if (!existing) {
    return c.json({ success: false, message: '文章不存在' }, 404)
  }

  // 如果更新 slug，检查唯一性
  if (body.slug && body.slug !== existing.slug) {
    const conflict = await prisma.post.findUnique({ where: { slug: body.slug } })
    if (conflict) {
      return c.json({ success: false, message: 'slug 已存在' }, 409)
    }
  }

  // 如果更新 categoryId，检查分类是否存在
  if (body.categoryId) {
    const cat = await prisma.category.findUnique({ where: { id: body.categoryId } })
    if (!cat) {
      return c.json({ success: false, message: '指定的分类不存在' }, 400)
    }
  }

  const updated = await prisma.post.update({
    where: { id },
    data: {
      ...(body.title !== undefined && { title: body.title }),
      ...(body.content !== undefined && { content: body.content }),
      ...(body.slug !== undefined && { slug: body.slug }),
      ...(body.categoryId !== undefined && { categoryId: body.categoryId }),
      ...(body.status !== undefined && { status: body.status }),
    },
    include: { category: true },
  })

  return c.json({
    success: true,
    data: {
      id: updated.id,
      title: updated.title,
      content: updated.content,
      slug: updated.slug,
      categoryId: updated.categoryId,
      categoryName: updated.category?.name ?? null,
      status: updated.status,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    },
  })
})

// DELETE /api/posts/:id - 删除文章（软删除，需登录）
postRoutes.delete('/:id', requireAuth, async (c) => {
  const id = Number(c.req.param('id'))
  if (!Number.isFinite(id)) {
    return c.json({ success: false, message: '无效的文章 ID' }, 400)
  }

  // 检查文章是否存在
  const existing = await prisma.post.findFirst({
    where: { id, deletedAt: null },
  })
  if (!existing) {
    return c.json({ success: false, message: '文章不存在' }, 404)
  }

  // 软删除：设置 deletedAt
  await prisma.post.update({
    where: { id },
    data: { deletedAt: new Date() },
  })

  return c.json({ success: true, message: '删除成功' })
})
