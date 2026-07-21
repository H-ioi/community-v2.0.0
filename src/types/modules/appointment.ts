/** 科学城校区 extern_id；campus 卡片走校内预约表单 */
export const SCIENCE_CITY_SCHOOL_ID = 'CL3-323'

/** 访校学校卡片：对齐旧 `appointment/visit/campus.vue` 静态配置 */
export interface CampusVisitSchool {
  id: number
  photo: string
  schoolId: string
  nameKey: string
  miniProgram: {
    appId: string
    path: string
  }
}

export const CAMPUS_VISIT_SCHOOLS: CampusVisitSchool[] = [
  {
    id: 2,
    photo: 'school_tianhe.png',
    schoolId: 'CL1-ISG',
    nameKey: 'appointment.schoolTianhe',
    miniProgram: { appId: 'wx7b37c4566aee9366', path: '/pages/cusCol/cusCol?cusColId=195' }
  },
  {
    id: 1,
    photo: 'school_kexuecheng.png',
    schoolId: 'CL3-323',
    nameKey: 'appointment.schoolKexuecheng',
    miniProgram: { appId: 'wxbb401a537410ee6f', path: '/pages/cusCol/cusCol?cusColId=135' }
  },
  {
    id: 3,
    photo: 'school_liwan.png',
    schoolId: 'CL5-0002',
    nameKey: 'appointment.schoolLiwan',
    miniProgram: { appId: 'wx9077fdb74cd58369', path: '/pages/cusCol/cusCol?cusColId=195' }
  },
  {
    id: 4,
    photo: 'school_liwan_wenhua.png',
    schoolId: 'CL5-0001',
    nameKey: 'appointment.schoolLiwanWenhua',
    miniProgram: { appId: 'wx9077fdb74cd58369', path: '/pages/cusCol/cusCol?cusColId=195' }
  },
  {
    id: 5,
    photo: 'school_wuhan.png',
    schoolId: 'CL6-0002',
    nameKey: 'appointment.schoolWuhan',
    miniProgram: { appId: 'wx0b5eb20bc3e5560f', path: '/pages/cusCol/cusCol?cusColId=220' }
  },
  {
    id: 6,
    photo: 'school_wuhan_nv.png',
    schoolId: 'CL6-0001',
    nameKey: 'appointment.schoolWuhanWenhua',
    miniProgram: { appId: 'wx0b5eb20bc3e5560f', path: '/pages/cusCol/cusCol?cusColId=220' }
  },
  {
    id: 8,
    photo: 'school_ib.png',
    schoolId: 'CL2-1312',
    nameKey: 'appointment.schoolIb',
    miniProgram: { appId: 'wx79a725642f3526b5', path: '/pages/cusCol/cusCol?cusColId=119' }
  }
]

/** CardSolution 随访人（详情页展示） */
export interface AppointmentFollowVisitor {
  v_name?: string
  v_phone?: string
  v_certificateNumber?: string
  v_plate_number?: string
}

/** legacy `/gate/appointment/*` 常见 `{ data?: T }` 或直接对象 */
export type AppointmentGatePayload<T> = T | { data?: T }

/** CardSolution 访客接口常见 `{ success, data, errMsg }` 包体 */
export interface CardSolutionEnvelope<T = unknown> {
  success?: boolean
  data?: T
  errMsg?: string
  id?: string | number
  name?: string
}

/** legacy gate 预约 `info` 节点 */
export interface AppointmentGateInfo {
  v_time?: string
  v_lv_time?: string
  v_reason?: string
  isv_name?: string
  status?: number
  v_person_sum?: number
  v_name?: string
  v_plate_number?: string
  v_barcode?: string
  parent_visitors?: AppointmentFollowVisitor[]
}

/** legacy `/gate/appointment/item/{id}` | `/gate/appointment/list/{parentId}` 单条 */
export interface AppointmentItem {
  id?: string | number
  cardid?: string
  phone?: string
  certificate_number?: string
  info?: AppointmentGateInfo
  [key: string]: unknown
}

/** 历史列表卡片（对齐旧 `appointmentHistory.vue` format） */
export interface AppointmentHistoryListItem {
  id: string
  visitDate: string
  startTime: string
  endTime: string
  reason: string
  intervieweeName: string
  statusNo: number
  personSum: number
  phone: string
  certificateNumber: string
  canShowEntryCode: boolean
}

/** 入场码详情（对齐旧 `visit_details.vue` format） */
export interface AppointmentVisitDetailView {
  id: string
  visitorName: string
  visitDate: string
  startTime: string
  endTime: string
  reason: string
  intervieweeName: string
  phone: string
  certificateNumber: string
  personSum: number
  plateNumber: string
  barcode: string
  followVisitors: AppointmentFollowVisitor[]
}

function pickGateInfo(item: AppointmentItem): AppointmentGateInfo {
  const info = item.info
  if (info && typeof info === 'object') {
    return info
  }
  return {}
}

function sliceDateTime(value: string | undefined, part: 'date' | 'time'): string {
  if (!value) {
    return ''
  }
  if (part === 'date') {
    return value.slice(0, 10)
  }
  return value.length >= 16 ? value.slice(11, 16) : value.slice(11)
}

/** 旧版 status 1/2 展示「扫码入园」 */
export function canShowAppointmentEntryCode(statusNo: number): boolean {
  return statusNo === 1 || statusNo === 2
}

export function mapAppointmentHistoryItem(
  item: AppointmentItem
): AppointmentHistoryListItem | null {
  const id = item.id
  if (id == null || id === '') {
    return null
  }
  const info = pickGateInfo(item)
  const statusNo = Number(info.status ?? -1)
  return {
    id: String(id),
    visitDate: sliceDateTime(info.v_time, 'date'),
    startTime: sliceDateTime(info.v_time, 'time'),
    endTime: sliceDateTime(info.v_lv_time, 'time'),
    reason: String(info.v_reason ?? ''),
    intervieweeName: String(info.isv_name ?? ''),
    statusNo,
    personSum: Number(info.v_person_sum ?? 0),
    phone: String(item.phone ?? ''),
    certificateNumber: String(item.certificate_number ?? ''),
    canShowEntryCode: canShowAppointmentEntryCode(statusNo)
  }
}

export function mapAppointmentVisitDetail(
  item: AppointmentItem
): AppointmentVisitDetailView | null {
  const id = item.id
  if (id == null || id === '') {
    return null
  }
  const info = pickGateInfo(item)
  return {
    id: String(id),
    visitorName: String(info.v_name ?? ''),
    visitDate: sliceDateTime(info.v_time, 'date'),
    startTime: sliceDateTime(info.v_time, 'time'),
    endTime: sliceDateTime(info.v_lv_time, 'time'),
    reason: String(info.v_reason ?? ''),
    intervieweeName: String(info.isv_name ?? ''),
    phone: String(item.phone ?? ''),
    certificateNumber: String(item.certificate_number ?? ''),
    personSum: Number(info.v_person_sum ?? 0),
    plateNumber: String(info.v_plate_number ?? ''),
    barcode: String(info.v_barcode ?? ''),
    followVisitors: Array.isArray(info.parent_visitors) ? info.parent_visitors : []
  }
}

/** legacy `/gate/appointment/save` */
export interface AppointmentSavePayload {
  parentid: string | number
  cardid: string
  phone: string
  certificate_number: string
}

/** CardSolution `/CardSolution/card/visitor/getPersonByPhone` */
export interface ScienceCityInterviewee {
  id: string | number
  name: string
}

/** CardSolution 随访人员 */
export interface ScienceCityFollowVisitor {
  v_name: string
  v_phone: string
  v_certificateNumber: string
  v_plateNumber: string
}

/** CardSolution `/CardSolution/card/visitor/appointment` */
export interface ScienceCityVisitSubmitPayload {
  isv_id: string | number
  v_name: string
  v_phone: string
  v_certificateNumber: string
  v_dw: string
  v_personSum: number
  v_reason: string
  v_timeStr: string
  v_lvTimeStr: string
  v_plateNumber: string
  faceFile: string
  followVisitors: ScienceCityFollowVisitor[]
  visitorType: number
}
