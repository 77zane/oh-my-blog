import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Edit, Trash2 } from 'lucide-react'
import { posts as postsApi } from '@oh-my-blog/client'
import type { Post, PostStatus } from '@oh-my-blog/client'
import { formatDate } from '@/lib/post-utils'

export function AdminPostsPage() {
  const [postList, setPostList] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<PostStatus | 'all'>('all')

  useEffect(() => {
    async function load() {
      setLoading(true)
      const res = await postsApi.list({ status: filter, page: 1, limit: 50 })
      if (res.success) {
        setPostList(res.data ?? [])
      }
      setLoading(false)
    }
    load()
  }, [filter])

  async function handleDelete(id: number, title: string) {
    if (!confirm(`确认删除文章「${title}」？此操作可恢复（软删除）。`)) return
    const res = await postsApi.delete(id)
    if (res.success) {
      setPostList((list) => list.filter((p) => p.id !== id))
    } else {
      alert(res.message || '删除失败')
    }
  }

  if (loading) {
    return <div className="text-text-secondary">$ loading...</div>
  }

  return (
    <div>
      {/* 顶部 */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-text-main">
          <span className="text-primary">$</span> 文章管理
        </h1>
        <Link
          to="/admin/posts/new"
          className="flex items-center gap-1 px-3 py-1.5 bg-primary text-primary-foreground rounded-md text-sm hover:opacity-90 transition-opacity"
        >
          <Plus className="w-4 h-4" />
          新建文章
        </Link>
      </div>

      {/* 筛选 */}
      <div className="flex gap-2 mb-4">
        {(['all', 'published', 'draft'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1 rounded-md text-sm border transition-colors ${
              filter === s
                ? 'border-primary text-primary bg-primary/10'
                : 'border-border text-text-secondary hover:text-text-main'
            }`}
          >
            {s === 'all' ? '全部' : s === 'published' ? '已发布' : '草稿'}
          </button>
        ))}
      </div>

      {/* 列表 */}
      {postList.length === 0 ? (
        <div className="text-text-secondary text-center py-12">
          暂无文章
        </div>
      ) : (
        <div className="border border-border rounded-md overflow-hidden">
          <table className="w-full">
            <thead className="bg-card border-b border-border">
              <tr className="text-left text-xs text-text-secondary">
                <th className="px-4 py-2 font-medium">标题</th>
                <th className="px-4 py-2 font-medium">分类</th>
                <th className="px-4 py-2 font-medium">状态</th>
                <th className="px-4 py-2 font-medium">创建时间</th>
                <th className="px-4 py-2 font-medium text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {postList.map((post) => (
                <tr key={post.id} className="border-b border-border last:border-0 hover:bg-card/50">
                  <td className="px-4 py-3 text-text-main text-sm">
                    {post.title}
                  </td>
                  <td className="px-4 py-3 text-text-secondary text-sm">
                    {post.categoryName ?? '-'}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-xs ${
                        post.status === 'published'
                          ? 'bg-success/20 text-success'
                          : 'bg-warning/20 text-warning'
                      }`}
                    >
                      {post.status === 'published' ? '已发布' : '草稿'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-text-secondary text-sm">
                    {formatDate(post.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Link
                        to={`/admin/posts/${post.id}/edit`}
                        className="p-1.5 rounded hover:bg-bg-dark text-text-secondary hover:text-primary transition-colors"
                        title="编辑"
                      >
                        <Edit className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => handleDelete(post.id, post.title)}
                        className="p-1.5 rounded hover:bg-bg-dark text-text-secondary hover:text-error transition-colors"
                        title="删除"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
