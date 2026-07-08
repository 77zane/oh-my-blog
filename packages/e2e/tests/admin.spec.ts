import { test, expect, TEST_USER, SEED, helpers } from './helpers'

/**
 * 管理端核心流程 E2E 测试
 *
 * 覆盖：
 * 1. 登录流程（UI + 失败提示）
 * 2. 登录后访问管理后台、登出
 * 3. 文章管理：列表、筛选状态、新建（含自动生成 slug）、编辑、删除
 * 4. 分类管理：列表、新建、编辑、删除
 * 5. 权限：未登录访问受保护路由被重定向
 */

test.describe('管理端 - 登录', () => {
  test('正确的账号密码能登录成功', async ({ page }) => {
    await page.goto('/admin/login')

    // 填写表单
    await page.getByPlaceholder('admin').fill(TEST_USER.username)
    await page.getByPlaceholder('•••••').fill(TEST_USER.password)

    // 提交
    await page.getByRole('button', { name: /\$ login/i }).click()

    // 应跳转到文章管理页
    await expect(page).toHaveURL(/\/admin\/posts$/)

    // 侧边栏出现
    await expect(page.getByRole('link', { name: /文章管理/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /分类管理/ })).toBeVisible()
  })

  test('错误的密码显示错误提示且不跳转', async ({ page }) => {
    await page.goto('/admin/login')

    await page.getByPlaceholder('admin').fill(TEST_USER.username)
    await page.getByPlaceholder('•••••').fill('wrong-password')

    await page.getByRole('button', { name: /\$ login/i }).click()

    // 应显示错误
    await expect(page.getByText(/用户名或密码错误|Error:/)).toBeVisible({ timeout: 5_000 })

    // 仍在登录页
    await expect(page).toHaveURL(/\/admin\/login$/)
  })

  test('已登录用户访问登录页自动跳转到管理页', async ({ authedPage: page }) => {
    await page.goto('/admin/login')

    // 应自动跳转
    await expect(page).toHaveURL(/\/admin\/posts$/)
  })

  test('登出后回到登录页且无法访问管理页', async ({ authedPage: page }) => {
    // 当前已登录
    await page.goto('/admin/posts')
    await expect(page).toHaveURL(/\/admin\/posts$/)

    // 点击登出按钮
    await page.getByRole('button', { name: /登出|logout/i }).click()

    // 应跳转回登录页
    await expect(page).toHaveURL(/\/admin\/login$/)

    // 再次访问管理页应被重定向（仍到登录页）
    await page.goto('/admin/posts')
    await expect(page).toHaveURL(/\/admin\/login$/)
  })
})

test.describe('管理端 - 文章管理', () => {
  test('文章列表显示所有文章（含草稿）', async ({ authedPage: page }) => {
    await page.goto('/admin/posts')

    // 等待加载
    await expect(page.getByText('$ loading...')).toBeHidden({ timeout: 10_000 })

    // seed 文章应可见
    for (const seedPost of SEED.posts) {
      await expect(page.getByText(seedPost.title).first()).toBeVisible()
    }

    // 表头应包含这些列
    await expect(page.getByRole('columnheader', { name: '标题' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: '状态' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: '操作' })).toBeVisible()
  })

  test('按状态筛选文章', async ({ authedPage: page }) => {
    await page.goto('/admin/posts')
    await expect(page.getByText('$ loading...')).toBeHidden({ timeout: 10_000 })

    // 默认 "全部"，应显示文章
    const initialCount = await page.locator('tbody tr').count()
    expect(initialCount).toBeGreaterThan(0)

    // 切换到 "已发布"
    await page.getByRole('button', { name: '已发布' }).click()
    // 仍应能看到 seed 文章
    await expect(page.getByText(SEED.posts[0].title).first()).toBeVisible()

    // 切换到 "草稿"
    await page.getByRole('button', { name: '草稿' }).click()
    // seed 都是 published，可能显示空状态或草稿文章
    // 这里只验证筛选按钮可点击且不报错
  })

  test('新建文章 - 保存草稿', async ({ authedPage: page }) => {
    await page.goto('/admin/posts')

    // 点击 "新建文章"
    await page.getByRole('link', { name: /新建文章/ }).click()
    await expect(page).toHaveURL(/\/admin\/posts\/new$/)

    // 填写表单
    const uniqueTitle = `E2E测试文章-草稿-${Date.now()}`
    await page.getByPlaceholder('文章标题').fill(uniqueTitle)

    // MDEditor 是第三方组件，textarea 在其内部
    // 用 evaluate 直接写入或使用 keyboard
    const editorTextarea = page.locator('textarea').first()
    await editorTextarea.fill('# E2E 测试内容\n\n这是自动化测试创建的文章。')

    // 选择分类（如果有的话）
    const categorySelect = page.locator('select').first()
    const optionsCount = await categorySelect.locator('option').count()
    if (optionsCount > 1) {
      await categorySelect.selectOption({ index: 1 })
    }

    // 点击 "保存草稿"
    await page.getByRole('button', { name: '保存草稿' }).click()

    // 应跳转回列表页
    await expect(page).toHaveURL(/\/admin\/posts$/, { timeout: 10_000 })

    // 列表中应能看到新建的草稿
    await expect(page.getByText(uniqueTitle).first()).toBeVisible({ timeout: 5_000 })

    // 切换到 "草稿" 筛选，应仍能看到
    await page.getByRole('button', { name: '草稿' }).click()
    await expect(page.getByText(uniqueTitle).first()).toBeVisible()

    // 清理：找到该行并删除
    const row = page.locator('tr', { hasText: uniqueTitle })
    await row.locator('button[title="删除"]').click()
    // 确认对话框
    page.on('dialog', (d) => d.accept())
    await page.waitForTimeout(500)
  })

  test('新建文章 - 直接发布', async ({ authedPage: page }) => {
    await page.goto('/admin/posts/new')

    const uniqueTitle = `E2E测试文章-发布-${Date.now()}`
    await page.getByPlaceholder('文章标题').fill(uniqueTitle)
    await page.locator('textarea').first().fill('# 发布测试\n\n这是一篇直接发布的文章。')

    await page.getByRole('button', { name: '发布' }).click()

    await expect(page).toHaveURL(/\/admin\/posts$/, { timeout: 10_000 })

    // 列表中应可见
    await expect(page.getByText(uniqueTitle).first()).toBeVisible({ timeout: 5_000 })

    // 状态应为 "已发布"
    const row = page.locator('tr', { hasText: uniqueTitle })
    await expect(row.getByText('已发布')).toBeVisible()

    // 清理
    await row.locator('button[title="删除"]').click()
    page.on('dialog', (d) => d.accept())
    await page.waitForTimeout(500)
  })

  test('编辑现有文章', async ({ authedPage: page }) => {
    // 先通过 API 创建一篇测试文章
    const post = await helpers.createPostViaApi(page, {
      title: '编辑前标题',
      content: '# 原内容',
      status: 'draft',
    })

    await page.goto('/admin/posts')
    await expect(page.getByText('$ loading...')).toBeHidden({ timeout: 10_000 })

    // 找到该文章行，点击编辑
    const row = page.locator('tr', { hasText: '编辑前标题' })
    await row.locator('a[title="编辑"]').click()

    await expect(page).toHaveURL(new RegExp(`/admin/posts/${post.id}/edit$`))

    // 修改标题
    const titleInput = page.getByPlaceholder('文章标题')
    await titleInput.fill('编辑后标题')

    // 保存草稿
    await page.getByRole('button', { name: '保存草稿' }).click()

    await expect(page).toHaveURL(/\/admin\/posts$/, { timeout: 10_000 })

    // 列表应显示新标题
    await expect(page.getByText('编辑后标题').first()).toBeVisible({ timeout: 5_000 })

    // 清理
    await helpers.deletePostViaApi(page, post.id)
  })

  test('删除文章（软删除）后从列表消失', async ({ authedPage: page }) => {
    // 通过 API 创建一篇待删除文章
    const post = await helpers.createPostViaApi(page, {
      title: '待删除-E2E',
      content: '# 即将被删除',
      status: 'published',
    })

    await page.goto('/admin/posts')
    await expect(page.getByText('$ loading...')).toBeHidden({ timeout: 10_000 })

    // 找到该文章行
    const row = page.locator('tr', { hasText: '待删除-E2E' })
    await expect(row).toBeVisible()

    // 点删除按钮
    page.on('dialog', (d) => d.accept())
    await row.locator('button[title="删除"]').click()

    // 等待行消失
    await expect(page.locator('tr', { hasText: '待删除-E2E' })).toBeHidden({ timeout: 5_000 })

    // 通过 API 验证：访客访问该 slug 应 404
    const res = await page.request.get(`/api/posts/${post.slug}`)
    expect(res.status()).toBe(404)
  })
})

test.describe('管理端 - 分类管理', () => {
  test('分类列表显示所有分类及文章数', async ({ authedPage: page }) => {
    await page.goto('/admin/categories')
    await expect(page.getByText('$ loading...')).toBeHidden({ timeout: 10_000 })

    // seed 分类应可见
    await expect(page.getByText(/# 技术/).first()).toBeVisible()
    await expect(page.getByText(/# 随笔/).first()).toBeVisible()
  })

  test('新建分类', async ({ authedPage: page }) => {
    await page.goto('/admin/categories')
    await expect(page.getByText('$ loading...')).toBeHidden({ timeout: 10_000 })

    const uniqueName = `E2E分类-${Date.now()}`

    // 点击 "新建分类"
    await page.getByRole('button', { name: /新建分类/ }).click()

    // 输入名称
    await page.getByPlaceholder('分类名称').fill(uniqueName)

    // 点确认
    await page.locator('button[title="确认"]').click()

    // 列表中应出现新分类
    await expect(page.getByText(`# ${uniqueName}`)).toBeVisible({ timeout: 5_000 })

    // 清理
    const row = page.locator('tr', { hasText: uniqueName })
    page.on('dialog', (d) => d.accept())
    await row.locator('button[title="删除"]').click()
    await page.waitForTimeout(500)
  })

  test('编辑分类名称', async ({ authedPage: page }) => {
    // 通过 API 创建一个测试分类（用独特前缀避免与遗留数据冲突）
    const uniqueName = `CatEdit${Date.now()}`
    const catId = await helpers.createCategoryViaApi(page, uniqueName)

    await page.goto('/admin/categories')
    await expect(page.getByText('$ loading...')).toBeHidden({ timeout: 10_000 })

    // 等待该分类出现在列表中（非编辑模式下显示为 "# 名称"）
    const categoryText = page.getByText(`# ${uniqueName}`, { exact: true })
    await expect(categoryText).toBeVisible({ timeout: 5_000 })

    // 定位该分类所在的行
    const row = page.locator('tr').filter({ has: categoryText })

    // 点编辑按钮（注意：点击后 categoryText 会从 DOM 消失，row 定位会失效）
    await row.locator('button[title="编辑"]').click()

    // 编辑模式下，整个表格中只有一个 input（编辑分类名的输入框）
    // 用 page 级别的 locator 定位，避免依赖已失效的 row
    const editInput = page.locator('tbody input[type="text"]')
    await editInput.waitFor({ state: 'visible' })
    await editInput.fill('已编辑分类')

    // 确认按钮（编辑模式下只有一个"确认"按钮）
    await page.locator('tbody button[title="确认"]').click()

    // 列表应显示新名称
    await expect(page.getByText('# 已编辑分类', { exact: true })).toBeVisible({ timeout: 5_000 })

    // 清理：通过 API 找到已编辑的分类并删除（名称已变）
    const catsRes = await page.request.get('/api/categories')
    const catsBody = await catsRes.json()
    const edited = catsBody.data?.find((c: { name: string; id: number }) => c.name === '已编辑分类')
    if (edited) {
      await helpers.deleteCategoryViaApi(page, edited.id)
    }
  })

  test('删除分类后从列表消失', async ({ authedPage: page }) => {
    const catName = `待删除分类-${Date.now()}`
    const catId = await helpers.createCategoryViaApi(page, catName)

    await page.goto('/admin/categories')
    await expect(page.getByText('$ loading...')).toBeHidden({ timeout: 10_000 })

    const row = page.locator('tr', { hasText: catName })
    await expect(row).toBeVisible()

    page.on('dialog', (d) => d.accept())
    await row.locator('button[title="删除"]').click()

    await expect(page.locator('tr', { hasText: catName })).toBeHidden({ timeout: 5_000 })

    // API 验证
    const res = await page.request.get('/api/categories')
    const body = await res.json()
    const stillExists = body.data?.some((c: { id: number }) => c.id === catId)
    expect(stillExists).toBe(false)
  })
})
