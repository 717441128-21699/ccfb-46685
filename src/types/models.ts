/**
 * 古籍普查著录数据模型
 * 与后端约定的 JSON 结构保持一致，切换真实接口时页面无需改动。
 */

/** 版本类型 */
export type EditionType =
  | '刻本'
  | '活字本'
  | '抄本'
  | '稿本'
  | '石印本'
  | '影印本'
  | '铅印本'
  | '其他'

/** 装帧形式 */
export type BindingType =
  | '线装'
  | '平装'
  | '精装'
  | '经折装'
  | '蝴蝶装'
  | '包背装'
  | '卷轴装'
  | '其他'

/** 活字材质（仅活字本） */
export type MovableTypeMaterial = '木活字' | '铜活字' | '泥活字' | '锡活字' | '磁活字'

/** 稿本类型（仅稿本） */
export type ManuscriptKind = '手稿本' | '清稿本' | '修改稿本' | '底稿本'

/** 题跋作者类型 */
export type InscriptionKind = '题' | '跋' | '题跋' | '观款' | '校记'

/** 印章类型 */
export type SealKind = '名号印' | '斋馆印' | '藏书印' | '鉴赏印' | '官印' | '闲章'

/** 年号纪年 */
export interface ReignYear {
  /** 年号，如“乾隆” */
  reign: string
  /** 纪年数字，如“三十九”对应乾隆三十九年；元年为 1 */
  year: number
  /** 原文著录，如“清乾隆三十九年刻” */
  raw?: string
}

/** 著者 / 人物 */
export interface PersonInfo {
  /** 姓名 */
  name: string
  /** 朝代，如“清” */
  dynasty?: string
  /** 生年（公元），不可考为 null */
  birthYear: number | null
  /** 卒年（公元），不可考为 null；在世人物为 null */
  deathYear: number | null
  /** 责任方式：撰、注、辑、校、编、译…… */
  role?: string
}

/** 存缺卷条目：存 / 缺 / 部分存 */
export type VolumeStatus = '存' | '缺' | '残'

export interface VolumeEntry {
  id: string
  /** 卷号（从 1 起，与总卷数对应） */
  volumeNo: number
  status: VolumeStatus
  /** 册次或备注，如“第 3 册”“卷一至卷二合订” */
  note?: string
}

/** 题跋 */
export interface Inscription {
  id: string
  kind: InscriptionKind
  author: string
  /** 题跋原文或摘要 */
  content: string
  /** 纪年原文，如“嘉庆丁巳夏五” */
  dateText?: string
}

/** 印章 */
export interface Seal {
  id: string
  kind: SealKind
  /** 印文，如“海源阁藏” */
  text: string
  /** 钤印位置，如“卷端首叶” */
  position?: string
  owner?: string
}

/** 刻工 */
export interface Artisan {
  id: string
  name: string
  /** 所刻卷次，如“卷一至卷三” */
  scope?: string
}

/** 牌记（仅刻本） */
export interface Colophon {
  id: string
  /** 牌记原文，如“光绪三年春王月金陵书局重刊” */
  text: string
  /** 所在位置，如“目录后”“卷末” */
  position?: string
}

/**
 * 丛书子目。可嵌套（子目本身也可能是小丛书），
 * 叶子子目（children 为空）才参与卷数合计。
 */
export interface SubItem {
  id: string
  /** 子目题名 */
  title: string
  /** 该子目卷数 */
  volumes: number | null
  author?: string
  editionType?: EditionType
  note?: string
  children: SubItem[]
}

/** 著录记录主体 */
export interface CatalogRecord {
  id: string
  /** 普查编号，如 JG-0001 */
  censusNo: string
  /** 正题名 */
  title: string
  /** 卷数（总卷数） */
  totalVolumes: number | null
  /** 索书号 */
  callNo?: string
  /** 是否丛书 */
  isSeries: boolean
  /** 著者列表 */
  authors: PersonInfo[]
  /** 版本类型 */
  editionType: EditionType
  /** 版本说明原文，如“清乾隆三十九年武英殿刻本” */
  editionNote?: string
  /** 年号纪年（选填，填了即换算公元年） */
  reignYear?: ReignYear | null
  /** 换算 / 录入的公元年 */
  gregorianYear?: number | null
  /** 出版/刊刻地 */
  publishPlace?: string
  /** 出版/刊刻者 */
  publisher?: string
  /** 活字材质（活字本） */
  movableType?: MovableTypeMaterial | ''
  /** 稿本类型（稿本） */
  manuscriptKind?: ManuscriptKind | ''
  /** 抄写人（抄本/稿本） */
  copyist?: string
  /** 抄稿年（公元） */
  copyYear?: number | null
  /** 刻工（刻本） */
  artisans: Artisan[]
  /** 牌记（刻本） */
  colophons: Colophon[]
  /** 版式 */
  layout: {
    /** 半叶行数 */
    halfFoldRows?: number | null
    /** 每行字数 */
    charsPerRow?: number | null
    /** 版框尺寸，高×宽，厘米 */
    frameSize?: string
    /** 版心，如“白口 单鱼尾 四周单边” */
    banxin?: string
    /** 边栏，如“四周单边” */
    border?: string
  }
  /** 装帧 */
  binding: {
    type: BindingType
    /** 册数 */
    volumes?: number | null
    /** 开本尺寸，高×宽，厘米 */
    size?: string
    /** 装帧附件/破损情况备注 */
    note?: string
  }
  /** 存缺卷 */
  volumeEntries: VolumeEntry[]
  /** 题跋 */
  inscriptions: Inscription[]
  /** 印章 */
  seals: Seal[]
  /** 丛书子目 */
  subItems: SubItem[]
  /** 备注 / 破损情况 */
  remark?: string
  /** 录入元数据 */
  meta: {
    createdBy?: string
    createdAt: string
    updatedAt: string
    /** 草稿 / 已提交 */
    status: 'draft' | 'submitted'
  }
}

/** 列表查询参数 */
export interface ListQuery {
  keyword?: string
  editionType?: EditionType | ''
  binding?: BindingType | ''
  status?: 'draft' | 'submitted' | ''
  page: number
  pageSize: number
}

/** 分页列表返回 */
export interface PageResult<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}

/** 统一接口响应包装（约定格式） */
export interface ApiResponse<T> {
  code: number
  message: string
  data: T
}
