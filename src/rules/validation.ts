/**
 * 著录规则校验引擎
 * 纯函数、无 DOM 依赖，可在组件实时校验与提交前校验中复用，亦可单测。
 * 每条问题携带 ruleId，页面据此标注字段并链接到规则说明页对应条文。
 */
import { convertReignToGregorian } from './reignCalendar'
import { getRuleSpec } from './ruleCatalog'
import type { CatalogRecord, PersonInfo, SubItem } from '@/types/models'

export type IssueLevel = 'error' | 'warning'

export interface ValidationIssue {
  /** 对应 ruleCatalog 中的规则号 */
  ruleId: string
  level: IssueLevel
  /** 规范条文摘要 */
  spec: string
  /** 面向著录员的说明，含具体数值与修正建议 */
  message: string
  /**
   * 字段路径，供表单高亮定位：
   * 'title' | 'totalVolumes' | 'volumeEntries[2].volumeNo' | ...
   */
  field: string
}

function issue(
  ruleId: string,
  field: string,
  message: string,
): ValidationIssue {
  const spec = getRuleSpec(ruleId)
  return {
    ruleId,
    level: spec?.level ?? 'error',
    spec: spec?.spec ?? '',
    message,
    field,
  }
}

/** 递归求叶子子目卷数合计；卷数为空按 0 并由 R-SER-02 另行提示 */
function sumLeafVolumes(items: SubItem[]): { sum: number; leaves: number } {
  let sum = 0
  let leaves = 0
  for (const it of items) {
    if (it.children.length > 0) {
      const sub = sumLeafVolumes(it.children)
      sum += sub.sum
      leaves += sub.leaves
    } else {
      leaves += 1
      sum += it.volumes ?? 0
    }
  }
  return { sum, leaves }
}

/** 递归检查子目题名与空卷数，路径形如 subItems[0].children[1].title */
function checkSubItems(items: SubItem[], pathPrefix: string, out: ValidationIssue[]): void {
  items.forEach((it, i) => {
    const base = `${pathPrefix}[${i}]`
    if (!it.title.trim()) {
      out.push(issue('R-SER-02', `${base}.title`, '子目题名不得为空，请补题名或删除该空条目。'))
    }
    if (it.volumes === null || it.volumes === undefined) {
      out.push(
        issue(
          'R-SER-02',
          `${base}.volumes`,
          `子目“${it.title || '未命名'}”卷数未填；不可考者填 0 并在备注说明。`,
        ),
      )
    } else if (!Number.isInteger(it.volumes) || it.volumes < 0) {
      out.push(issue('R-SER-02', `${base}.volumes`, `子目“${it.title}”卷数须为不小于 0 的整数。`))
    }
    if (it.children.length > 0) {
      checkSubItems(it.children, `${base}.children`, out)
    }
  })
}

/** 著者生卒年核对（R-DATE-03） */
function checkAuthorLifespan(
  authors: PersonInfo[],
  year: number,
  field: string,
  out: ValidationIssue[],
): void {
  for (const a of authors) {
    if (!a.name.trim()) continue
    if (a.birthYear !== null && year < a.birthYear) {
      out.push(
        issue(
          'R-DATE-03',
          field,
          `版本年 ${year} 早于著者“${a.name}”生年 ${a.birthYear}，请核对纪年换算或版本鉴定。`,
        ),
      )
    }
    if (a.deathYear !== null && year > a.deathYear) {
      out.push(
        issue(
          'R-DATE-03',
          field,
          `版本年 ${year} 晚于著者“${a.name}”卒年 ${a.deathYear}，如系身后刊刻或后世重刊，请在版本说明中交代。`,
        ),
      )
    }
  }
}

/** 全量校验：返回全部问题（页面实时调用，按 field 去重渲染） */
export function validateRecord(record: CatalogRecord): ValidationIssue[] {
  const out: ValidationIssue[] = []
  const ed = record.editionType

  // ---- R-BASE-01 基本项 ----
  if (!record.censusNo.trim()) {
    out.push(issue('R-BASE-01', 'censusNo', '普查编号不得为空。'))
  }
  if (!record.title.trim()) {
    out.push(issue('R-BASE-01', 'title', '正题名不得为空。'))
  }
  if (record.totalVolumes === null || record.totalVolumes === undefined) {
    out.push(issue('R-BASE-01', 'totalVolumes', '总卷数不得为空；卷数不可考者填 0。'))
  } else if (!Number.isInteger(record.totalVolumes) || record.totalVolumes < 0) {
    out.push(issue('R-BASE-01', 'totalVolumes', '总卷数须为不小于 0 的整数。'))
  }
  if (!record.editionType) {
    out.push(issue('R-BASE-01', 'editionType', '版本类型不得为空。'))
  }
  if (!record.binding.type) {
    out.push(issue('R-BASE-01', 'binding.type', '装帧形式不得为空。'))
  }

  const total = record.totalVolumes ?? 0

  // ---- R-VOL-01 / 02 / 03 存缺卷 ----
  const seen = new Map<number, number>()
  record.volumeEntries.forEach((v, i) => {
    const field = `volumeEntries[${i}].volumeNo`
    if (!Number.isInteger(v.volumeNo) || v.volumeNo < 1) {
      out.push(issue('R-VOL-01', field, `第 ${i + 1} 条卷号须为不小于 1 的整数。`))
      return
    }
    if (record.totalVolumes && v.volumeNo > total) {
      out.push(
        issue(
          'R-VOL-01',
          field,
          `卷号 ${v.volumeNo} 超出总卷数 ${total}，请修改卷号或先调整总卷数。`,
        ),
      )
    }
    const prev = seen.get(v.volumeNo)
    if (prev !== undefined) {
      out.push(
        issue(
          'R-VOL-02',
          field,
          `卷号 ${v.volumeNo} 重复（与第 ${prev + 1} 条冲突），同一卷号只能著录一次。`,
        ),
      )
    } else {
      seen.set(v.volumeNo, i)
    }
  })
  if (total > 0) {
    const covered = new Set(record.volumeEntries.map((v) => v.volumeNo))
    const missing: number[] = []
    for (let n = 1; n <= total; n++) {
      if (!covered.has(n)) missing.push(n)
    }
    if (missing.length > 0) {
      out.push(
        issue(
          'R-VOL-03',
          'volumeEntries',
          `总卷数 ${total} 卷中尚有 ${missing.length} 卷未登记存缺：${formatMissing(missing)}。请补录，确系不详者在备注说明。`,
        ),
      )
    }
  }

  // ---- R-ED-* 版本类型专项 ----
  if (ed === '刻本') {
    if (record.artisans.length === 0) {
      out.push(
        issue(
          'R-ED-01',
          'artisans',
          '刻本未著录刻工。可考者补刻工姓名；不可考者请在备注注明“刻工无考”。',
        ),
      )
    } else if (record.artisans.some((a) => !a.name.trim())) {
      out.push(issue('R-ED-01', 'artisans', '存在刻工姓名为空的条目，请补全或删除。'))
    }
    if (record.colophons.length === 0) {
      const noted = /未见牌记|无牌记/.test(record.remark ?? '')
      out.push(
        issue(
          'R-ED-02',
          'colophons',
          noted
            ? '已在备注注明“未见牌记”，如确认无牌记可忽略本提示；否则请补录牌记。'
            : '刻本未填牌记。请补录牌记全文及位置；确无牌记者须在备注写明“未见牌记”。',
        ),
      )
    } else if (record.colophons.some((c) => !c.text.trim())) {
      out.push(issue('R-ED-02', 'colophons', '存在牌记内容为空的条目，请补全或删除。'))
    }
  }

  if ((ed === '抄本' || ed === '稿本') && !record.copyist?.trim()) {
    out.push(
      issue(
        'R-ED-03',
        'copyist',
        `${ed}须著录抄写人；不可考者填“抄写人无考”，不得留空。`,
      ),
    )
  }

  if (ed === '活字本' && !record.movableType) {
    out.push(issue('R-ED-04', 'movableType', '活字本未注明活字材质（木/铜/泥/锡/磁活字）。'))
  }

  if (ed === '稿本' && !record.manuscriptKind) {
    out.push(issue('R-BASE-01', 'manuscriptKind', '稿本须选择稿本类型（手稿本/清稿本/修改稿本/底稿本）。'))
  }

  // ---- R-DATE-01/02 年号纪年 ----
  let effectiveYear = record.gregorianYear ?? null
  if (record.reignYear && record.reignYear.reign) {
    const conv = convertReignToGregorian(record.reignYear.reign, record.reignYear.year)
    if (!conv.ok) {
      out.push(issue('R-DATE-01', 'reignYear.year', conv.error ?? '年号纪年换算失败。'))
    } else {
      effectiveYear = conv.gregorianYear ?? null
      if (
        record.gregorianYear !== null &&
        record.gregorianYear !== undefined &&
        record.gregorianYear !== conv.gregorianYear
      ) {
        out.push(
          issue(
            'R-DATE-02',
            'gregorianYear',
            `${record.reignYear.reign}${record.reignYear.year}年换算为公元 ${conv.gregorianYear} 年，与手填 ${record.gregorianYear} 年不一致，请更正。`,
          ),
        )
      }
    }
  }

  // ---- R-DATE-03 生卒年核对 ----
  if (effectiveYear !== null) {
    checkAuthorLifespan(record.authors, effectiveYear, 'gregorianYear', out)
  }

  // ---- R-SER-01/02 丛书子目 ----
  if (record.isSeries) {
    checkSubItems(record.subItems, 'subItems', out)
    const { sum, leaves } = sumLeafVolumes(record.subItems)
    if (leaves === 0) {
      out.push(issue('R-SER-01', 'subItems', '丛书至少须著录一条子目。'))
    } else if (sum !== total) {
      out.push(
        issue(
          'R-SER-01',
          'subItems',
          `叶子子目卷数合计为 ${sum} 卷，与丛书总卷数 ${total} 卷不一致，请核对各子目卷数或总卷数。`,
        ),
      )
    }
  }

  // ---- R-ITM-01 题跋 ----
  record.inscriptions.forEach((it, i) => {
    if (!it.author.trim() || !it.content.trim() || !it.kind) {
      out.push(
        issue(
          'R-ITM-01',
          `inscriptions[${i}]`,
          `第 ${i + 1} 条题跋信息不完整：类型、作者、内容均须填写，或删除该空条目。`,
        ),
      )
    }
  })

  // ---- R-ITM-02 印章 ----
  record.seals.forEach((s, i) => {
    if (!s.text.trim() || !s.kind) {
      out.push(
        issue(
          'R-ITM-02',
          `seals[${i}]`,
          `第 ${i + 1} 条印章信息不完整：印文与类型均须填写，或删除该空条目。`,
        ),
      )
    }
  })

  // ---- R-LAY-01 版式 ----
  const { halfFoldRows, charsPerRow } = record.layout
  if (halfFoldRows !== null && halfFoldRows !== undefined) {
    if (!Number.isInteger(halfFoldRows) || halfFoldRows <= 0) {
      out.push(issue('R-LAY-01', 'layout.halfFoldRows', '半叶行数须为正整数。'))
    }
  }
  if (charsPerRow !== null && charsPerRow !== undefined) {
    if (!Number.isInteger(charsPerRow) || charsPerRow <= 0) {
      out.push(issue('R-LAY-01', 'layout.charsPerRow', '每行字数须为正整数。'))
    }
  }

  // 著者空行提示
  record.authors.forEach((a, i) => {
    if (!a.name.trim()) {
      out.push(issue('R-BASE-01', `authors[${i}].name`, '著者姓名为空，请补全或删除该空条目。'))
    }
  })

  return out
}

function formatMissing(nums: number[]): string {
  if (nums.length <= 12) return nums.join('、')
  return `${nums.slice(0, 10).join('、')} …（共 ${nums.length} 卷）`
}

/** 提交门禁：存在 error 级别问题即拒绝提交；warning 不阻断 */
export function getBlockingIssues(issues: ValidationIssue[]): ValidationIssue[] {
  return issues.filter((i) => i.level === 'error')
}

/** 按字段路径聚合，供表单查询某字段的问题 */
export function issuesByField(issues: ValidationIssue[]): Map<string, ValidationIssue[]> {
  const map = new Map<string, ValidationIssue[]>()
  for (const i of issues) {
    const key = i.field.replace(/\[\d+\].*$/, (m) => m)
    const list = map.get(key) ?? []
    list.push(i)
    map.set(key, list)
    // 同时挂到集合根字段，如 volumeEntries[2].volumeNo → volumeEntries
    const root = key.split('[')[0]
    if (root !== key) {
      const rootList = map.get(root) ?? []
      rootList.push(i)
      map.set(root, rootList)
    }
  }
  return map
}
