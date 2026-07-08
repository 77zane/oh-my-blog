import { Routes, Route } from 'react-router-dom'
import { GuestLayout } from '@/layouts/guest-layout'
import { AdminLayout } from '@/layouts/admin-layout'
import { HomePage } from '@/pages/guest/home-page'
import { PostDetailPage } from '@/pages/guest/post-detail-page'
import { CategoriesPage } from '@/pages/guest/categories-page'
import { CategoryDetailPage } from '@/pages/guest/category-detail-page'
import { NotFoundPage } from '@/pages/guest/not-found-page'
import { LoginPage } from '@/pages/admin/login-page'
import { AdminPostsPage } from '@/pages/admin/posts-page'
import { PostEditPage } from '@/pages/admin/post-edit-page'
import { AdminCategoriesPage } from '@/pages/admin/categories-page'

export function App() {
  return (
    <Routes>
      {/* 访客端 */}
      <Route element={<GuestLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/posts/:slug" element={<PostDetailPage />} />
        <Route path="/categories" element={<CategoriesPage />} />
        <Route path="/categories/:id" element={<CategoryDetailPage />} />
      </Route>

      {/* 管理端 */}
      <Route path="/admin/login" element={<LoginPage />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route path="posts" element={<AdminPostsPage />} />
        <Route path="posts/new" element={<PostEditPage />} />
        <Route path="posts/:id/edit" element={<PostEditPage />} />
        <Route path="categories" element={<AdminCategoriesPage />} />
      </Route>

      {/* 404 */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
