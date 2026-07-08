// 从 Markdown 内容提取摘要
// 策略：剥掉 Markdown 语法，取前 N 个字符
export function extractExcerpt(markdown: string, maxLength = 200): string {
  let text = markdown

  // 移除代码块
  text = text.replace(/```[\s\S]*?```/g, '')
  // 移除行内代码
  text = text.replace(/`[^`]*`/g, '')
  // 移除图片
  text = text.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
  // 移除链接，保留文本
  text = text.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
  // 移除标题标记
  text = text.replace(/^#+\s*/gm, '')
  // 移除粗体/斜体
  text = text.replace(/\*\*([^*]*)\*\*/g, '$1')
  text = text.replace(/\*([^*]*)\*/g, '$1')
  text = text.replace(/__([^_]*)__/g, '$1')
  text = text.replace(/_([^_]*)_/g, '$1')
  // 移除引用标记
  text = text.replace(/^>\s*/gm, '')
  // 移除列表标记
  text = text.replace(/^[\s]*[-+*]\s+/gm, '')
  text = text.replace(/^[\s]*\d+\.\s+/gm, '')
  // 移除水平分割线
  text = text.replace(/^---+$/gm, '')
  // 移除 HTML 标签
  text = text.replace(/<[^>]+>/g, '')
  // 压缩空白
  text = text.replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim()

  if (text.length <= maxLength) return text
  return text.slice(0, maxLength).trimEnd() + '...'
}

// 格式化日期
export function formatDate(isoString: string): string {
  const date = new Date(isoString)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// 估算阅读时长（按 200 字/分钟）
export function estimateReadingTime(content: string): number {
  // 中文按字符数，英文按单词数，这里简单处理：统一按字符数
  const charCount = content.replace(/\s/g, '').length
  return Math.max(1, Math.ceil(charCount / 400))
}
