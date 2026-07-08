import { useEffect, useState } from 'react'
import { Plus, Edit, Trash2, Check, X } from 'lucide-react'
import { categories as categoriesApi } from '@oh-my-blog/client'
import type { Category } from '@oh-my-blog/client'

export function AdminCategoriesPage() {
  const [categoryList, setCategoryList] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editingName, setEditingName] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    load()
  }, [])

  async function load() {
    setLoading(true)
    const res = await categoriesApi.list()
    if (res.success) {
      setCategoryList(res.data ?? [])
    }
    setLoading(false)
  }

  async function handleCreate() {
    if (!newName.trim()) return
    setError(null)
    const res = await categoriesApi.create({ name: newName.trim() })
    if (res.success) {
      setNewName('')
      setCreating(false)
      await load()
    } else {
      setError(res.message || '创建失败')
    }
  }

  async function handleUpdate(id: number) {
    if (!editingName.trim()) return
    setError(null)
    const res = await categoriesApi.update(id, { name: editingName.trim() })
    if (res.success) {
      setEditingId(null)
      setEditingName('')
      await load()
    } else {
      setError(res.message || '更新失败')
    }
  }

  async function handleDelete(id: number, name: string, count: number) {
    const msg = count > 0
      ? `分类「${name}」下有 ${count} 篇文章，删除后文章将变为无分类。确认删除？`
      : `确认删除分类「${name}」？`
    if (!confirm(msg)) return
    setError(null)
    const res = await categoriesApi.delete(id)
    if (res.success) {
      await load()
    } else {
      setError(res.message || '删除失败')
    }
  }

  if (loading) {
    return <div className="text-text-secondary">$ loading...</div>
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-text-main">
          <span className="text-primary">$</span> 分类管理
        </h1>
        <button
          onClick={() => setCreating(true)}
          className="flex items-center gap-1 px-3 py-1.5 bg-primary text-primary-foreground rounded-md text-sm hover:opacity-90"
        >
          <Plus className="w-4 h-4" />
          新建分类
        </button>
      </div>

      {error && (
        <div className="mb-4 text-sm text-error bg-error/10 border border-error/30 rounded-md px-3 py-2">
          <span className="text-error">Error:</span> {error}
        </div>
      )}

      {/* 创建表单 */}
      {creating && (
        <div className="mb-4 flex items-center gap-2 p-3 border border-border bg-card rounded-md">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="分类名称"
            autoFocus
            className="flex-1 px-3 py-1.5 bg-bg border border-border rounded-md text-text-main focus:outline-none focus:border-primary"
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreate()
              if (e.key === 'Escape') {
                setCreating(false)
                setNewName('')
              }
            }}
          />
          <button
            onClick={handleCreate}
            className="p-1.5 rounded text-success hover:bg-bg-dark"
            title="确认"
          >
            <Check className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setCreating(false)
              setNewName('')
            }}
            className="p-1.5 rounded text-text-secondary hover:bg-bg-dark"
            title="取消"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 列表 */}
      {categoryList.length === 0 ? (
        <div className="text-text-secondary text-center py-12">
          暂无分类
        </div>
      ) : (
        <div className="border border-border rounded-md overflow-hidden">
          <table className="w-full">
            <thead className="bg-card border-b border-border">
              <tr className="text-left text-xs text-text-secondary">
                <th className="px-4 py-2 font-medium">名称</th>
                <th className="px-4 py-2 font-medium">文章数</th>
                <th className="px-4 py-2 font-medium text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {categoryList.map((cat) => (
                <tr key={cat.id} className="border-b border-border last:border-0 hover:bg-card/50">
                  <td className="px-4 py-3 text-sm">
                    {editingId === cat.id ? (
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        autoFocus
                        className="px-2 py-1 bg-bg border border-primary rounded text-text-main focus:outline-none"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleUpdate(cat.id)
                          if (e.key === 'Escape') {
                            setEditingId(null)
                            setEditingName('')
                          }
                        }}
                      />
                    ) : (
                      <span className="text-text-main"># {cat.name}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-text-secondary text-sm">
                    {cat.postCount ?? 0}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {editingId === cat.id ? (
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => handleUpdate(cat.id)}
                          className="p-1.5 rounded hover:bg-bg-dark text-success"
                          title="确认"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            setEditingId(null)
                            setEditingName('')
                          }}
                          className="p-1.5 rounded hover:bg-bg-dark text-text-secondary"
                          title="取消"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => {
                            setEditingId(cat.id)
                            setEditingName(cat.name)
                          }}
                          className="p-1.5 rounded hover:bg-bg-dark text-text-secondary hover:text-primary"
                          title="编辑"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(cat.id, cat.name, cat.postCount ?? 0)}
                          className="p-1.5 rounded hover:bg-bg-dark text-text-secondary hover:text-error"
                          title="删除"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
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
