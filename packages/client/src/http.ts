import type { ApiResponse } from './types.js'

// Client 配置
export interface ClientConfig {
  baseURL: string
  headers?: Record<string, string>
}

// 默认配置
// 浏览器环境：使用 import.meta.env.BASE_URL（Vite 注入，等于 vite.config.ts 的 base）
//   - 生产部署到子路径时 base='/blog/'，去掉末尾斜杠后为 '/blog'，与 API 路径 '/api/xxx' 拼接得到 '/blog/api/xxx'
//   - 本地开发 base='/'，去掉末尾斜杠后为 ''，与 '/api/xxx' 拼接得到 '/api/xxx'
// 注意：必须去掉末尾斜杠，否则 baseURL='/blog/' + path='/api/posts' 会得到 '/blog//api/posts'（双斜杠）
// Node 环境（集成测试）：使用 API_BASE_URL 环境变量或默认 http://localhost:3001
const browserBaseURL = (import.meta.env.BASE_URL ?? '').replace(/\/$/, '')
const defaultConfig: ClientConfig = {
  baseURL:
    typeof window !== 'undefined'
      ? browserBaseURL
      : (process.env.API_BASE_URL || 'http://localhost:3001'),
}

// 简单的 Cookie 存储（用于 Node 环境的集成测试）
// 浏览器环境会自动通过 credentials: 'include' 管理 cookie
class CookieJar {
  private cookies: Map<string, string> = new Map()

  // 从 Set-Cookie 响应头提取并存储 cookie
  capture(response: Response): void {
    // Node 的 undici fetch 把多个 Set-Cookie 合并成一个字符串（用逗号分隔）
    // 但单 cookie 的属性也用分号分隔，所以先按 set-cookie 解析
    const setCookie = response.headers.get('set-cookie')
    if (!setCookie) return

    // 处理可能合并的多个 cookie（简单处理：按 ", " 分割，但要小心 expires 里的逗号）
    // MVP 阶段只有一个 session cookie，所以直接解析整个字符串的第一段
    const segments = setCookie.split(';')

    // 第一段是 name=value
    const firstPart = segments[0].trim()
    const eqIdx = firstPart.indexOf('=')
    if (eqIdx < 0) return

    const name = firstPart.slice(0, eqIdx).trim()
    const value = firstPart.slice(eqIdx + 1).trim()
    if (!name) return

    // 检查是否有 Max-Age=0 或 expires 为过去时间，表示删除 cookie
    const isDeleted = segments.some((s) => {
      const lower = s.toLowerCase().trim()
      return lower.startsWith('max-age=0') || lower === 'max-age=-1'
    })

    if (isDeleted || !value) {
      this.cookies.delete(name)
    } else {
      this.cookies.set(name, value)
    }
  }

  // 生成 Cookie 请求头
  toHeader(): string | undefined {
    if (this.cookies.size === 0) return undefined
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join('; ')
  }

  clear(): void {
    this.cookies.clear()
  }
}

// HTTP 请求封装
async function request<T>(
  path: string,
  options: RequestInit,
  config: ClientConfig,
  jar: CookieJar,
): Promise<ApiResponse<T>> {
  const url = `${config.baseURL}${path}`

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...config.headers,
    ...(options.headers as Record<string, string>),
  }

  // 注入 cookie
  const cookieHeader = jar.toHeader()
  if (cookieHeader) {
    headers['Cookie'] = cookieHeader
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  })

  // 捕获响应中的 set-cookie
  jar.capture(response)

  const data = await response.json().catch(() => ({
    success: false,
    message: '响应解析失败',
  }))

  return data as ApiResponse<T>
}

// 创建 client 实例
export function createClient(config: Partial<ClientConfig> = {}) {
  const mergedConfig: ClientConfig = { ...defaultConfig, ...config }
  const jar = new CookieJar()

  return {
    config: mergedConfig,
    cookieJar: jar,

    async get<T>(path: string, params?: Record<string, unknown>): Promise<ApiResponse<T>> {
      const search = params
        ? `?${new URLSearchParams(
            Object.entries(params)
              .filter(([, v]) => v !== undefined && v !== null)
              .map(([k, v]) => [k, String(v)]),
          ).toString()}`
        : ''
      return request<T>(`${path}${search}`, { method: 'GET' }, mergedConfig, jar)
    },

    async post<T>(path: string, body?: unknown): Promise<ApiResponse<T>> {
      return request<T>(
        path,
        {
          method: 'POST',
          body: body ? JSON.stringify(body) : undefined,
        },
        mergedConfig,
        jar,
      )
    },

    async put<T>(path: string, body?: unknown): Promise<ApiResponse<T>> {
      return request<T>(
        path,
        {
          method: 'PUT',
          body: body ? JSON.stringify(body) : undefined,
        },
        mergedConfig,
        jar,
      )
    },

    async delete<T>(path: string): Promise<ApiResponse<T>> {
      return request<T>(path, { method: 'DELETE' }, mergedConfig, jar)
    },

    async upload<T>(path: string, formData: FormData): Promise<ApiResponse<T>> {
      const url = `${mergedConfig.baseURL}${path}`
      const headers: Record<string, string> = { ...mergedConfig.headers }

      const cookieHeader = jar.toHeader()
      if (cookieHeader) {
        headers['Cookie'] = cookieHeader
      }

      const response = await fetch(url, {
        method: 'POST',
        body: formData,
        headers,
        credentials: 'include',
      })

      jar.capture(response)

      const data = await response.json().catch(() => ({
        success: false,
        message: '响应解析失败',
      }))

      return data as ApiResponse<T>
    },
  }
}

export type Client = ReturnType<typeof createClient>
