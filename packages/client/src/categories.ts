import type { Client } from './http.js'
import type {
  Category,
  CreateCategoryParams,
  UpdateCategoryParams,
  ApiResponse,
} from './types.js'

export function createCategoriesClient(client: Client) {
  return {
    // 获取分类列表
    async list(): Promise<ApiResponse<Category[]>> {
      return client.get<Category[]>('/api/categories')
    },

    // 获取单分类
    async getById(id: number): Promise<ApiResponse<Category>> {
      return client.get<Category>(`/api/categories/${id}`)
    },

    // 创建分类
    async create(params: CreateCategoryParams): Promise<ApiResponse<Category>> {
      return client.post<Category>('/api/categories', params)
    },

    // 更新分类
    async update(id: number, params: UpdateCategoryParams): Promise<ApiResponse<Category>> {
      return client.put<Category>(`/api/categories/${id}`, params)
    },

    // 删除分类
    async delete(id: number): Promise<ApiResponse<null>> {
      return client.delete<null>(`/api/categories/${id}`)
    },
  }
}
