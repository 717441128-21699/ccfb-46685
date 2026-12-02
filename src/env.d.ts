/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

interface ImportMetaEnv {
  /** mock = 本地模拟接口；http = 调用真实后端 */
  readonly VITE_API_MODE?: 'mock' | 'http'
  /** 真实后端基础地址，如 https://lib.example.edu.cn/api */
  readonly VITE_API_BASE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
