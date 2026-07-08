import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { categories as categoriesApi, posts as postsApi } from '@oh-my-blog/client'
import type { Category, Post } from '@oh-my-blog/client'
import { PostCard } from '@/components/post-card'

export function CategoryDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [category, setCategory] = useState<Category | null>(null)
  const [postList, setPostList] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    async function load() {
      setLoading(true)
      setError(null)
      const catId = Number(id)
      const [catRes, postsRes] = await Promise.all([
        categoriesApi.getById(catId),
        postsApi.list({ categoryId: catId, page: 1, limit: 50 }),
      ])
      if (catRes.success && catRes.data) {
        setCategory(catRes.data)
      } else {
        setError(catRes.message || '分类不存在')
      }
      if (postsRes.success) {
        setPostList(postsRes.data ?? [])
      }
      setLoading(false)
    }
    load()
  }, [id])

  if (loading) {
    return (
      <div className="text-text-secondary text-center py-12">
        <p>$ loading...</p>
      </div>
    )
  }

  if (error || !category) {
    return (
      <div className="text-center py-12">
        <p className="text-error mb-4">$ cat: {error || '分类不存在'}</p>
        <Link to="/categories" className="text-primary hover:underline">
          ← 返回分类列表
        </Link>
      </div>
    )
  }

  return (
    <div>
      <Link to="/categories" className="inline-block text-sm text-text-secondary hover:text-primary mb-6">
        ← 返回分类列表
      </Link>

      <header className="mb-8">
        <div className="text-text-secondary text-sm mb-2">
          <span className="text-primary">$</span> cd categories/
        </div>
        <h1 className="text-3xl font-bold text-text-main">
          # {category.name}
        </h1>
        <p className="text-text-secondary mt-2 text-sm">
          共 {category.postCount ?? postList.length} 篇文章
        </p>
      </header>

      {postList.length === 0 ? (
        <div className="text-text-secondary text-center py-12">
          <p>该分类下暂无文章</p>
        </div>
      ) : (
        <div className="space-y-4">
          {postList.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </div>
  )
}
