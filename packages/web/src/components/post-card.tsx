import { Link } from 'react-router-dom'
import type { Post } from '@oh-my-blog/client'
import { extractExcerpt, formatDate, estimateReadingTime } from '@/lib/post-utils'

interface PostCardProps {
  post: Post
}

export function PostCard({ post }: PostCardProps) {
  const excerpt = extractExcerpt(post.content)
  const readingTime = estimateReadingTime(post.content)

  return (
    <article className="border border-border bg-card rounded-md p-5 hover:border-primary transition-colors">
      <Link to={`/posts/${post.slug}`} className="no-underline">
        <h2 className="text-xl font-bold text-text-main hover:text-primary transition-colors mb-2">
          {post.title}
        </h2>
      </Link>

      <div className="flex items-center gap-3 text-xs text-text-secondary mb-3">
        <time>{formatDate(post.createdAt)}</time>
        <span>·</span>
        <span>{readingTime} 分钟阅读</span>
        {post.categoryName && (
          <>
            <span>·</span>
            <Link to={`/categories/${post.categoryId}`} className="text-primary">
              # {post.categoryName}
            </Link>
          </>
        )}
      </div>

      <p className="text-text-secondary text-sm leading-relaxed line-clamp-3">
        {excerpt}
      </p>

      <Link
        to={`/posts/${post.slug}`}
        className="inline-block mt-3 text-sm text-primary hover:underline"
      >
        阅读全文 →
      </Link>
    </article>
  )
}
