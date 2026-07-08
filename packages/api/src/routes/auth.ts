import { Hono } from 'hono'
import { z } from 'zod'
import { zValidator } from '@hono/zod-validator'
import { prisma } from '../lib/prisma.js'
import { getSession, setSession, clearSession, requireAuth } from '../middleware/session.js'
import { comparePassword, toUserResponse } from '../lib/auth.js'

export const authRoutes = new Hono()

// 登录参数校验
const loginSchema = z.object({
  username: z.string().min(1, '用户名不能为空'),
  password: z.string().min(1, '密码不能为空'),
})

// POST /api/login - 用户登录
authRoutes.post('/login', zValidator('json', loginSchema), async (c) => {
  const { username, password } = c.req.valid('json')

  // 查询用户
  const user = await prisma.user.findUnique({
    where: { username },
  })

  // 用户不存在或密码错误都返回相同的错误信息（防止用户名枚举）
  if (!user || !(await comparePassword(password, user.passwordHash))) {
    return c.json(
      {
        success: false,
        message: '用户名或密码错误',
      },
      401,
    )
  }

  // 设置 session
  setSession(c, {
    userId: user.id,
    username: user.username,
    createdAt: Date.now(),
  })

  return c.json({
    success: true,
    data: toUserResponse(user),
  })
})

// POST /api/logout - 用户登出
authRoutes.post('/logout', async (c) => {
  clearSession(c)
  return c.json({
    success: true,
    message: '已登出',
  })
})

// GET /api/me - 获取当前登录用户
authRoutes.get('/me', requireAuth, async (c) => {
  const session = getSession(c)!

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
  })

  if (!user) {
    // session 存在但用户已被删除
    clearSession(c)
    return c.json(
      {
        success: false,
        message: '用户不存在',
      },
      401,
    )
  }

  return c.json({
    success: true,
    data: toUserResponse(user),
  })
})
