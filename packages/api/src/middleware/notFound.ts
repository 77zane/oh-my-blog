import type { NotFoundHandler } from 'hono'

export const notFoundHandler: NotFoundHandler = (c) => {
  return c.json(
    {
      success: false,
      message: `路径不存在: ${c.req.method} ${c.req.path}`,
    },
    404,
  )
}
