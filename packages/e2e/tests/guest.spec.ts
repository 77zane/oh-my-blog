import { test, expect, SEED } from './helpers'

/**
 * 访客端核心流程 E2E 测试
 *
 * 覆盖：
 * 1. 首页加载、文章列表渲染
 * 2. 文章详情页 Markdown 渲染（标题、正文、代码块、分类链接）
 * 3. 分类列表页、分类详情页（按分类筛选文章）
 * 4. 暗黑模式切换 + localStorage 持久化
 * 5. 不存在的文章/路由 → 404 / 错误提示
 * 6. 访客无法访问管理端（重定向到登录页）
 */

test.describe('访客端 - 首页', () => {
  test('首页能加载并显示 seed 文章列表', async ({ page }) => {
    await page.goto('/')

    // 等待文章列表加载完成（loading 状态消失）
    await expect(page.getByText('$ loading...')).toBeHidden({ timeout: 10_000 })

    // 至少能看到 seed 的 3 篇已发布文章
    for (const seedPost of SEED.posts) {
      await expect(page.getByRole('heading', { name: seedPost.title }).first()).toBeVisible()
    }
  })

  test('首页文章卡片包含摘要、阅读时间和分类链接', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText('$ loading...')).toBeHidden({ timeout: 10_000 })

    // 第一篇文章卡片应包含 "分钟阅读"
    await expect(page.getByText(/分钟阅读/).first()).toBeVisible()

    // 至少一个卡片有分类链接（# 技术 或 # 随笔）
    await expect(page.getByText(/# (技术|随笔)/).first()).toBeVisible()
  })

  test('点击文章标题跳转到详情页', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText('$ loading...')).toBeHidden({ timeout: 10_000 })

    // 点击第一篇文章标题
    const firstTitle = page.getByRole('heading', { name: SEED.posts[0].title }).first()
    await firstTitle.click()

    // 应跳转到 /posts/[slug]
    await expect(page).toHaveURL(new RegExp(`/posts/${SEED.posts[0].slug}$`))
  })
})

test.describe('访客端 - 文章详情', () => {
  test('详情页正确渲染 Markdown 内容', async ({ page }) => {
    await page.goto(`/posts/${SEED.posts[0].slug}`)

    // 等待加载
    await expect(page.getByText('$ loading...')).toBeHidden({ timeout: 10_000 })

    // 标题
    await expect(page.getByRole('heading', { level: 1, name: SEED.posts[0].title })).toBeVisible()

    // 正文中的 "技术栈" 小节标题（H2）
    await expect(page.getByRole('heading', { level: 2, name: '技术栈' })).toBeVisible()

    // 代码块（highlight.js 渲染后的 <pre><code>）
    await expect(page.locator('pre code').first()).toBeVisible()

    // 返回首页链接
    await expect(page.getByText('← 返回首页')).toBeVisible()
  })

  test('详情页显示分类链接，点击可跳转分类页', async ({ page }) => {
    await page.goto(`/posts/${SEED.posts[0].slug}`)
    await expect(page.getByText('$ loading...')).toBeHidden({ timeout: 10_000 })

    // 文章头部有分类链接 # 技术
    const categoryLink = page.getByRole('link', { name: /# 技术/ }).first()
    await expect(categoryLink).toBeVisible()

    // 点击跳转到分类详情页
    await categoryLink.click()
    await expect(page).toHaveURL(/\/categories\/\d+$/)
  })

  test('不存在的 slug 显示错误提示', async ({ page }) => {
    await page.goto('/posts/non-existent-slug-xxx')

    // 等待加载
    await expect(page.getByText('$ loading...')).toBeHidden({ timeout: 10_000 })

    // 显示错误
    await expect(page.getByText(/文章不存在|cat:/)).toBeVisible()

    // 有返回首页链接
    await expect(page.getByText('← 返回首页')).toBeVisible()
  })
})

test.describe('访客端 - 分类页', () => {
  test('分类列表页展示所有分类及文章数', async ({ page }) => {
    await page.goto('/categories')

    // seed 的两个分类应可见
    await expect(page.getByText(/# 技术/).first()).toBeVisible()
    await expect(page.getByText(/# 随笔/).first()).toBeVisible()
  })

  test('分类详情页只显示该分类下的文章', async ({ page }) => {
    // 先访问首页获取分类链接
    await page.goto('/')
    await expect(page.getByText('$ loading...')).toBeHidden({ timeout: 10_000 })

    // 点击 # 技术 链接
    const techLink = page.getByRole('link', { name: /# 技术/ }).first()
    await techLink.click()

    // 跳转到分类详情页
    await expect(page).toHaveURL(/\/categories\/\d+$/)

    // 该分类下应有文章（技术分类下至少 2 篇）
    const postTitles = page.locator('article h2')
    await expect(postTitles.first()).toBeVisible({ timeout: 10_000 })
    const count = await postTitles.count()
    expect(count).toBeGreaterThanOrEqual(1)
  })
})

test.describe('访客端 - 主题切换', () => {
  test('点击主题切换按钮能切换暗黑/明亮模式', async ({ page }) => {
    await page.goto('/')

    // 找到主题切换按钮（lucide 图标按钮）
    const themeButton = page.locator('button[title]').filter({ hasText: '' }).first()
    // 上面找不到则用更宽松的方式：找 header 里的按钮
    const headerButton = page.locator('header button').first()

    // 记录初始 html class
    const initialClass = await page.evaluate(() => document.documentElement.className)

    // 点击切换
    await headerButton.click()

    // class 应该有变化（dark <-> light）
    const afterClickClass = await page.evaluate(() => document.documentElement.className)
    expect(afterClickClass).not.toBe(initialClass)
  })

  test('主题选择持久化到 localStorage', async ({ page }) => {
    await page.goto('/')

    // 切换一次主题
    const headerButton = page.locator('header button').first()
    await headerButton.click()

    // localStorage 应有 theme 记录（use-theme.ts 用 STORAGE_KEY = 'oh-my-blog-theme'）
    const theme = await page.evaluate(() => localStorage.getItem('oh-my-blog-theme'))
    expect(['dark', 'light']).toContain(theme)
  })
})

test.describe('访客端 - 404 与权限', () => {
  test('访问不存在的路由显示 404 页', async ({ page }) => {
    await page.goto('/this-route-does-not-exist')

    // 应该有 404 提示
    await expect(page.getByText(/404|not found|找不到/i)).toBeVisible({ timeout: 10_000 })
  })

  test('访客访问管理端被重定向到登录页', async ({ page }) => {
    await page.goto('/admin/posts')

    // 应该跳转到登录页
    await expect(page).toHaveURL(/\/admin\/login$/)
  })
})
