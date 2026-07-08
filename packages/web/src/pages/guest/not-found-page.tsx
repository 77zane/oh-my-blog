import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="text-center py-16">
      <p className="text-6xl font-bold text-primary mb-4">404</p>
      <p className="text-text-secondary mb-6">
        <span className="text-error">$</span> cd /not-found
      </p>
      <p className="text-text-main mb-6">页面不存在</p>
      <Link to="/" className="text-primary hover:underline">
        ← 返回首页
      </Link>
    </div>
  )
}
