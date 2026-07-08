import { createClient } from '../src/index.js'
import type { ClientConfig } from '../src/http.js'

// 默认测试配置：指向本地 API
export const testConfig: ClientConfig = {
  baseURL: process.env.API_BASE_URL || 'http://localhost:3001',
}

export function makeClient() {
  return createClient(testConfig)
}

// 工具：等待 API 就绪
export async function waitForApi(timeoutMs = 10000): Promise<void> {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${testConfig.baseURL}/`)
      if (res.ok) return
    } catch {
      // 忽略，继续重试
    }
    await new Promise((r) => setTimeout(r, 300))
  }
  throw new Error(`API 在 ${timeoutMs}ms 内未就绪`)
}
