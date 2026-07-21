/** GET regulation/getRegulation — 数组、单对象或 data 包装 */
export type MedicalRegulationListPayload =
  | MedicalRegulationItem[]
  | MedicalRegulationItem
  | { success?: boolean; data?: MedicalRegulationItem | MedicalRegulationItem[] }

/** GET /isacommunity/clinic/miniapp/regulation/getRegulation — type=1 规章制度 */
export interface MedicalRegulationItem {
  id?: string | number
  createTime?: string
  updateTime?: string
  cnTitle?: string
  enTitle?: string
  cnIntro?: string
  enIntro?: string
  cn_filename?: string
  en_filename?: string
  cn_filedesc?: string
  en_filedesc?: string
  /** 旧 medical-file / getRegulation 原始 PDF 字段（常为 CDN 全链） */
  content_file?: string
  attachmentUrl?: string
  wechat_url?: string
}

export interface MedicalRegulationListParams {
  externId: string
  /** 1=规章制度 2=知情同意 3=授权同意（与旧 REGULATION_TYPE 一致） */
  type?: number
}

export interface MedicalRegulationDateGroup {
  date: string
  dateTime: number
  items: MedicalRegulationItem[]
}
