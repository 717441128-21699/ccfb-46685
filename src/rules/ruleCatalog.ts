/**
 * 校验规则目录
 * ruleId 同时用于校验结果标注与规则说明页检索；
 * spec 为对应的普查规范条文依据（工作台内引用表述）。
 */
export interface RuleSpec {
  ruleId: string
  title: string
  level: 'error' | 'warning'
  spec: string
  appliesTo: string
}

export const RULE_CATALOG: RuleSpec[] = [
  {
    ruleId: 'R-BASE-01',
    title: '基本著录项完整',
    level: 'error',
    spec: '《古籍普查规范》：题名、总卷数、版本类型、装帧形式为必备著录项，普查编号不得为空。',
    appliesTo: '全部记录',
  },
  {
    ruleId: 'R-VOL-01',
    title: '存缺卷卷号范围',
    level: 'error',
    spec: '《古籍普查规范·存佚卷项》：存缺卷卷号须在 1 至总卷数之间，不得超出总卷数。',
    appliesTo: '全部记录',
  },
  {
    ruleId: 'R-VOL-02',
    title: '存缺卷卷号不得重复',
    level: 'error',
    spec: '《古籍普查规范·存佚卷项》：同一卷号只能著录一条，存、缺、残状态互斥。',
    appliesTo: '全部记录',
  },
  {
    ruleId: 'R-VOL-03',
    title: '存缺卷覆盖完整',
    level: 'warning',
    spec: '普查登记要求逐卷交代存缺；总卷数内未登记的卷次须补录，确系不详者在备注说明。',
    appliesTo: '全部记录',
  },
  {
    ruleId: 'R-ED-01',
    title: '刻本著录刻工',
    level: 'warning',
    spec: '《古籍普查规范·刻本专项》：刻本应著录刻工姓名及所刻卷次，不可考者注明“刻工无考”。',
    appliesTo: '刻本',
  },
  {
    ruleId: 'R-ED-02',
    title: '刻本著录牌记',
    level: 'error',
    spec: '《古籍普查规范·刻本专项》：刻本须著录牌记；确无牌记者须在备注注明“未见牌记”，不得空置。',
    appliesTo: '刻本',
  },
  {
    ruleId: 'R-ED-03',
    title: '抄本著录抄写人',
    level: 'error',
    spec: '《古籍普查规范·抄本专项》：抄本须著录抄写人；不可考者填“抄写人无考”，不得留空。',
    appliesTo: '抄本、稿本',
  },
  {
    ruleId: 'R-ED-04',
    title: '活字本著录材质',
    level: 'warning',
    spec: '《古籍普查规范·活字本专项》：活字本须注明木、铜、泥、锡等活字材质。',
    appliesTo: '活字本',
  },
  {
    ruleId: 'R-DATE-01',
    title: '年号纪年换算与行用范围',
    level: 'error',
    spec: '年号纪年须按历代年号行用起止换算公元年，纪年数不得超过该年号实际行用年数。',
    appliesTo: '填写年号纪年的记录',
  },
  {
    ruleId: 'R-DATE-02',
    title: '公元年与换算结果一致',
    level: 'error',
    spec: '手填公元年与年号纪年换算结果不一致时，以换算为准并更正手填值。',
    appliesTo: '同时填写年号纪年与公元年的记录',
  },
  {
    ruleId: 'R-DATE-03',
    title: '版本年与著者生卒年核对',
    level: 'warning',
    spec: '版本年份早于著者生年或晚于卒年者须核对：晚于卒年多为身后刊刻或后世重刊，应在版本说明交代。',
    appliesTo: '著者生卒年可考的记录',
  },
  {
    ruleId: 'R-SER-01',
    title: '丛书子目卷数合计',
    level: 'error',
    spec: '《古籍普查规范·丛书著录》：丛书各叶子子目卷数之和须与丛书总卷数一致。',
    appliesTo: '丛书',
  },
  {
    ruleId: 'R-SER-02',
    title: '丛书子目题名完整',
    level: 'error',
    spec: '丛书逐层著录子目，每条子目须有题名；卷数不可考者填 0 并在子目备注说明。',
    appliesTo: '丛书',
  },
  {
    ruleId: 'R-ITM-01',
    title: '题跋条目完整',
    level: 'error',
    spec: '题跋须逐条著录类型、作者与内容（或摘要），残条不得提交。',
    appliesTo: '含题跋的记录',
  },
  {
    ruleId: 'R-ITM-02',
    title: '印章条目完整',
    level: 'error',
    spec: '印章须逐条著录印文与类型；钤印位置、印主可考者一并著录。',
    appliesTo: '含印章的记录',
  },
  {
    ruleId: 'R-LAY-01',
    title: '版式数值为正整数',
    level: 'error',
    spec: '半叶行数、每行字数均为正整数；版框尺寸按“高×宽 厘米”著录。',
    appliesTo: '全部记录',
  },
]

export function getRuleSpec(ruleId: string): RuleSpec | undefined {
  return RULE_CATALOG.find((r) => r.ruleId === ruleId)
}
