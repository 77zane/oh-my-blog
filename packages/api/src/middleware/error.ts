import type { MiddlewareHandler } from 'hono'

// 全局错误处理中间件
export const errorHandler = (): MiddlewareHandler => async (c, next) => {
  try {
    await next()
  } catch (err) {
    console.error('[API Error]', err)

    const message = err instanceof Error ? err.message : '服务器内部错误'

    return c.json(
      {
        success: false,
        message,
      },
      500,
    )
  }
}
