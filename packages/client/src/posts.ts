import type { Client } from './http.js'
import type {
  Post,
  CreatePostParams,
  UpdatePostParams,
  ListPostsParams,
  PaginatedResponse,
  ApiResponse,
} from './types.js'

export function createPostsClient(client: Client) {
  return {
    // 获取文章列表
    async list(params?: ListPostsParams): Promise<PaginatedResponse<Post>> {
      return client.get<Post[]>('/api/posts', params as Record<string, unknown>) as Promise<PaginatedResponse<Post>>
    },

    // 获取单篇文章
    async getBySlug(slug: string): Promise<ApiResponse<Post>> {
      return client.get<Post>(`/api/posts/${slug}`)
    },

    // 创建文章
    async create(params: CreatePostParams): Promise<ApiResponse<Post>> {
      return client.post<Post>('/api/posts', params)
    },

    // 更新文章
    async update(id: number, params: UpdatePostParams): Promise<ApiResponse<Post>> {
      return client.put<Post>(`/api/posts/${id}`, params)
    },

    // 删除文章（软删除）
    async delete(id: number): Promise<ApiResponse<null>> {
      return client.delete<null>(`/api/posts/${id}`)
    },
  }
}
