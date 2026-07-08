import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { categories as categoriesApi } from '@oh-my-blog/client'
import type { Category } from '@oh-my-blog/client'

export function CategoriesPage() {
  const [categoryList, setCategoryList] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      setLoading(true)
      setError(null)
      const res = await categoriesApi.list()
      if (res.success) {
        setCategoryList(res.data ?? [])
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

  return (
    <div>
      <div className="text-text-secondary text-sm mb-4">
        <span className="text-primary">$</span> ls categories/
      </div>

      {categoryList.length === 0 ? (
        <div className="text-text-secondary text-center py-12">
          <p>暂无分类</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {categoryList.map((cat) => (
            <Link
              key={cat.id}
              to={`/categories/${cat.id}`}
              className="block border border-border bg-card rounded-md p-4 hover:border-primary transition-colors no-underline"
            >
              <h3 className="text-lg font-bold text-text-main hover:text-primary transition-colors">
                # {cat.name}
              </h3>
              <p className="text-sm text-text-secondary mt-1">
                {cat.postCount ?? 0} 篇文章
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
