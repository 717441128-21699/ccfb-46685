import type { CatalogRecord, VolumeEntry } from '@/types/models'
import { genId, nowIso } from './id'

/** 新建空白著录记录 */
export function createEmptyRecord(censusNo = ''): CatalogRecord {
  return {
    id: genId('rec'),
    censusNo,
    title: '',
    totalVolumes: null,
    callNo: '',
    isSeries: false,
    authors: [],
    editionType: '刻本',
    editionNote: '',
    reignYear: null,
    gregorianYear: null,
    publishPlace: '',
    publisher: '',
    movableType: '',
    manuscriptKind: '',
    copyist: '',
    copyYear: null,
    artisans: [],
    colophons: [],
    layout: {
      halfFoldRows: null,
      charsPerRow: null,
      frameSize: '',
      banxin: '',
      border: '',
    },
    binding: {
      type: '线装',
      volumes: null,
      size: '',
      note: '',
    },
    volumeEntries: [],
    inscriptions: [],
    seals: [],
    subItems: [],
    remark: '',
    meta: {
      createdBy: '当前著录员',
      createdAt: nowIso(),
      updatedAt: nowIso(),
      status: 'draft',
    },
  }
}

/** 按总卷数一键生成“存”卷条目，已有的卷号保留原状态 */
export function buildFullVolumeEntries(
  total: number,
  existing: VolumeEntry[],
): VolumeEntry[] {
  const map = new Map(existing.map((v) => [v.volumeNo, v]))
  const result: VolumeEntry[] = []
  for (let n = 1; n <= total; n++) {
    const old = map.get(n)
    result.push(old ? { ...old } : { id: genId('vol'), volumeNo: n, status: '存', note: '' })
  }
  return result
}
