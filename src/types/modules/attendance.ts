export interface AttendancePageQuery {
  offset: number
  limit: number
}

export interface AttendanceEntranceRecord {
  recordId?: string | number
  time?: string
  status?: string
  location?: string
}

export interface AttendanceEntranceGroup {
  date: string
  list: AttendanceEntranceRecord[]
}

export interface AttendanceLeaveRecord {
  id: string | number
  createdAt?: string
  status?: string
  type?: string | number
  beginTime?: string
  endTime?: string
  cancelLeave?: number
  procId?: string
}

export interface AttendanceReleaseRecord {
  id: string | number
  createdAt?: string
  status?: string
  studentName?: string
  studentGrade?: string
  studentClass?: string
  way?: string
  createdBy?: string
  passTime?: string
  dateLimit?: string | string[]
}

export interface AttendanceReleaseDetail {
  studentAvatar?: string
  studentName?: string
  studentGrade?: string
  studentClass?: string
  studentSchool?: string
  studentNo?: string
  way?: string
  createdBy?: string
  passTime?: string
  dateLimit?: string | string[]
  memo?: string
  status?: string
}

export interface AttendanceCancelLeavePayload {
  files: string[]
  studentName: string
  studentAvatar?: string
  studentSchool: string
  studentGrade: string
  studentClass: string
  studentNo: string
  backTime: string
  holidayId: string | number
  from: 'mini'
}

export type AttendanceTabKey = 'entrance' | 'leave' | 'release'

export type AttendanceLeaveScope = 'course' | 'dorm' | 'bus'

export interface AttendanceEntranceDetail {
  base64?: string
  date?: string
  time?: string
  status?: string
}

export interface AttendanceLeaveDetail {
  studentName?: string
  studentSchool?: string
  studentGrade?: string
  studentClass?: string
  type?: string | number
  scope?: AttendanceLeaveScope[]
  /** 接口常见字段名 fixed；部分包体为 isFixed */
  fixed?: number | string
  isFixed?: number | string
  isInfectious?: number | string
  beginTime?: string
  endTime?: string
  weekDays?: string[]
  dateLimit?: string | string[]
  extendTime?: string
  remark?: string
  reason?: string
  files?: string[]
}

/** GET union/student/results — results 按日期分组 */
export type AttendanceEntranceResultsPayload =
  | { results?: Record<string, AttendanceEntranceRecord[]> }
  | { data?: { results?: Record<string, AttendanceEntranceRecord[]> } }

/** mobile 分页列表常见包体 */
export type AttendancePagedPayload<T> = { records?: T[] } | { data?: { records?: T[] } }

/** 详情接口常见包体（含 data.result 嵌套） */
export type AttendanceApiObjectPayload<T> = T | { data?: T | { result?: T } }

/** 写操作 body 通常为空或不定形 */
export type AttendanceMutationResult = null | Record<string, unknown>

export interface AttendanceLeaveSubmitPayload {
  type: string | number
  beginTime: string
  endTime: string
  reason: string
  files: string[]
  scope: AttendanceLeaveScope[]
  fixed: string
  studentName: string
  studentSchool: string
  studentGrade: string
  studentClass: string
  admissonNo: string
  needPass: string
  from: 'mini'
  dateLimit?: string[]
  weekDays?: string[]
}
