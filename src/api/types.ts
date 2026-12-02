import type { ApiResponse, CatalogRecord, ListQuery, PageResult } from '@/types/models'

/**
 * 著录服务统一契约。
 * 页面与 store 只依赖本接口；mockBackend / httpBackend 给出两套实现，
 * 通过 VITE_API_MODE 切换，换真实后端时页面代码不动。
 *
 * 约定 URL（http 实现按此对接）：
 *   GET    /records            查询参数 ListQuery（分页/筛选）
 *   GET    /records/:id        详情
 *   POST   /records            新建
 *   PUT    /records/:id        全量更新
 *   DELETE /records/:id        删除
 */
export interface CatalogApi {
  listRecords(query: ListQuery): Promise<ApiResponse<PageResult<CatalogRecord>>>
  getRecord(id: string): Promise<ApiResponse<CatalogRecord>>
  createRecord(record: CatalogRecord): Promise<ApiResponse<CatalogRecord>>
  updateRecord(id: string, record: CatalogRecord): Promise<ApiResponse<CatalogRecord>>
  deleteRecord(id: string): Promise<ApiResponse<{ id: string }>>
}
