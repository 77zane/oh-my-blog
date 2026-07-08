import { describe, it, expect, beforeAll, beforeEach } from 'vitest'
import { makeClient, waitForApi } from './helpers.js'
import { createAuthClient } from '../src/auth.js'

// 这组测试验证完整的认证业务流程：
// 1. 未登录时访问受保护资源应被拒绝
// 2. 用错误密码登录应失败
// 3. 用正确密码登录应成功，并建立会话
// 4. 登录后能获取到当前用户信息
// 5. 登出后会话失效
//
// 测试前置条件：数据库中存在一个测试账号 (admin / admin123)
// 这个账号由 API 的 seed 脚本创建，测试不自己造数据。

describe('认证功能', () => {
  const client = makeClient()
  const auth = createAuthClient(client)

  beforeAll(async () => {
    await waitForApi()
  })

  describe('未登录状态', () => {
    it('访问 /api/me 应返回未认证错误', async () => {
      const res = await auth.me()

      expect(res.success).toBe(false)
      // 未登录应返回 401 状态（通过 message 体现）
      expect(res.message).toBeTruthy()
    })
  })

  describe('登录', () => {
    it('用不存在的用户登录应失败', async () => {
      const res = await auth.login({
        username: 'nonexistent_user',
        password: 'whatever',
      })

      expect(res.success).toBe(false)
      expect(res.data).toBeUndefined()
    })

    it('用正确用户名但错误密码登录应失败', async () => {
      const res = await auth.login({
        username: 'admin',
        password: 'wrong_password',
      })

      expect(res.success).toBe(false)
      expect(res.data).toBeUndefined()
    })

    it('用正确账号密码登录应成功', async () => {
      const res = await auth.login({
        username: 'admin',
        password: 'admin123',
      })

      expect(res.success).toBe(true)
      expect(res.data).toBeDefined()
      expect(res.data?.username).toBe('admin')
      expect(res.data?.id).toBeDefined()
      // 密码哈希不应出现在响应中
      expect(JSON.stringify(res)).not.toContain('password')
      expect(JSON.stringify(res)).not.toContain('hash')
    })
  })

  describe('已登录状态', () => {
    beforeEach(async () => {
      // 每个测试前先登录，确保会话存在
      await auth.login({ username: 'admin', password: 'admin123' })
    })

    it('登录后能获取到当前用户信息', async () => {
      const res = await auth.me()

      expect(res.success).toBe(true)
      expect(res.data?.username).toBe('admin')
    })

    it('登出后访问 /api/me 应返回未认证错误', async () => {
      // 先登出
      const logoutRes = await auth.logout()
      expect(logoutRes.success).toBe(true)

      // 再访问 me，应失败
      const meRes = await auth.me()
      expect(meRes.success).toBe(false)
    })
  })
})
