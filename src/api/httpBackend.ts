import type {
  ApiResponse,
  CatalogRecord,
  ListQuery,
  PageResult,
} from '@/types/models'
import type { CatalogApi } from './types'

const BASE = import.meta.env.VITE_API_BASE?.replace(/\/$/, '') ?? '/api'

async function request<T>(path: string, init?: RequestInit): Promise<ApiResponse<T>> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
  const body = (await res.json()) as ApiResponse<T>
  if (!res.ok || body.code !== 0) {
    throw new Error(body.message || `接口请求失败：HTTP ${res.status}`)
  }
  return body
}

function toQuery(q: ListQuery): string {
  const params = new URLSearchParams()
  Object.entries(q).forEach(([k, v]) => {
    if (v !== '' && v !== null && v !== undefined) params.set(k, String(v))
  })
  const s = params.toString()
  return s ? `?${s}` : ''
}

/** 真实后端实现：契约与 mockBackend 完全一致，后端就绪后改 VITE_API_MODE=http 即可 */
export const httpBackend: CatalogApi = {
  listRecords(query) {
    return request<PageResult<CatalogRecord>>(`/records${toQuery(query)}`)
  },
  getRecord(id) {
    return request<CatalogRecord>(`/records/${encodeURIComponent(id)}`)
  },
  createRecord(record) {
    return request<CatalogRecord>('/records', { method: 'POST', body: JSON.stringify(record) })
  },
  updateRecord(id, record) {
    return request<CatalogRecord>(`/records/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(record),
    })
  },
  deleteRecord(id) {
    return request<{ id: string }>(`/records/${encodeURIComponent(id)}`, { method: 'DELETE' })
  },
}
