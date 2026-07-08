import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/lib/use-theme'

export function ThemeToggle() {
  const { theme, toggle } = useTheme()

  return (
    <button
      onClick={toggle}
      className="p-2 rounded-md border border-border bg-card hover:bg-bg-dark transition-colors"
      aria-label="切换主题"
      title={theme === 'dark' ? '切换到浅色' : '切换到深色'}
    >
      {theme === 'dark' ? (
        <Sun className="w-4 h-4 text-primary" />
      ) : (
        <Moon className="w-4 h-4 text-primary" />
      )}
    </button>
  )
}
