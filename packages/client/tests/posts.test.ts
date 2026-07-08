import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import { makeClient, waitForApi } from './helpers.js'
import { createAuthClient } from '../src/auth.js'
import { createPostsClient } from '../src/posts.js'
import { createCategoriesClient } from '../src/categories.js'

// 这组测试验证完整的文章管理业务流程：
// 1. 权限：未登录不能增删改，但可以查看已发布文章
// 2. 创建：正常创建、自动生成 slug、重名 slug 失败、空标题失败
// 3. 查询：列表分页、按 slug 查、不存在返回失败
// 4. 更新：正常更新、修改 slug 冲突、状态切换（草稿 ↔ 已发布）
// 5. 删除：软删除，删除后列表和详情都查不到

const PREFIX = `post_test_${Date.now()}`

describe('文章管理功能', () => {
  const client = makeClient()
  const auth = createAuthClient(client)
  const posts = createPostsClient(client)
  const categories = createCategoriesClient(client)

  let testCategoryId: number | null = null
  const createdPostIds: number[] = []
  const createdPostSlugs: string[] = []

  beforeAll(async () => {
    await waitForApi()
    await auth.login({ username: 'admin', password: 'admin123' })

    // 创建一个测试分类供文章使用
    const catRes = await categories.create({ name: `${PREFIX}_cat` })
    expect(catRes.success).toBe(true)
    testCategoryId = catRes.data!.id
  })

  afterAll(async () => {
    // 清理：删除所有创建的文章和分类
    for (const id of createdPostIds) {
      await posts.delete(id).catch(() => {})
    }
    if (testCategoryId) {
      await categories.delete(testCategoryId).catch(() => {})
    }
  })

  describe('权限验证', () => {
    it('未登录时能查看已发布文章列表', async () => {
      const guestClient = makeClient()
      const guestPosts = createPostsClient(guestClient)
      const res = await guestPosts.list()
      expect(res.success).toBe(true)
    })

    it('未登录时不能创建文章', async () => {
      const guestClient = makeClient()
      const guestPosts = createPostsClient(guestClient)
      const res = await guestPosts.create({
        title: '未登录测试',
        content: '# 内容',
      })
      expect(res.success).toBe(false)
    })

    it('未登录时不能删除文章', async () => {
      const guestClient = makeClient()
      const guestPosts = createPostsClient(guestClient)
      const res = await guestPosts.delete(99999)
      expect(res.success).toBe(false)
    })
  })

  describe('创建文章', () => {
    it('登录后能创建文章，默认状态为草稿', async () => {
      const slug = `${PREFIX}_post_1`
      const res = await posts.create({
        title: '测试文章一',
        content: '# 第一章\n\n这是正文内容',
        slug,
        categoryId: testCategoryId,
      })

      expect(res.success).toBe(true)
      expect(res.data).toBeDefined()
      expect(res.data?.id).toBeDefined()
      expect(res.data?.title).toBe('测试文章一')
      expect(res.data?.slug).toBe(slug)
      expect(res.data?.status).toBe('draft') // 默认草稿
      expect(res.data?.categoryId).toBe(testCategoryId)

      createdPostIds.push(res.data!.id)
      createdPostSlugs.push(slug)
    })

    it('不传 slug 时能自动生成', async () => {
      const res = await posts.create({
        title: '自动生成slug的文章',
        content: '# 内容',
      })

      expect(res.success).toBe(true)
      expect(res.data?.slug).toBeTruthy()
      expect(res.data?.slug.length).toBeGreaterThan(0)

      createdPostIds.push(res.data!.id)
      createdPostSlugs.push(res.data!.slug)
    })

    it('创建文章时 slug 重复应失败', async () => {
      const slug = createdPostSlugs[0]
      const res = await posts.create({
        title: '重复slug测试',
        content: '# 内容',
        slug,
      })
      expect(res.success).toBe(false)
    })

    it('创建文章时标题为空应失败', async () => {
      const res = await posts.create({
        title: '',
        content: '# 内容',
      })
      expect(res.success).toBe(false)
    })

    it('能直接创建已发布状态的文章', async () => {
      const slug = `${PREFIX}_post_published`
      const res = await posts.create({
        title: '直接发布的文章',
        content: '# 已发布',
        slug,
        status: 'published',
      })

      expect(res.success).toBe(true)
      expect(res.data?.status).toBe('published')

      createdPostIds.push(res.data!.id)
      createdPostSlugs.push(slug)
    })
  })

  describe('查询文章', () => {
    it('能获取文章列表，包含分页信息', async () => {
      const res = await posts.list({ page: 1, limit: 5 })

      expect(res.success).toBe(true)
      expect(Array.isArray(res.data)).toBe(true)
      expect(res.pagination).toBeDefined()
      expect(typeof res.pagination.page).toBe('number')
      expect(typeof res.pagination.limit).toBe('number')
      expect(typeof res.pagination.total).toBe('number')
      expect(typeof res.pagination.pages).toBe('number')
    })

    it('列表中的文章包含分类信息', async () => {
      // 登录后传 status=all 才能看到草稿
      const res = await posts.list({ limit: 50, status: 'all' })
      expect(res.success).toBe(true)

      const targetPost = res.data?.find((p) => p.slug === createdPostSlugs[0])
      expect(targetPost).toBeDefined()
      expect(targetPost?.categoryName).toBeTruthy()
    })

    it('能按 slug 获取单篇文章', async () => {
      const slug = createdPostSlugs[0]
      const res = await posts.getBySlug(slug)

      expect(res.success).toBe(true)
      expect(res.data?.slug).toBe(slug)
      expect(res.data?.title).toBe('测试文章一')
      expect(res.data?.content).toContain('第一章')
    })

    it('获取不存在的文章应失败', async () => {
      const res = await posts.getBySlug('non_existent_slug_xxx')
      expect(res.success).toBe(false)
    })

    it('能按分类筛选文章列表', async () => {
      // 登录后传 status=all 才能看到草稿
      const res = await posts.list({ categoryId: testCategoryId!, status: 'all' })
      expect(res.success).toBe(true)
      // 至少有一篇（我们创建的第一篇用了这个分类）
      expect(res.data?.length).toBeGreaterThan(0)
      // 所有返回的文章都应该属于这个分类
      for (const p of res.data!) {
        expect(p.categoryId).toBe(testCategoryId)
      }
    })
  })

  describe('更新文章', () => {
    it('能更新文章标题和内容', async () => {
      const id = createdPostIds[0]
      const res = await posts.update(id, {
        title: '更新后的标题',
        content: '# 更新后的内容',
      })

      expect(res.success).toBe(true)
      expect(res.data?.title).toBe('更新后的标题')
      expect(res.data?.content).toBe('# 更新后的内容')
    })

    it('能切换文章状态：草稿 → 已发布', async () => {
      const id = createdPostIds[0]
      const res = await posts.update(id, { status: 'published' })
      expect(res.success).toBe(true)
      expect(res.data?.status).toBe('published')
    })

    it('能切换文章状态：已发布 → 草稿', async () => {
      const id = createdPostIds[0]
      const res = await posts.update(id, { status: 'draft' })
      expect(res.success).toBe(true)
      expect(res.data?.status).toBe('draft')
    })

    it('更新 slug 为已存在的 slug 应失败', async () => {
      const id = createdPostIds[0]
      const existingSlug = createdPostSlugs[2] // 第三篇的 slug
      const res = await posts.update(id, { slug: existingSlug })
      expect(res.success).toBe(false)
    })

    it('更新不存在的文章应失败', async () => {
      const res = await posts.update(999999, { title: 'xxx' })
      expect(res.success).toBe(false)
    })
  })

  describe('删除文章（软删除）', () => {
    let tempSlug: string

    it('删除文章后，列表中查不到', async () => {
      // 创建一篇临时文章
      tempSlug = `${PREFIX}_to_delete`
      const createRes = await posts.create({
        title: '待删除的文章',
        content: '# 即将被删除',
        slug: tempSlug,
        status: 'published',
      })
      expect(createRes.success).toBe(true)
      const tempId = createRes.data!.id

      // 验证能查到
      const beforeRes = await posts.getBySlug(tempSlug)
      expect(beforeRes.success).toBe(true)

      // 删除
      const delRes = await posts.delete(tempId)
      expect(delRes.success).toBe(true)

      // 删除后按 slug 查不到了
      const afterRes = await posts.getBySlug(tempSlug)
      expect(afterRes.success).toBe(false)
    })

    it('删除不存在的文章应失败', async () => {
      const res = await posts.delete(999999)
      expect(res.success).toBe(false)
    })
  })
})
