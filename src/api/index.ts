import type { CatalogApi } from './types'
import { mockBackend } from './mockBackend'
import { httpBackend } from './httpBackend'

export * from './types'
export { mockBackend } from './mockBackend'
export { httpBackend } from './httpBackend'

const mode = import.meta.env.VITE_API_MODE ?? 'mock'

/** 全站唯一入口：页面只 import { catalogApi } from '@/api' */
export const catalogApi: CatalogApi = mode === 'http' ? httpBackend : mockBackend

export const apiMode = mode
