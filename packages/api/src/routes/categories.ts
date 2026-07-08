import { Hono } from 'hono'
import { z } from 'zod'
import { zValidator } from '@hono/zod-validator'
import { prisma } from '../lib/prisma.js'
import { requireAuth } from '../middleware/session.js'

export const categoryRoutes = new Hono()

// 分类名称校验
const nameSchema = z.object({
  name: z.string().min(1, '分类名称不能为空').max(100, '分类名称过长'),
})

// GET /api/categories - 获取分类列表（公开）
categoryRoutes.get('/', async (c) => {
  const categories = await prisma.category.findMany({
    orderBy: { id: 'asc' },
    include: {
      _count: {
        select: {
          // 仅统计未软删除的文章
          posts: { where: { deletedAt: null } },
        },
      },
    },
  })

  return c.json({
    success: true,
    data: categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      postCount: cat._count.posts,
      createdAt: cat.createdAt.toISOString(),
      updatedAt: cat.updatedAt.toISOString(),
    })),
  })
})

// GET /api/categories/:id - 获取单个分类（公开）
categoryRoutes.get('/:id', async (c) => {
  const id = Number(c.req.param('id'))
  if (!Number.isFinite(id)) {
    return c.json({ success: false, message: '无效的分类 ID' }, 400)
  }

  const category = await prisma.category.findUnique({
    where: { id },
    include: {
      _count: {
        select: {
          posts: { where: { deletedAt: null } },
        },
      },
    },
  })

  if (!category) {
    return c.json({ success: false, message: '分类不存在' }, 404)
  }

  return c.json({
    success: true,
    data: {
      id: category.id,
      name: category.name,
      postCount: category._count.posts,
      createdAt: category.createdAt.toISOString(),
      updatedAt: category.updatedAt.toISOString(),
    },
  })
})

// POST /api/categories - 创建分类（需登录）
categoryRoutes.post('/', requireAuth, zValidator('json', nameSchema), async (c) => {
  const { name } = c.req.valid('json')

  // 检查重名
  const existing = await prisma.category.findUnique({ where: { name } })
  if (existing) {
    return c.json({ success: false, message: '分类名称已存在' }, 409)
  }

  const category = await prisma.category.create({ data: { name } })

  return c.json(
    {
      success: true,
      data: {
        id: category.id,
        name: category.name,
        postCount: 0,
        createdAt: category.createdAt.toISOString(),
        updatedAt: category.updatedAt.toISOString(),
      },
    },
    201,
  )
})

// PUT /api/categories/:id - 更新分类（需登录）
categoryRoutes.put('/:id', requireAuth, zValidator('json', nameSchema), async (c) => {
  const id = Number(c.req.param('id'))
  if (!Number.isFinite(id)) {
    return c.json({ success: false, message: '无效的分类 ID' }, 400)
  }

  const { name } = c.req.valid('json')

  // 检查分类是否存在
  const existing = await prisma.category.findUnique({ where: { id } })
  if (!existing) {
    return c.json({ success: false, message: '分类不存在' }, 404)
  }

  // 检查新名称是否和其他分类重名（排除自己）
  const conflict = await prisma.category.findFirst({
    where: { name, NOT: { id } },
  })
  if (conflict) {
    return c.json({ success: false, message: '分类名称已存在' }, 409)
  }

  const updated = await prisma.category.update({
    where: { id },
    data: { name },
    include: {
      _count: {
        select: {
          posts: { where: { deletedAt: null } },
        },
      },
    },
  })

  return c.json({
    success: true,
    data: {
      id: updated.id,
      name: updated.name,
      postCount: updated._count.posts,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    },
  })
})

// DELETE /api/categories/:id - 删除分类（需登录）
// 删除后，该分类下的文章 categoryId 会变为 null（由 schema 的 onDelete: SetNull 保证）
categoryRoutes.delete('/:id', requireAuth, async (c) => {
  const id = Number(c.req.param('id'))
  if (!Number.isFinite(id)) {
    return c.json({ success: false, message: '无效的分类 ID' }, 400)
  }

  // 检查分类是否存在
  const existing = await prisma.category.findUnique({ where: { id } })
  if (!existing) {
    return c.json({ success: false, message: '分类不存在' }, 404)
  }

  // 删除分类，关联的文章 categoryId 会被自动设为 null（schema onDelete: SetNull）
  await prisma.category.delete({ where: { id } })

  return c.json({ success: true, message: '删除成功' })
})
