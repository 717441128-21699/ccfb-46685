import { defineStore } from 'pinia'
import { catalogApi } from '@/api'
import type { CatalogRecord } from '@/types/models'
import { createEmptyRecord } from '@/utils/recordFactory'
import { deepClone, nowIso } from '@/utils/id'

const DRAFT_PREFIX = 'guji.draft.'
const INDEX_KEY = 'guji.draft.index'

interface DraftMeta {
  recordId: string
  censusNo: string
  title: string
  savedAt: string
}

function readIndex(): DraftMeta[] {
  try {
    return JSON.parse(localStorage.getItem(INDEX_KEY) ?? '[]') as DraftMeta[]
  } catch {
    return []
  }
}

function writeIndex(list: DraftMeta[]): void {
  localStorage.setItem(INDEX_KEY, JSON.stringify(list))
}

export const useEditorStore = defineStore('editor', {
  state: () => ({
    record: null as CatalogRecord | null,
    /** 服务端原始副本，用于判断是否有未保存修改 */
    serverSnapshot: null as CatalogRecord | null,
    loading: false,
    saving: false,
    error: '',
    lastSavedAt: '',
    /** 进入编辑页时检测到的本地草稿 */
    pendingDraft: null as DraftMeta | null,
  }),

  getters: {
    isDirty(state): boolean {
      if (!state.record) return false
      return JSON.stringify(state.record) !== JSON.stringify(state.serverSnapshot)
    },
  },

  actions: {
    listDrafts(): DraftMeta[] {
      return readIndex().sort((a, b) => b.savedAt.localeCompare(a.savedAt))
    },

    draftKey(recordId: string): string {
      return `${DRAFT_PREFIX}${recordId}`
    },

    async load(id: string) {
      this.loading = true
      this.error = ''
      this.pendingDraft = null
      try {
        // 先看有没有未提交的本地草稿
        const draftRaw = localStorage.getItem(this.draftKey(id))
        if (draftRaw) {
          const meta = readIndex().find((d) => d.recordId === id) ?? null
          this.pendingDraft = meta
        }
        const res = await catalogApi.getRecord(id)
        this.serverSnapshot = deepClone(res.data)
        this.record = deepClone(res.data)
      } catch (e) {
        this.error = e instanceof Error ? e.message : '加载记录失败'
      } finally {
        this.loading = false
      }
    },

    /** 新建模式：空白记录，同时带一份空白快照 */
    beginNew() {
      const rec = createEmptyRecord(this.nextCensusNo())
      this.record = rec
      this.serverSnapshot = deepClone(rec)
      this.pendingDraft = null
      this.error = ''
    },

    nextCensusNo(): string {
      const SEQ_KEY = 'guji.census.seq'
      // 种子数据占 JG-0001 ~ JG-0018，新记录从 19 起，持久化自增避免重号
      const seq = Math.max(19, Number(localStorage.getItem(SEQ_KEY) ?? '19') + 1)
      localStorage.setItem(SEQ_KEY, String(seq))
      return `JG-${String(seq).padStart(4, '0')}`
    },

    /** 使用本地草稿覆盖当前记录（恢复现场） */
    restoreDraft() {
      if (!this.record) return
      const raw = localStorage.getItem(this.draftKey(this.record.id))
      if (!raw) return
      try {
        this.record = JSON.parse(raw) as CatalogRecord
      } catch {
        this.discardDraft()
      }
    },

    discardDraft() {
      if (!this.record) return
      const id = this.record.id
      localStorage.removeItem(this.draftKey(id))
      writeIndex(readIndex().filter((d) => d.recordId !== id))
      this.pendingDraft = null
    },

    /** 防抖自动保存草稿：关浏览器再回来可接着填 */
    saveDraft() {
      if (!this.record) return
      const rec = this.record
      localStorage.setItem(this.draftKey(rec.id), JSON.stringify(rec))
      const idx = readIndex().filter((d) => d.recordId !== rec.id)
      idx.push({
        recordId: rec.id,
        censusNo: rec.censusNo,
        title: rec.title || '（未题名）',
        savedAt: nowIso(),
      })
      writeIndex(idx)
      this.lastSavedAt = nowIso()
    },

    async submit(status: 'draft' | 'submitted') {
      if (!this.record) throw new Error('没有可提交的记录')
      this.saving = true
      this.error = ''
      try {
        const payload: CatalogRecord = {
          ...deepClone(this.record),
          meta: {
            ...this.record.meta,
            updatedAt: nowIso(),
            status,
          },
        }
        const exists = this.serverSnapshot?.id === payload.id
        const res = exists
          ? await catalogApi.updateRecord(payload.id, payload)
          : await catalogApi.createRecord(payload)
        this.record = deepClone(res.data)
        this.serverSnapshot = deepClone(res.data)
        this.discardDraft()
        return res.data
      } finally {
        this.saving = false
      }
    },
  },
})
