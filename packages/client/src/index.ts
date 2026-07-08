export { createClient } from './http.js'
export type { Client, ClientConfig } from './http.js'
export { createAuthClient } from './auth.js'
export { createPostsClient } from './posts.js'
export { createCategoriesClient } from './categories.js'
export { createUploadClient } from './upload.js'

// 创建默认 client 实例
import { createClient } from './http.js'
import { createAuthClient } from './auth.js'
import { createPostsClient } from './posts.js'
import { createCategoriesClient } from './categories.js'
import { createUploadClient } from './upload.js'

const client = createClient()

export const auth = createAuthClient(client)
export const posts = createPostsClient(client)
export const categories = createCategoriesClient(client)
export const upload = createUploadClient(client)

export * from './types.js'
