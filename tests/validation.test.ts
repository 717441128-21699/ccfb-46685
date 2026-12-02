import { describe, expect, it } from 'vitest'
import { getBlockingIssues, validateRecord } from '../src/rules/validation'
import type { CatalogRecord } from '../src/types/models'
import { createEmptyRecord, buildFullVolumeEntries } from '../src/utils/recordFactory'

function validBase(): CatalogRecord {
  const r = createEmptyRecord('JG-T001')
  r.title = '测试古籍'
  r.totalVolumes = 10
  r.editionType = '刻本'
  r.binding.type = '线装'
  r.volumeEntries = buildFullVolumeEntries(10, [])
  r.artisans = [{ id: 'a1', name: '张某', scope: '全书' }]
  r.colophons = [{ id: 'c1', text: '某某堂梓行', position: '卷末' }]
  r.authors = [{ name: '测试作者', dynasty: '清', birthYear: 1700, deathYear: 1760, role: '撰' }]
  return r
}

describe('存缺卷校验 R-VOL-01 / R-VOL-02 / R-VOL-03', () => {
  it('卷号超出总卷数 → R-VOL-01', () => {
    const r = validBase()
    r.volumeEntries.push({ id: 'x', volumeNo: 11, status: '存' })
    const issues = validateRecord(r)
    expect(issues.some((i) => i.ruleId === 'R-VOL-01')).toBe(true)
  })
  it('卷号重复 → R-VOL-02', () => {
    const r = validBase()
    r.volumeEntries.push({ id: 'x', volumeNo: 5, status: '缺' })
    const issues = validateRecord(r)
    expect(issues.some((i) => i.ruleId === 'R-VOL-02')).toBe(true)
  })
  it('未覆盖全部卷次 → R-VOL-03 警告', () => {
    const r = validBase()
    r.volumeEntries = r.volumeEntries.filter((v) => v.volumeNo !== 7)
    const issues = validateRecord(r)
    const warn = issues.find((i) => i.ruleId === 'R-VOL-03')
    expect(warn).toBeDefined()
    expect(warn?.level).toBe('warning')
  })
  it('完整且不重复时无存缺卷问题', () => {
    const issues = validateRecord(validBase())
    expect(issues.some((i) => i.ruleId.startsWith('R-VOL'))).toBe(false)
  })
})

describe('刻本专项 R-ED-01 / R-ED-02', () => {
  it('刻本无牌记且备注未说明 → R-ED-02 阻断错误', () => {
    const r = validBase()
    r.colophons = []
    const issues = validateRecord(r)
    const ed02 = issues.find((i) => i.ruleId === 'R-ED-02')
    expect(ed02).toBeDefined()
    expect(ed02?.level).toBe('error')
    expect(getBlockingIssues(issues).some((i) => i.ruleId === 'R-ED-02')).toBe(true)
  })
  it('备注写明“未见牌记”后仍提示但文案不同', () => {
    const r = validBase()
    r.colophons = []
    r.remark = '未见牌记'
    const ed02 = validateRecord(r).find((i) => i.ruleId === 'R-ED-02')
    expect(ed02?.message).toContain('未见牌记')
  })
  it('刻本无刻工 → R-ED-01 警告但不阻断', () => {
    const r = validBase()
    r.artisans = []
    const ed01 = validateRecord(r).find((i) => i.ruleId === 'R-ED-01')
    expect(ed01?.level).toBe('warning')
  })
})

describe('抄本切换与字段保留（模型层验证）', () => {
  it('切到抄本后刻工/牌记数据仍在记录中，且不再触发刻本规则，改触发抄写人规则', () => {
    const r = validBase()
    r.editionType = '抄本'
    // 数据未删除
    expect(r.artisans).toHaveLength(1)
    expect(r.colophons).toHaveLength(1)
    const issues = validateRecord(r)
    expect(issues.some((i) => i.ruleId === 'R-ED-02')).toBe(false)
    const ed03 = issues.find((i) => i.ruleId === 'R-ED-03')
    expect(ed03?.level).toBe('error')
    // 切回刻本，规则恢复
    r.editionType = '刻本'
    expect(validateRecord(r).some((i) => i.ruleId === 'R-ED-02')).toBe(false) // 牌记还在，故无问题
    r.colophons = []
    expect(validateRecord(r).some((i) => i.ruleId === 'R-ED-02')).toBe(true)
  })
})

describe('年号与生卒年 R-DATE-01 / 02 / 03', () => {
  it('年号越界 → R-DATE-01', () => {
    const r = validBase()
    r.reignYear = { reign: '康熙', year: 65 }
    r.gregorianYear = 1726
    expect(validateRecord(r).some((i) => i.ruleId === 'R-DATE-01')).toBe(true)
  })
  it('手填公元年与换算不一致 → R-DATE-02', () => {
    const r = validBase()
    r.reignYear = { reign: '乾隆', year: 39 }
    r.gregorianYear = 1800
    expect(validateRecord(r).some((i) => i.ruleId === 'R-DATE-02')).toBe(true)
  })
  it('版本年晚于卒年 → R-DATE-03 警告', () => {
    const r = validBase()
    r.reignYear = { reign: '乾隆', year: 39 } // 1774，作者卒于 1760
    r.gregorianYear = 1774
    const d03 = validateRecord(r).find((i) => i.ruleId === 'R-DATE-03')
    expect(d03?.level).toBe('warning')
    expect(d03?.message).toContain('卒年')
  })
})

describe('丛书子目卷数合计 R-SER-01 / R-SER-02', () => {
  it('叶子子目卷数之和与总卷数不一致 → R-SER-01', () => {
    const r = validBase()
    r.isSeries = true
    r.totalVolumes = 10
    r.subItems = [
      { id: 's1', title: '甲编', volumes: 6, children: [], note: '' },
      { id: 's2', title: '乙编', volumes: 3, children: [], note: '' },
    ]
    const ser = validateRecord(r).find((i) => i.ruleId === 'R-SER-01')
    expect(ser?.message).toContain('9')
    expect(ser?.message).toContain('10')
  })
  it('嵌套子目只累加叶子，合计一致则通过', () => {
    const r = validBase()
    r.isSeries = true
    r.totalVolumes = 10
    r.subItems = [
      {
        id: 'g1',
        title: '经部',
        volumes: null,
        children: [
          { id: 'c1', title: '书一', volumes: 4, children: [], note: '' },
          { id: 'c2', title: '书二', volumes: 6, children: [], note: '' },
        ],
        note: '',
      },
    ]
    expect(validateRecord(r).some((i) => i.ruleId === 'R-SER-01')).toBe(false)
  })
  it('子目题名为空 → R-SER-02', () => {
    const r = validBase()
    r.isSeries = true
    r.subItems = [{ id: 's1', title: '   ', volumes: 10, children: [], note: '' }]
    expect(validateRecord(r).some((i) => i.ruleId === 'R-SER-02')).toBe(true)
  })
})

describe('题跋印章条目 R-ITM-01 / R-ITM-02', () => {
  it('题跋残条报错，补全后消失', () => {
    const r = validBase()
    r.inscriptions = [{ id: 'i1', kind: '跋', author: '', content: '', dateText: '' }]
    expect(validateRecord(r).some((i) => i.ruleId === 'R-ITM-01')).toBe(true)
    r.inscriptions[0].author = '某人'
    r.inscriptions[0].content = '内容'
    expect(validateRecord(r).some((i) => i.ruleId === 'R-ITM-01')).toBe(false)
  })
  it('印章缺印文报错', () => {
    const r = validBase()
    r.seals = [{ id: 's1', kind: '藏书印', text: '', position: '', owner: '' }]
    expect(validateRecord(r).some((i) => i.ruleId === 'R-ITM-02')).toBe(true)
  })
})

describe('提交门禁', () => {
  it('存在 error 时阻断，warning 不阻断', () => {
    const r = validBase()
    r.colophons = [] // R-ED-02 error
    expect(getBlockingIssues(validateRecord(r)).length).toBeGreaterThan(0)
    const ok = validBase()
    ok.artisans = [] // R-ED-01 warning only
    expect(getBlockingIssues(validateRecord(ok))).toHaveLength(0)
  })
})
