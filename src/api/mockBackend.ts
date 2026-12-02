import type {
  ApiResponse,
  CatalogRecord,
  ListQuery,
  PageResult,
} from '@/types/models'
import { buildSeedRecords } from './seedData'
import { deepClone } from '@/utils/id'
import type { CatalogApi } from './types'

const STORAGE_KEY = 'guji.mock.records.v1'

/** 模拟网络延迟，让页面的 loading 状态与真实环境一致 */
function delay<T>(value: T, ms = 280): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms))
}

function ok<T>(data: T, message = 'ok'): ApiResponse<T> {
  return { code: 0, message, data }
}

function fail(code: number, message: string): Promise<never> {
  return Promise.reject(Object.assign(new Error(message), { code }))
}

class MockBackend implements CatalogApi {
  private load(): CatalogRecord[] {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      try {
        return JSON.parse(raw) as CatalogRecord[]
      } catch {
        // 数据损坏时回退到种子数据
      }
    }
    const seed = buildSeedRecords()
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed))
    return seed
  }

  private save(records: CatalogRecord[]): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
  }

  /** 测试与“重置演示数据”用 */
  reset(): void {
    localStorage.removeItem(STORAGE_KEY)
  }

  async listRecords(query: ListQuery): Promise<ApiResponse<PageResult<CatalogRecord>>> {
    let list = this.load().map(deepClone)

    if (query.keyword?.trim()) {
      const kw = query.keyword.trim().toLowerCase()
      list = list.filter(
        (r) =>
          r.title.toLowerCase().includes(kw) ||
          r.censusNo.toLowerCase().includes(kw) ||
          (r.callNo ?? '').toLowerCase().includes(kw) ||
          r.authors.some((a) => a.name.toLowerCase().includes(kw)),
      )
    }
    if (query.editionType) list = list.filter((r) => r.editionType === query.editionType)
    if (query.binding) list = list.filter((r) => r.binding.type === query.binding)
    if (query.status) list = list.filter((r) => r.meta.status === query.status)

    list.sort((a, b) => b.meta.updatedAt.localeCompare(a.meta.updatedAt))
    const total = list.length
    const start = (query.page - 1) * query.pageSize
    const page = list.slice(start, start + query.pageSize)

    return delay(
      ok({
        list: page,
        total,
        page: query.page,
        pageSize: query.pageSize,
      }),
    )
  }

  async getRecord(id: string): Promise<ApiResponse<CatalogRecord>> {
    const found = this.load().find((r) => r.id === id)
    if (!found) return fail(404, `记录 ${id} 不存在（可能已被删除）`)
    return delay(ok(deepClone(found)))
  }

  async createRecord(record: CatalogRecord): Promise<ApiResponse<CatalogRecord>> {
    const all = this.load()
    if (all.some((r) => r.censusNo === record.censusNo)) {
      return fail(409, `普查编号 ${record.censusNo} 已存在，请改用其他编号`)
    }
    all.push(deepClone(record))
    this.save(all)
    return delay(ok(deepClone(record), 'created'), 200)
  }

  async updateRecord(id: string, record: CatalogRecord): Promise<ApiResponse<CatalogRecord>> {
    const all = this.load()
    const idx = all.findIndex((r) => r.id === id)
    if (idx < 0) return fail(404, `记录 ${id} 不存在`)
    if (all.some((r) => r.censusNo === record.censusNo && r.id !== id)) {
      return fail(409, `普查编号 ${record.censusNo} 与其他记录冲突`)
    }
    all[idx] = deepClone(record)
    this.save(all)
    return delay(ok(deepClone(record), 'updated'))
  }

  async deleteRecord(id: string): Promise<ApiResponse<{ id: string }>> {
    const all = this.load()
    const next = all.filter((r) => r.id !== id)
    if (next.length === all.length) return fail(404, `记录 ${id} 不存在`)
    this.save(next)
    return delay(ok({ id }, 'deleted'), 150)
  }
}

export const mockBackend = new MockBackend()
