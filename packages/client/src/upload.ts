import type { Client } from './http.js'
import type { Image, ApiResponse } from './types.js'

export function createUploadClient(client: Client) {
  return {
    // 上传图片
    async upload(file: File): Promise<ApiResponse<Image>> {
      const formData = new FormData()
      formData.append('file', file)
      return client.upload<Image>('/api/upload', formData)
    },
  }
}
