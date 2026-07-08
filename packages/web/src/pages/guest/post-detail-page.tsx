import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import { posts as postsApi } from '@oh-my-blog/client'
import type { Post } from '@oh-my-blog/client'
import { formatDate, estimateReadingTime } from '@/lib/post-utils'

export function PostDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const [post, setPost] = useState<Post | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!slug) return
    async function load() {
      setLoading(true)
      setError(null)
      const res = await postsApi.getBySlug(slug!)
      if (res.success && res.data) {
        setPost(res.data)
      } else {
        setError(res.message || '文章不存在')
      }
      setLoading(false)
    }
    load()
  }, [slug])

  if (loading) {
    return (
      <div className="text-text-secondary text-center py-12">
        <p>$ loading...</p>
      </div>
    )
  }

  if (error || !post) {
    return (
      <div className="text-center py-12">
        <p className="text-error mb-4">$ cat: {error || '文章不存在'}</p>
        <Link to="/" className="text-primary hover:underline">
          ← 返回首页
        </Link>
      </div>
    )
  }

  return (
    <article className="max-w-3xl mx-auto">
      {/* 返回链接 */}
      <Link to="/" className="inline-block text-sm text-text-secondary hover:text-primary mb-6">
        ← 返回首页
      </Link>

      {/* 文章头部 */}
      <header className="mb-8 pb-6 border-b border-border">
        <h1 className="text-3xl font-bold text-text-main mb-3">{post.title}</h1>
        <div className="flex items-center gap-3 text-sm text-text-secondary">
          <time>{formatDate(post.createdAt)}</time>
          <span>·</span>
          <span>{estimateReadingTime(post.content)} 分钟阅读</span>
          {post.categoryName && (
            <>
              <span>·</span>
              <Link to={`/categories/${post.categoryId}`} className="text-primary">
                # {post.categoryName}
              </Link>
            </>
          )}
        </div>
      </header>

      {/* 文章正文 */}
      <div className="prose">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeHighlight]}
        >
          {post.content}
        </ReactMarkdown>
      </div>

      {/* 底部 */}
      <footer className="mt-12 pt-6 border-t border-border text-center text-text-secondary text-sm">
        <p>&lt;/&gt; EOF</p>
      </footer>
    </article>
  )
}
