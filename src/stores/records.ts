import { defineStore } from 'pinia'
import { catalogApi } from '@/api'
import type { CatalogRecord, EditionType, BindingType, ListQuery } from '@/types/models'

interface ListState {
  records: CatalogRecord[]
  total: number
  query: ListQuery
  loading: boolean
  error: string
}

export const useRecordsStore = defineStore('records', {
  state: (): ListState => ({
    records: [],
    total: 0,
    query: {
      keyword: '',
      editionType: '',
      binding: '',
      status: '',
      page: 1,
      pageSize: 8,
    },
    loading: false,
    error: '',
  }),

  getters: {
    totalPages(state): number {
      return Math.max(1, Math.ceil(state.total / state.query.pageSize))
    },
  },

  actions: {
    async fetchList() {
      this.loading = true
      this.error = ''
      try {
        const res = await catalogApi.listRecords(this.query)
        this.records = res.data.list
        this.total = res.data.total
      } catch (e) {
        this.error = e instanceof Error ? e.message : '加载列表失败'
      } finally {
        this.loading = false
      }
    },

    setKeyword(kw: string) {
      this.query.keyword = kw
      this.query.page = 1
    },
    setEdition(t: EditionType | '') {
      this.query.editionType = t
      this.query.page = 1
    },
    setBinding(b: BindingType | '') {
      this.query.binding = b
      this.query.page = 1
    },
    setStatus(s: 'draft' | 'submitted' | '') {
      this.query.status = s
      this.query.page = 1
    },
    setPage(page: number) {
      this.query.page = Math.min(Math.max(1, page), this.totalPages)
    },

    async remove(id: string) {
      await catalogApi.deleteRecord(id)
      if (this.records.length === 1 && this.query.page > 1) {
        this.query.page -= 1
      }
      await this.fetchList()
    },
  },
})
