// API 响应通用类型
export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  message?: string
}

// 分页响应类型
export interface Pagination {
  page: number
  limit: number
  total: number
  pages: number
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: Pagination
}

// 用户类型
export interface User {
  id: number
  username: string
  createdAt: string
  updatedAt: string
}

// 分类类型
export interface Category {
  id: number
  name: string
  postCount?: number
  createdAt: string
  updatedAt: string
}

// 文章类型
export type PostStatus = 'draft' | 'published'

export interface Post {
  id: number
  title: string
  content: string
  slug: string
  categoryId: number | null
  categoryName?: string | null
  status: PostStatus
  createdAt: string
  updatedAt: string
}

// 图片类型
export interface Image {
  id: number
  filename: string
  originalName: string
  url: string
  size: number
  createdAt: string
}

// 请求参数类型
export interface LoginParams {
  username: string
  password: string
}

export interface CreatePostParams {
  title: string
  content: string
  slug?: string
  categoryId?: number | null
  status?: PostStatus
}

export interface UpdatePostParams {
  title?: string
  content?: string
  slug?: string
  categoryId?: number | null
  status?: PostStatus
}

export interface CreateCategoryParams {
  name: string
}

export interface UpdateCategoryParams {
  name: string
}

export interface ListPostsParams {
  status?: PostStatus | 'all'
  categoryId?: number
  page?: number
  limit?: number
}
