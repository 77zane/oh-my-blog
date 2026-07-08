import { prisma } from '../src/lib/prisma.js'
import { hashPassword } from '../src/lib/auth.js'

async function main() {
  // 1. 确保管理员账号存在
  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      passwordHash: await hashPassword('admin123'),
    },
  })
  console.log(`✓ 管理员账号: ${admin.username} (id: ${admin.id})`)

  // 2. 创建示例分类
  const techCat = await prisma.category.upsert({
    where: { name: '技术' },
    update: {},
    create: { name: '技术' },
  })

  const lifeCat = await prisma.category.upsert({
    where: { name: '随笔' },
    update: {},
    create: { name: '随笔' },
  })

  console.log(`✓ 分类: ${techCat.name}, ${lifeCat.name}`)

  // 3. 创建示例文章（如果不存在）
  const samplePosts = [
    {
      title: 'Hello World - 我的第一篇博客',
      slug: 'hello-world',
      content: `# Hello World

欢迎来到我的博客！这是一个用 **TypeScript + Hono + React** 构建的极客风格博客系统。

## 技术栈

- **前端**：React + Vite + Tailwind CSS
- **后端**：Hono + Prisma + PostgreSQL
- **Monorepo**：pnpm workspace + turbo

## 代码示例

\`\`\`typescript
function greet(name: string): string {
  return \`Hello, \${name}!\`
}

console.log(greet('World'))
// 输出: Hello, World!
\`\`\`

## 为什么写博客？

> 写作是最好的学习方式。

技术博客不仅是分享知识的地方，更是**沉淀思考**的方式。每写一篇文章，都是对知识的重新梳理。

## 下一步

- [x] 搭建博客系统
- [ ] 持续写作
- [ ] 分享给更多人

Happy coding! 🚀`,
      categoryName: '技术',
      status: 'published',
    },
    {
      title: 'TypeScript 类型体操入门',
      slug: 'typescript-type-gymnastics',
      content: `# TypeScript 类型体操入门

TypeScript 的类型系统是图灵完备的，意味着你可以在类型层面做任何计算。

## 条件类型

\`\`\`typescript
type IsString<T> = T extends string ? true : false

type A = IsString<'hello'>  // true
type B = IsString<42>       // false
\`\`\`

## 映射类型

\`\`\`typescript
type Readonly<T> = {
  readonly [P in keyof T]: T[P]
}

interface User {
  id: number
  name: string
}

type ReadonlyUser = Readonly<User>
// { readonly id: number; readonly name: string }
\`\`\`

## 实战：Tuple 转 Object

\`\`\`typescript
type TupleToObject<T extends readonly (string | number)[]> = {
  [P in T[number]]: P
}

const tuple = ['a', 'b', 'c'] as const
type Obj = TupleToObject<typeof tuple>
// { a: 'a'; b: 'b'; c: 'c' }
\`\`\`

类型体操的魅力在于，你可以在**不写任何运行时代码**的情况下，完成复杂的逻辑推导。`,
      categoryName: '技术',
      status: 'published',
    },
    {
      title: '我的开发工具清单',
      slug: 'my-dev-tools',
      content: `# 我的开发工具清单

工欲善其事，必先利其器。分享我日常使用的开发工具。

## 编辑器

**VS Code** + 以下插件：
- ESLint
- Prettier
- Tailwind CSS IntelliSense
- Prisma

## 终端

**Windows Terminal** + **PowerShell 7**

| 工具 | 用途 |
|------|------|
| git | 版本控制 |
| pnpm | 包管理 |
| docker | 容器化 |
| curl | API 测试 |

## 浏览器

**Chrome** + DevTools 是前端调试神器。

## 设计工具

**Figma** 做设计稿，**Excalidraw** 画架构图。

## 总结

> 工具是手段，不是目的。

选工具的关键是**顺手**，不要盲目追新。`,
      categoryName: '随笔',
      status: 'published',
    },
  ]

  for (const post of samplePosts) {
    const existing = await prisma.post.findUnique({ where: { slug: post.slug } })
    if (existing) {
      console.log(`✓ 文章已存在: ${post.title}`)
      continue
    }

    const category = await prisma.category.findUnique({ where: { name: post.categoryName } })
    const created = await prisma.post.create({
      data: {
        title: post.title,
        slug: post.slug,
        content: post.content,
        status: post.status,
        categoryId: category?.id ?? null,
      },
    })
    console.log(`✓ 创建文章: ${created.title} (id: ${created.id})`)
  }
}

main()
  .catch((e) => {
    console.error('Seed 失败:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
