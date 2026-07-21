import type { SchoolMomentItem } from '@/types/modules/school'

/** GET loginService/food/?school_id= 原始行（经 mapWeeklyMenuItem 归一化） */
export type CateringWeeklyMenuRawRow = Record<string, unknown>

/** legacy food API 列表包体 */
export type CateringWeeklyMenuListPayload =
  CateringWeeklyMenuRawRow[] | { data?: CateringWeeklyMenuRawRow[] }

export interface CateringWeeklyMenu {
  id?: string | number
  wechat_url?: string
  cnTitle?: string
  enTitle?: string
  cnContent?: string
  enContent?: string
  startDate?: string
  endDate?: string
  createdAt?: string
}

export interface CateringWeeklyMenuListResult {
  list: CateringWeeklyMenu[]
  hasMore: boolean
}

export interface CateringDayGroup {
  dayStr: string
  day: string
  week: string
  content: SchoolMomentItem[]
}
