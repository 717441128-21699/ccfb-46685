/**
 * 字段动态显隐配置
 * 隐藏字段的数据仍保留在 record 中（表单用 v-if 而非删除数据），
 * 切回原版本类型时已填内容自动还原。
 */
import type { EditionType } from '@/types/models'

export interface EditionFieldGroup {
  key: string
  label: string
  /** 哪些版本类型下显示该组字段 */
  visibleFor: EditionType[]
  /** 字段说明（规则页与表单提示共用） */
  hint: string
}

export const EDITION_FIELD_GROUPS: EditionFieldGroup[] = [
  {
    key: 'artisans',
    label: '刻工',
    visibleFor: ['刻本'],
    hint: '刻本须著录刻工姓名及所刻卷次；据《古籍普查规范》刻本专项著录要求。',
  },
  {
    key: 'colophons',
    label: '牌记',
    visibleFor: ['刻本'],
    hint: '刻本须著录牌记全文及所在位置；无牌记者须在备注说明“未见牌记”。',
  },
  {
    key: 'movableType',
    label: '活字材质',
    visibleFor: ['活字本'],
    hint: '活字本须注明木活字、铜活字、泥活字等材质。',
  },
  {
    key: 'copyist',
    label: '抄写人 / 抄稿年',
    visibleFor: ['抄本', '稿本'],
    hint: '抄本须著录抄写人；可考者补抄稿年份。稿本抄写人一般即著者本人或其倩书人。',
  },
  {
    key: 'manuscriptKind',
    label: '稿本类型',
    visibleFor: ['稿本'],
    hint: '稿本须区分手稿本、清稿本、修改稿本、底稿本。',
  },
  {
    key: 'publishPlace',
    label: '刊刻地 / 出版者',
    visibleFor: ['刻本', '活字本', '石印本', '铅印本', '影印本'],
    hint: '刻印本须著录刊刻地与刊刻者；近现代印刷本著录出版地与出版者。',
  },
]

export function isFieldGroupVisible(groupKey: string, editionType: EditionType): boolean {
  const g = EDITION_FIELD_GROUPS.find((x) => x.key === groupKey)
  return g ? g.visibleFor.includes(editionType) : true
}

/** 版本类型 → 著录要点一句话（表单顶部与规则页使用） */
export const EDITION_TYPE_HINTS: Record<EditionType, string> = {
  刻本: '刻本：须填刻工、牌记、刊刻地与刊刻者。',
  活字本: '活字本：须填活字材质、出版者；排印特征写入版本说明。',
  抄本: '抄本：须填抄写人；刻工、牌记字段已收起（数据保留，切回刻本即恢复）。',
  稿本: '稿本：须填稿本类型、抄写人；刻工、牌记字段已收起（数据保留）。',
  石印本: '石印本：著录出版地、出版者与印制年份。',
  影印本: '影印本：须在版本说明中注明影印底本及其版本。',
  铅印本: '铅印本：著录出版地、出版者与印制年份。',
  其他: '其他版本类型：请在版本说明中详述版本鉴定依据。',
}
