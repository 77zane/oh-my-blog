import type { MiddlewareHandler } from 'hono'
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'

// 简单的 Session 实现
// Session 数据结构：{ userId: number, username: string, createdAt: number }
// 存储在 cookie 中（base64 编码），生产环境应改用服务端存储

const SESSION_COOKIE_NAME = 'session'
const SESSION_MAX_AGE = 60 * 60 * 24 * 7 // 7 天（秒）

export interface SessionData {
  userId: number
  username: string
  createdAt: number
}

function encodeSession(data: SessionData): string {
  return Buffer.from(JSON.stringify(data)).toString('base64')
}

function decodeSession(raw: string): SessionData | null {
  try {
    const json = Buffer.from(raw, 'base64').toString('utf-8')
    const data = JSON.parse(json) as SessionData
    if (typeof data.userId !== 'number' || typeof data.username !== 'string') {
      return null
    }
    return data
  } catch {
    return null
  }
}

// 获取当前 session（不强制）
export function getSession(c: Context): SessionData | null {
  const raw = getCookie(c, SESSION_COOKIE_NAME)
  if (!raw) return null
  return decodeSession(raw)
}

// 设置 session
// secure 由 SECURE_COOKIE 环境变量控制（默认 false）
//   - 部署在 HTTP 下时必须设为 false
//     否则浏览器会丢弃带 Secure 标记的 cookie，导致登录后 session 立即丢失
//   - 部署在 HTTPS 下时设为 true，更安全
export function setSession(c: Context, data: SessionData): void {
  setCookie(c, SESSION_COOKIE_NAME, encodeSession(data), {
    httpOnly: true,
    secure: process.env.SECURE_COOKIE === 'true',
    sameSite: 'Lax',
    maxAge: SESSION_MAX_AGE,
    path: '/',
  })
}

// 清除 session
export function clearSession(c: Context): void {
  deleteCookie(c, SESSION_COOKIE_NAME, { path: '/' })
}

// 类型定义需要从 hono 导入
import type { Context } from 'hono'

// 需要登录的中间件
export const requireAuth: MiddlewareHandler = async (c, next) => {
  const session = getSession(c)
  if (!session) {
    return c.json({ success: false, message: '未登录，请先登录' }, 401)
  }
  // 把 session 挂到 context 上供后续使用
  c.set('session', session)
  await next()
}
