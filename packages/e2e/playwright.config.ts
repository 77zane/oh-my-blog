import { defineConfig, devices } from '@playwright/test'

/**
 * Playwright E2E 测试配置
 *
 * 运行流程：
 *   1. webServer.api 启动后端（端口 3001）
 *   2. webServer.web 启动前端（端口 5173，代理 /api → 3001）
 *   3. 全局 setup：重置数据库到 seed 状态，保证测试隔离
 *   4. 运行测试
 *   5. 全局 teardown：清理临时数据
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: false, // E2E 测试涉及数据库，串行更安全
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1, // 单线程，避免数据库冲突
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'pnpm --filter @oh-my-blog/api dev',
      url: 'http://localhost:3001/api/me',
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
    {
      command: 'pnpm --filter @oh-my-blog/web dev',
      url: 'http://localhost:5173',
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
  ],
})
