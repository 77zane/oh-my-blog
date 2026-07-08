import { useState, useEffect } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { FileText, FolderTree, LogOut, ExternalLink } from 'lucide-react'
import { auth } from '@oh-my-blog/client'

export function AdminLayout() {
  const navigate = useNavigate()
  const [username, setUsername] = useState<string>('')

  // 检查登录状态
  useEffect(() => {
    async function checkAuth() {
      const res = await auth.me()
      if (!res.success) {
        navigate('/admin/login', { replace: true })
      } else if (res.data) {
        setUsername(res.data.username)
      }
    }
    checkAuth()
  }, [navigate])

  async function handleLogout() {
    await auth.logout()
    navigate('/admin/login', { replace: true })
  }

  const navItems = [
    { to: '/admin/posts', label: '文章管理', icon: FileText },
    { to: '/admin/categories', label: '分类管理', icon: FolderTree },
  ]

  return (
    <div className="min-h-screen flex flex-col bg-bg">
      {/* 顶部栏 */}
      <header className="border-b border-border bg-card">
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="text-primary font-bold">
              <span className="text-text-main">&lt;</span>
              oh-my-blog
              <span className="text-text-main">/&gt;</span>
              <span className="text-text-secondary ml-2">admin</span>
            </span>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="text-xs text-text-secondary hover:text-primary flex items-center gap-1"
            >
              <ExternalLink className="w-3 h-3" />
              访客端
            </a>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-text-secondary">@{username}</span>
            <button
              onClick={handleLogout}
              className="p-2 rounded-md border border-border hover:border-error hover:text-error transition-colors"
              title="登出"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex">
        {/* 侧边栏 */}
        <aside className="w-56 border-r border-border bg-card p-4">
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors ${
                      isActive
                        ? 'bg-bg-dark text-primary border border-primary/30'
                        : 'text-text-secondary hover:text-text-main hover:bg-bg-dark'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </NavLink>
              )
            })}
          </nav>
        </aside>

        {/* 内容区 */}
        <main className="flex-1 p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
