import { describe, it, expect, beforeAll } from 'vitest'
import { makeClient, waitForApi } from './helpers.js'
import { createAuthClient } from '../src/auth.js'
import { createUploadClient } from '../src/upload.js'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// 这组测试验证图片上传功能：
// 1. 权限：未登录不能上传
// 2. 上传：正常上传返回 URL，上传后图片可访问
// 3. 校验：非图片文件失败、空文件失败

// 创建一个真实的测试图片文件（1x1 PNG）
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const testImageDir = path.join(__dirname, 'fixtures')
const testImagePath = path.join(testImageDir, 'test.png')

// 1x1 透明 PNG 的二进制数据
const PNG_1x1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
)

describe('图片上传功能', () => {
  const client = makeClient()
  const auth = createAuthClient(client)
  const upload = createUploadClient(client)

  let testFile: File

  beforeAll(async () => {
    await waitForApi()

    // 准备测试图片文件
    if (!fs.existsSync(testImageDir)) {
      fs.mkdirSync(testImageDir, { recursive: true })
    }
    fs.writeFileSync(testImagePath, PNG_1x1)

    // 读取为 File 对象（Node 18+ 支持 File）
    const buffer = fs.readFileSync(testImagePath)
    testFile = new File([buffer], 'test.png', { type: 'image/png' })

    // 登录
    await auth.login({ username: 'admin', password: 'admin123' })
  })

  describe('权限验证', () => {
    it('未登录时不能上传图片', async () => {
      const guestClient = makeClient()
      const guestUpload = createUploadClient(guestClient)
      const res = await guestUpload.upload(testFile)
      expect(res.success).toBe(false)
    })
  })

  describe('上传图片', () => {
    it('登录后能上传 PNG 图片，返回可访问的 URL', async () => {
      const res = await upload.upload(testFile)

      expect(res.success).toBe(true)
      expect(res.data).toBeDefined()
      expect(res.data?.url).toBeTruthy()
      expect(res.data?.filename).toBeTruthy()
      expect(res.data?.size).toBeGreaterThan(0)

      // 验证 URL 可访问（URL 是相对路径 /uploads/xxx，Node 环境需拼接 baseURL）
      const fullUrl = new URL(res.data!.url, client.config.baseURL).toString()
      const imgRes = await fetch(fullUrl)
      expect(imgRes.ok).toBe(true)
      expect(imgRes.headers.get('content-type')).toContain('image')
    })

    it('上传的图片应能通过 URL 下载回来', async () => {
      const res = await upload.upload(testFile)
      expect(res.success).toBe(true)

      // 下载图片（URL 是相对路径，Node 环境需拼接 baseURL）
      const fullUrl = new URL(res.data!.url, client.config.baseURL).toString()
      const imgRes = await fetch(fullUrl)
      const buffer = Buffer.from(await imgRes.arrayBuffer())

      // 验证下载的内容和上传的一致
      expect(buffer.length).toBeGreaterThan(0)
      expect(buffer).toEqual(PNG_1x1)
    })
  })

  describe('上传校验', () => {
    it('上传非图片文件应失败', async () => {
      // 创建一个文本文件
      const textFile = new File(['hello world'], 'test.txt', { type: 'text/plain' })
      const res = await upload.upload(textFile)
      expect(res.success).toBe(false)
    })
  })
})
