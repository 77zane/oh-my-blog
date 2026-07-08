import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import MDEditor from '@uiw/react-md-editor'
import { posts as postsApi, categories as categoriesApi, upload as uploadApi } from '@oh-my-blog/client'
import type { Category, PostStatus } from '@oh-my-blog/client'

export function PostEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const isEdit = Boolean(id)

  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [slug, setSlug] = useState('')
  const [categoryId, setCategoryId] = useState<number | ''>('')
  const [status, setStatus] = useState<PostStatus>('draft')
  const [categoryList, setCategoryList] = useState<Category[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 加载分类列表
  useEffect(() => {
    async function loadCategories() {
      const res = await categoriesApi.list()
      if (res.success) {
        setCategoryList(res.data ?? [])
      }
    }
    loadCategories()
  }, [])

  // 编辑模式：加载已有文章
  useEffect(() => {
    if (!isEdit || !id) return
    async function loadPost() {
      setLoading(true)
      // 通过列表查找 id 对应的文章（没有 byId 接口，用 list）
      const res = await postsApi.list({ status: 'all', page: 1, limit: 200 })
      if (res.success) {
        const post = res.data?.find((p) => p.id === Number(id))
        if (post) {
          setTitle(post.title)
          setContent(post.content)
          setSlug(post.slug)
          setCategoryId(post.categoryId ?? '')
          setStatus(post.status as PostStatus)
        } else {
          setError('文章不存在')
        }
      }
      setLoading(false)
    }
    loadPost()
  }, [id, isEdit])

  // 图片上传处理
  async function handleImageUpload(file: File, callback: (url: string) => void) {
    try {
      const res = await uploadApi.upload(file)
      if (res.success && res.data?.url) {
        callback(res.data.url)
      } else {
        alert(res.message || '图片上传失败')
      }
    } catch (err) {
      alert('图片上传失败: ' + (err instanceof Error ? err.message : '未知错误'))
    }
  }

  async function handleSave(newStatus?: PostStatus) {
    if (!title.trim()) {
      setError('标题不能为空')
      return
    }
    if (!content.trim()) {
      setError('内容不能为空')
      return
    }

    setSaving(true)
    setError(null)

    const finalStatus = newStatus ?? status
    const params = {
      title: title.trim(),
      content,
      slug: slug.trim() || undefined,
      categoryId: categoryId === '' ? null : Number(categoryId),
      status: finalStatus,
    }

    let res
    if (isEdit && id) {
      res = await postsApi.update(Number(id), params)
    } else {
      res = await postsApi.create(params)
    }

    if (res.success) {
      navigate('/admin/posts')
    } else {
      setError(res.message || '保存失败')
    }
    setSaving(false)
  }

  if (loading) {
    return <div className="text-text-secondary">$ loading...</div>
  }

  return (
    <div>
      {/* 顶部 */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-text-main">
          <span className="text-primary">$</span> {isEdit ? '编辑文章' : '新建文章'}
        </h1>
        <button
          onClick={() => navigate('/admin/posts')}
          className="text-sm text-text-secondary hover:text-primary"
        >
          ← 返回列表
        </button>
      </div>

      {error && (
        <div className="mb-4 text-sm text-error bg-error/10 border border-error/30 rounded-md px-3 py-2">
          <span className="text-error">Error:</span> {error}
        </div>
      )}

      {/* 表单 */}
      <div className="space-y-4">
        {/* 标题 */}
        <div>
          <label className="block text-sm text-text-secondary mb-1">标题</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="文章标题"
            className="w-full px-3 py-2 bg-card border border-border rounded-md text-text-main focus:outline-none focus:border-primary"
          />
        </div>

        {/* Slug + 分类 */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-text-secondary mb-1">
              URL 别名 (slug)
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="留空自动生成"
              className="w-full px-3 py-2 bg-card border border-border rounded-md text-text-main focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-sm text-text-secondary mb-1">分类</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-full px-3 py-2 bg-card border border-border rounded-md text-text-main focus:outline-none focus:border-primary"
            >
              <option value="">无分类</option>
              {categoryList.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Markdown 编辑器 */}
        <div>
          <label className="block text-sm text-text-secondary mb-1">正文</label>
          <div data-color-mode="dark">
            <MDEditor
              value={content}
              onChange={(val) => setContent(val || '')}
              height={500}
              preview="live"
              textareaProps={{
                placeholder: '用 Markdown 写作...',
              }}
              onPaste={async (e) => {
                // 粘贴图片时自动上传
                const items = e.clipboardData?.items
                if (!items) return
                for (const item of items) {
                  if (item.type.startsWith('image/')) {
                    const file = item.getAsFile()
                    if (file) {
                      e.preventDefault()
                      await handleImageUpload(file, (url) => {
                        setContent((c) => `${c}\n\n![图片](${url})\n`)
                      })
                    }
                  }
                }
              }}
            />
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="flex gap-2 pt-2">
          <button
            onClick={() => handleSave('draft')}
            disabled={saving}
            className="px-4 py-2 border border-border text-text-main rounded-md text-sm hover:border-primary hover:text-primary transition-colors disabled:opacity-50"
          >
            {saving ? '保存中...' : '保存草稿'}
          </button>
          <button
            onClick={() => handleSave('published')}
            disabled={saving}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {saving ? '发布中...' : '发布'}
          </button>
        </div>
      </div>
    </div>
  )
}
