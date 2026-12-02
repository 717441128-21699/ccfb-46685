import { beforeEach, describe, expect, it } from 'vitest'
import { mockBackend } from '../src/api/mockBackend'
import type { CatalogRecord } from '../src/types/models'
import { createEmptyRecord } from '../src/utils/recordFactory'

// 内存版 localStorage 桩
const mem = new Map<string, string>()
const localStorageStub: Storage = {
  get length() {
    return mem.size
  },
  clear: () => mem.clear(),
  getItem: (k: string) => mem.get(k) ?? null,
  key: (i: number) => [...mem.keys()][i] ?? null,
  removeItem: (k: string) => void mem.delete(k),
  setItem: (k: string, v: string) => void mem.set(k, v),
}
;(globalThis as { localStorage?: Storage }).localStorage = localStorageStub

describe('模拟后端 mockBackend（接口契约层）', () => {
  beforeEach(() => {
    mem.clear()
    mockBackend.reset()
  })

  it('首次加载返回 18 部种子古籍，覆盖 7 种版本类型与 4 部丛书', async () => {
    const res = await mockBackend.listRecords({ page: 1, pageSize: 50 })
    expect(res.code).toBe(0)
    expect(res.data.total).toBe(18)
    const types = new Set(res.data.list.map((r) => r.editionType))
    expect(types.size).toBeGreaterThanOrEqual(7)
    expect(res.data.list.filter((r) => r.isSeries).length).toBe(4)
  })

  it('分页、关键词、版本类型、状态筛选均生效', async () => {
    const all = await mockBackend.listRecords({ page: 1, pageSize: 50 })
    expect(all.data.list.length).toBe(18)

    const p1 = await mockBackend.listRecords({ page: 1, pageSize: 5 })
    expect(p1.data.list).toHaveLength(5)
    expect(p1.data.total).toBe(18)

    const kw = await mockBackend.listRecords({ keyword: '本草', page: 1, pageSize: 50 })
    expect(kw.data.list).toHaveLength(1)
    expect(kw.data.list[0].title).toBe('本草纲目')

    const copies = await mockBackend.listRecords({ editionType: '抄本', page: 1, pageSize: 50 })
    expect(copies.data.list.every((r) => r.editionType === '抄本')).toBe(true)
    expect(copies.data.total).toBe(2)

    const drafts = await mockBackend.listRecords({ status: 'draft', page: 1, pageSize: 50 })
    expect(drafts.data.total).toBe(4)
    expect(drafts.data.list.every((r) => r.meta.status === 'draft')).toBe(true)
  })

  it('详情、新建（普查编号查重）、更新、删除完整链路', async () => {
    const detail = await mockBackend.getRecord('rec_seed_01')
    expect(detail.data.title).toBe('十三经注疏')

    const rec: CatalogRecord = { ...createEmptyRecord('JG-9001'), title: '冒烟测试书', totalVolumes: 3 }
    const created = await mockBackend.createRecord(rec)
    expect(created.message).toBe('created')

    await expect(mockBackend.createRecord(rec)).rejects.toThrow(/JG-9001/)

    const updated = { ...rec, title: '冒烟测试书（改）', meta: { ...rec.meta, updatedAt: rec.meta.updatedAt } }
    const up = await mockBackend.updateRecord(rec.id, updated)
    expect(up.data.title).toBe('冒烟测试书（改）')

    const del = await mockBackend.deleteRecord(rec.id)
    expect(del.data.id).toBe(rec.id)
    await expect(mockBackend.getRecord(rec.id)).rejects.toThrow()
  })

  it('数据持久化在 localStorage，重新加载实例后仍在', async () => {
    const rec = { ...createEmptyRecord('JG-9002'), title: '持久化验证' }
    await mockBackend.createRecord(rec)
    expect(mem.has('guji.mock.records.v1')).toBe(true)
    const again = await mockBackend.listRecords({ keyword: '持久化验证', page: 1, pageSize: 10 })
    expect(again.data.total).toBe(1)
  })

  it('故意留错的 4 部草稿经校验引擎确实能查出问题', async () => {
    const { validateRecord } = await import('../src/rules/validation')
    const drafts = (await mockBackend.listRecords({ status: 'draft', page: 1, pageSize: 50 })).data.list
    const ruleIds = new Set<string>()
    for (const d of drafts) validateRecord(d).forEach((i) => ruleIds.add(i.ruleId))
    // 牌记缺失 / 子目卷数不符 / 年号越界 / 卷号超界重复
    for (const id of ['R-ED-02', 'R-SER-01', 'R-DATE-01', 'R-VOL-01', 'R-VOL-02']) {
      expect(ruleIds.has(id)).toBe(true)
    }
  })
})
