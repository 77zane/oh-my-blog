import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App } from './App'
// highlight.js 的 github-dark 主题（和我们的深色主题搭配）
import 'highlight.js/styles/github-dark.css'
import './index.css'

// basename 取 Vite 的 base 配置（生产环境为 /blog/，开发环境为 /）
// import.meta.env.BASE_URL 末尾带斜杠，BrowserRouter 的 basename 需要不带末尾斜杠的形式，但 React Router v6 会自动处理
const basename = import.meta.env.BASE_URL

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={basename}>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
