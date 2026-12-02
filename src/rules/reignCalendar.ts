/**
 * 年号纪年 ↔ 公元年换算
 * 数据取常见明清及以前年号；元年记为 1，year=N 即该年号第 N 年。
 * 同一年内改元的情况按通行著录习惯取新年号整年。
 */

export interface ReignInfo {
  /** 朝代 */
  dynasty: string
  /** 年号 */
  reign: string
  /** 元年对应的公元年 */
  startYear: number
  /** 年号最后一年对应的公元年（含） */
  endYear: number
}

/** 按朝代时间倒序排列的年号表（明清为主，兼顾普查常见本） */
export const REIGN_TABLE: ReignInfo[] = [
  // 清
  { dynasty: '清', reign: '宣统', startYear: 1909, endYear: 1911 },
  { dynasty: '清', reign: '光绪', startYear: 1875, endYear: 1908 },
  { dynasty: '清', reign: '同治', startYear: 1862, endYear: 1874 },
  { dynasty: '清', reign: '咸丰', startYear: 1851, endYear: 1861 },
  { dynasty: '清', reign: '道光', startYear: 1821, endYear: 1850 },
  { dynasty: '清', reign: '嘉庆', startYear: 1796, endYear: 1820 },
  { dynasty: '清', reign: '乾隆', startYear: 1736, endYear: 1795 },
  { dynasty: '清', reign: '雍正', startYear: 1723, endYear: 1735 },
  { dynasty: '清', reign: '康熙', startYear: 1662, endYear: 1722 },
  { dynasty: '清', reign: '顺治', startYear: 1644, endYear: 1661 },
  // 明
  { dynasty: '明', reign: '崇祯', startYear: 1628, endYear: 1644 },
  { dynasty: '明', reign: '天启', startYear: 1621, endYear: 1627 },
  { dynasty: '明', reign: '万历', startYear: 1573, endYear: 1620 },
  { dynasty: '明', reign: '隆庆', startYear: 1567, endYear: 1572 },
  { dynasty: '明', reign: '嘉靖', startYear: 1522, endYear: 1566 },
  { dynasty: '明', reign: '正德', startYear: 1506, endYear: 1521 },
  { dynasty: '明', reign: '弘治', startYear: 1488, endYear: 1505 },
  { dynasty: '明', reign: '成化', startYear: 1465, endYear: 1487 },
  { dynasty: '明', reign: '天顺', startYear: 1457, endYear: 1464 },
  { dynasty: '明', reign: '景泰', startYear: 1450, endYear: 1457 },
  { dynasty: '明', reign: '正统', startYear: 1436, endYear: 1449 },
  { dynasty: '明', reign: '宣德', startYear: 1426, endYear: 1435 },
  { dynasty: '明', reign: '洪熙', startYear: 1425, endYear: 1425 },
  { dynasty: '明', reign: '永乐', startYear: 1403, endYear: 1424 },
  { dynasty: '明', reign: '建文', startYear: 1399, endYear: 1402 },
  { dynasty: '明', reign: '洪武', startYear: 1368, endYear: 1398 },
  // 元
  { dynasty: '元', reign: '至正', startYear: 1341, endYear: 1370 },
  { dynasty: '元', reign: '至元', startYear: 1335, endYear: 1340 },
  { dynasty: '元', reign: '元统', startYear: 1333, endYear: 1335 },
  { dynasty: '元', reign: '天历', startYear: 1328, endYear: 1330 },
  { dynasty: '元', reign: '大德', startYear: 1297, endYear: 1307 },
  { dynasty: '元', reign: '至元(前)', startYear: 1264, endYear: 1294 },
  // 宋
  { dynasty: '宋', reign: '咸淳', startYear: 1265, endYear: 1274 },
  { dynasty: '宋', reign: '景定', startYear: 1260, endYear: 1264 },
  { dynasty: '宋', reign: '淳祐', startYear: 1241, endYear: 1252 },
  { dynasty: '宋', reign: '嘉定', startYear: 1208, endYear: 1224 },
  { dynasty: '宋', reign: '淳熙', startYear: 1174, endYear: 1189 },
  { dynasty: '宋', reign: '绍兴', startYear: 1131, endYear: 1162 },
  // 唐
  { dynasty: '唐', reign: '天祐', startYear: 904, endYear: 907 },
  { dynasty: '唐', reign: '乾符', startYear: 874, endYear: 879 },
  { dynasty: '唐', reign: '开成', startYear: 836, endYear: 840 },
  { dynasty: '唐', reign: '大和', startYear: 827, endYear: 835 },
  { dynasty: '唐', reign: '元和', startYear: 806, endYear: 820 },
  { dynasty: '唐', reign: '贞元', startYear: 785, endYear: 805 },
  { dynasty: '唐', reign: '开元', startYear: 713, endYear: 741 },
]

/** 数字中文写法（支持到“九十九”，足够年号纪年使用） */
const CN_DIGITS: Record<string, number> = {
  零: 0,
  一: 1,
  二: 2,
  两: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
  十: 10,
}

/** 将“元 / 一 / 十 / 二十三 / 三十九”等中文纪年解析为数字 */
export function parseChineseYearNumber(text: string): number | null {
  const t = text.trim()
  if (!t) return null
  if (t === '元' || t === '正') return 1
  // 纯阿拉伯数字
  if (/^\d+$/.test(t)) return Number(t)
  // 十X
  if (t.startsWith('十')) {
    const rest = t.slice(1)
    if (!rest) return 10
    const d = CN_DIGITS[rest]
    return d === undefined ? null : 10 + d
  }
  // X十 / X十Y
  const shiIndex = t.indexOf('十')
  if (shiIndex > 0) {
    const tens = CN_DIGITS[t.slice(0, shiIndex)]
    if (tens === undefined) return null
    const rest = t.slice(shiIndex + 1)
    if (!rest) return tens * 10
    const ones = CN_DIGITS[rest]
    return ones === undefined ? null : tens * 10 + ones
  }
  // 单字
  const single = CN_DIGITS[t]
  return single === undefined ? null : single
}

export interface ReignConvertResult {
  ok: boolean
  gregorianYear?: number
  dynasty?: string
  /** 年号实际行用最大年数，用于越界提示 */
  maxYear?: number
  error?: string
}

/** 年号 + 年数 → 公元年 */
export function convertReignToGregorian(reign: string, year: number): ReignConvertResult {
  const info = REIGN_TABLE.find((r) => r.reign === reign)
  if (!info) {
    return { ok: false, error: `年号表中未收录“${reign}”，请直接填写公元年` }
  }
  if (!Number.isInteger(year) || year < 1) {
    return { ok: false, error: '纪年数字须为不小于 1 的整数（元年填 1）' }
  }
  const maxYear = info.endYear - info.startYear + 1
  if (year > maxYear) {
    return {
      ok: false,
      dynasty: info.dynasty,
      maxYear,
      error: `“${info.reign}”年号行用仅 ${maxYear} 年，不存在${info.reign}${year === year ? `第 ${year} 年` : ''}`,
    }
  }
  return {
    ok: true,
    gregorianYear: info.startYear + year - 1,
    dynasty: info.dynasty,
    maxYear,
  }
}

/** 从著录原文中提取年号纪年，如“清乾隆三十九年刻本” → { reign:'乾隆', year:39 } */
export function parseReignText(raw: string): { reign: string; year: number; yearText: string } | null {
  const names = REIGN_TABLE.map((r) => r.reign.replace(/\(.*\)$/, '')).sort(
    (a, b) => b.length - a.length,
  )
  for (const name of names) {
    const re = new RegExp(`${name}(元|[一二两三四五六七八九十]{1,5})年`)
    const m = raw.match(re)
    if (m) {
      const year = parseChineseYearNumber(m[1])
      if (year !== null) return { reign: name, year, yearText: m[1] }
    }
  }
  return null
}
