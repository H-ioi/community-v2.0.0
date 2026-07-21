/** GET moments/unreadCount/ 原始包体 */
export type PrincipalColumnUnreadPayload =
  SchoolContentUnreadItem[] | { data?: SchoolContentUnreadItem[] }

/** GET moments/briefs/ 原始行（经 mapBriefItem 归一化） */
export type PrincipalColumnBriefRawRow = Record<string, unknown>

/** GET moments/briefs/ 原始包体 */
export type PrincipalColumnBriefPayload =
  | PrincipalColumnBriefRawRow[]
  | { data?: PrincipalColumnBriefRawRow[] | { data?: PrincipalColumnBriefRawRow[] } }

/** GET moments/updateMsg/ 写操作原始响应 */
export type PrincipalColumnMarkReadResult = null | boolean | Record<string, unknown>

export interface SchoolContentUnreadParams {
  admission_no: string
  /** 4=校园动态/校长专栏未读（对齐旧 principal column） */
  search_type: number
}

export interface SchoolContentUnreadItem {
  unreadCount: number
}

export interface PrincipalColumnListParams {
  admission_no: string
  /** 4=校长专栏简报列表 */
  search_type: number
}

export interface PrincipalColumnMarkReadParams {
  admission_no: string
  moment_id: string | number
  search_type: number
}

export interface PrincipalColumnItem {
  id: string | number
  title: string
  content: string
  createdAt: string
  /** 旧接口 read_status 为字符串 'false' 表示未读 */
  isUnread: boolean
  pdfUrls: string[]
}

export interface PrincipalColumnDateGroup {
  date: string
  dateTime: number
  items: PrincipalColumnItem[]
}
