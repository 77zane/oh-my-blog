import type { Client } from './http.js'
import type { LoginParams, User, ApiResponse } from './types.js'

export function createAuthClient(client: Client) {
  return {
    // 登录
    async login(params: LoginParams): Promise<ApiResponse<User>> {
      return client.post<User>('/api/login', params)
    },

    // 登出
    async logout(): Promise<ApiResponse<null>> {
      return client.post<null>('/api/logout')
    },

    // 获取当前用户
    async me(): Promise<ApiResponse<User>> {
      return client.get<User>('/api/me')
    },
  }
}
