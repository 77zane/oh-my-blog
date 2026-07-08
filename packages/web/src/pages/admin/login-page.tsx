import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { auth } from '@oh-my-blog/client'

export function LoginPage() {
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 已登录则跳转
  useEffect(() => {
    async function check() {
      const res = await auth.me()
      if (res.success) {
        navigate('/admin/posts', { replace: true })
      }
    }
    check()
  }, [navigate])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!username || !password) {
      setError('请输入用户名和密码')
      return
    }

    setLoading(true)
    setError(null)

    const res = await auth.login({ username, password })
    if (res.success) {
      navigate('/admin/posts', { replace: true })
    } else {
      setError(res.message || '登录失败')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg px-4">
      <div className="w-full max-w-sm">
        {/* 头部 */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-primary mb-2">
            <span className="text-text-main">&lt;</span>
            oh-my-blog
            <span className="text-text-main"> /&gt;</span>
          </h1>
          <p className="text-text-secondary text-sm">
            <span className="text-primary">$</span> login --admin
          </p>
        </div>

        {/* 登录表单 */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-text-secondary mb-1">
              用户名
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={loading}
              placeholder="admin"
              className="w-full px-3 py-2 bg-card border border-border rounded-md text-text-main focus:outline-none focus:border-primary transition-colors"
              autoComplete="username"
            />
          </div>

          <div>
            <label className="block text-sm text-text-secondary mb-1">
              密码
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              placeholder="••••••"
              className="w-full px-3 py-2 bg-card border border-border rounded-md text-text-main focus:outline-none focus:border-primary transition-colors"
              autoComplete="current-password"
            />
          </div>

          {error && (
            <div className="text-sm text-error bg-error/10 border border-error/30 rounded-md px-3 py-2">
              <span className="text-error">Error:</span> {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 bg-primary text-primary-foreground rounded-md hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {loading ? '$ authenticating...' : '$ login'}
          </button>
        </form>

        {/* 返回首页 */}
        <p className="text-center text-xs text-text-secondary mt-6">
          <a href="/" className="hover:text-primary transition-colors">← 返回首页</a>
        </p>
      </div>
    </div>
  )
}
