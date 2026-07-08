import { useEffect, useState } from 'react'
import { posts as postsApi } from '@oh-my-blog/client'
import type { Post, Pagination } from '@oh-my-blog/client'
import { PostCard } from '@/components/post-card'

export function HomePage() {
  const [postList, setPostList] = useState<Post[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      setLoading(true)
      setError(null)
      const res = await postsApi.list({ page: 1, limit: 10 })
      if (res.success) {
        setPostList(res.data ?? [])
        setPagination(res.pagination)
      } else {
        setError(res.message || '加载失败')
      }
      setLoading(false)
    }
    load()
  }, [])

  if (loading) {
    return (
      <div className="text-text-secondary text-center py-12">
        <p>$ loading...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-error text-center py-12">
        <p>Error: {error}</p>
      </div>
    )
  }

  if (postList.length === 0) {
    return (
      <div className="text-text-secondary text-center py-12">
        <p className="text-lg mb-2">$ ls posts/</p>
        <p>暂无文章，敬请期待</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="text-text-secondary text-sm mb-4">
        <span className="text-primary">$</span> cat README.md
      </div>
      {postList.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
      {pagination && pagination.pages > 1 && (
        <div className="text-center text-text-secondary text-sm pt-4">
          共 {pagination.total} 篇文章
        </div>
      )}
    </div>
  )
}
