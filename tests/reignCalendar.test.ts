import { describe, expect, it } from 'vitest'
import {
  convertReignToGregorian,
  parseChineseYearNumber,
  parseReignText,
} from '../src/rules/reignCalendar'

describe('中文纪年数字解析', () => {
  it('元年与阿拉伯数字', () => {
    expect(parseChineseYearNumber('元')).toBe(1)
    expect(parseChineseYearNumber('12')).toBe(12)
  })
  it('十X 与 X十 / X十Y', () => {
    expect(parseChineseYearNumber('十')).toBe(10)
    expect(parseChineseYearNumber('十三')).toBe(13)
    expect(parseChineseYearNumber('二十')).toBe(20)
    expect(parseChineseYearNumber('三十九')).toBe(39)
    expect(parseChineseYearNumber('五十六')).toBe(56)
    expect(parseChineseYearNumber('六十一')).toBe(61)
  })
  it('无法识别返回 null', () => {
    expect(parseChineseYearNumber('百')).toBeNull()
    expect(parseChineseYearNumber('')).toBeNull()
  })
})

describe('年号 → 公元年换算', () => {
  it('乾隆三十九年 = 1774', () => {
    const r = convertReignToGregorian('乾隆', 39)
    expect(r.ok).toBe(true)
    expect(r.gregorianYear).toBe(1774)
    expect(r.dynasty).toBe('清')
  })
  it('康熙元年 = 1662', () => {
    expect(convertReignToGregorian('康熙', 1).gregorianYear).toBe(1662)
  })
  it('康熙六十五年超出 61 年行用范围 → 报错', () => {
    const r = convertReignToGregorian('康熙', 65)
    expect(r.ok).toBe(false)
    expect(r.maxYear).toBe(61)
  })
  it('未收录年号 → 报错', () => {
    expect(convertReignToGregorian('未知年号', 3).ok).toBe(false)
  })
  it('从版本说明原文提取纪年', () => {
    expect(parseReignText('清乾隆三十九年武英殿刻本')).toEqual({
      reign: '乾隆',
      year: 39,
      yearText: '三十九',
    })
    expect(parseReignText('康熙内府刻本')).toBeNull()
  })
})
