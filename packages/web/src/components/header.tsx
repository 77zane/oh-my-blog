import { Link, NavLink } from 'react-router-dom'
import { ThemeToggle } from './theme-toggle'

export function Header() {
  return (
    <header className="border-b border-border bg-card">
      <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
        <Link to="/" className="text-xl font-bold text-primary no-underline">
          <span className="text-text-main">&lt;</span>
          oh-my-blog
          <span className="text-text-main"> /&gt;</span>
        </Link>

        <nav className="flex items-center gap-4">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `text-sm hover:text-primary transition-colors ${isActive ? 'text-primary' : 'text-text-secondary'}`
            }
          >
            首页
          </NavLink>
          <NavLink
            to="/categories"
            className={({ isActive }) =>
              `text-sm hover:text-primary transition-colors ${isActive ? 'text-primary' : 'text-text-secondary'}`
            }
          >
            分类
          </NavLink>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  )
}
