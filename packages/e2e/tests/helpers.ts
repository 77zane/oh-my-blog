import { test as base, expect } from '@playwright/test'
import type { Page } from '@playwright/test'

/**
 * 测试专用账号（与 seed 保持一致）
 */
export const TEST_USER = {
  username: 'admin',
  password: 'admin123',
} as const

/**
 * 已知 seed 数据，用于断言
 */
export const SEED = {
  posts: [
    { slug: 'hello-world', title: 'Hello World - 我的第一篇博客' },
    { slug: 'typescript-type-gymnastics', title: 'TypeScript 类型体操入门' },
    { slug: 'my-dev-tools', title: '我的开发工具清单' },
  ],
  categories: ['技术', '随笔'],
} as const

/**
 * 通过 API 登录，把 session cookie 注入到当前 page 的 context 中。
 * 用于管理端测试：避免每个测试都走一遍 UI 登录流程。
 */
async function loginViaApi(page: Page) {
  const response = await page.request.post('/api/login', {
    data: TEST_USER,
  })
  expect(response.ok()).toBe(true)
  // Playwright 的 page.request 会自动复用 context，cookie 已写入
}

/**
 * 登出（清理 session）
 */
async function logoutViaApi(page: Page) {
  await page.request.post('/api/logout')
}

/**
 * 通过 API 直接创建一篇文章（不走 UI），用于准备测试前置数据。
 */
async function createPostViaApi(
  page: Page,
  data: { title: string; content: string; slug?: string; status?: 'draft' | 'published'; categoryName?: string },
) {
  // 先获取分类列表
  let categoryId: number | null = null
  if (data.categoryName) {
    const catsRes = await page.request.get('/api/categories')
    const cats = await catsRes.json()
    const cat = cats.data?.find((c: { name: string; id: number }) => c.name === data.categoryName)
    categoryId = cat?.id ?? null
  }
  const res = await page.request.post('/api/posts', {
    data: {
      title: data.title,
      content: data.content,
      slug: data.slug,
      categoryId,
      status: data.status ?? 'draft',
    },
  })
  const body = await res.json()
  return body.data as { id: number; slug: string }
}

/**
 * 通过 API 删除一篇文章（清理用）
 */
async function deletePostViaApi(page: Page, id: number) {
  await page.request.delete(`/api/posts/${id}`)
}

/**
 * 通过 API 创建一个分类（清理用）
 */
async function createCategoryViaApi(page: Page, name: string): Promise<number> {
  const res = await page.request.post('/api/categories', { data: { name } })
  const body = await res.json()
  return body.data.id as number
}

/**
 * 通过 API 删除一个分类（清理用）
 */
async function deleteCategoryViaApi(page: Page, id: number) {
  await page.request.delete(`/api/categories/${id}`)
}

/**
 * 扩展的 test fixture，提供常用辅助方法
 */
export const test = base.extend<{
  /** 已登录的 page（管理端测试用） */
  authedPage: Page
}>({
  authedPage: async ({ page }, use) => {
    await loginViaApi(page)
    await use(page)
    await logoutViaApi(page)
  },
})

export { expect }

export const helpers = {
  loginViaApi,
  logoutViaApi,
  createPostViaApi,
  deletePostViaApi,
  createCategoryViaApi,
  deleteCategoryViaApi,
}
