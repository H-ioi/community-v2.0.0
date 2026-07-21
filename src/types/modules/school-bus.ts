/** ISA miniapp 列表接口常见包体 */
export type SchoolBusApiListPayload<T> =
  | T[]
  | {
      success?: boolean
      data?: T[] | { list?: T[]; records?: T[]; rows?: T[]; data?: T[] }
    }

/** ISA miniapp 单对象接口常见包体 */
export type SchoolBusApiObjectPayload<T> = T | { success?: boolean; data?: T | { data?: T } }

export interface SchoolBusSection {
  id: string | number
  intentEndDate?: string
}

/** 对齐 old `library/consts.js` approvalColor */
export const SCHOOL_BUS_APPROVAL_COLORS: Record<number, string> = {
  0: '#999999',
  1: '#D3AC85',
  2: '#EF0000'
}

export interface SchoolBusStationDto {
  id?: string | number
  enName?: string
  cnName?: string
  operationDetailDTO?: Array<{
    schoolTimeType?: number
    status?: number
    remark?: string
  }>
}

export interface SchoolBusStationPrice {
  id?: string | number
  goTime?: string
  backTime?: string
  busStationDTO?: SchoolBusStationDto
}

export interface SchoolBusWeekDay {
  id?: string | number
  weekDays: string
  stationPrices?: SchoolBusStationPrice[]
}

export interface SchoolBusCar {
  id?: string | number
  carNumber?: string
  carImageUrl?: string
}

export interface SchoolBusLineRaw {
  id: string | number
  cnName?: string
  enName?: string
  carList?: SchoolBusCar[]
  weekDays?: SchoolBusWeekDay[]
  visible?: boolean
  is_frozen?: boolean
}

export interface SchoolBusStationDisplay {
  stationName: string
  time: string
  status: string | null
  remark: string | null
  lastStationIndex: number
  stationId?: string | number
}

export interface SchoolBusWeekDayDisplay {
  weekDays: string
  goStations: SchoolBusStationDisplay[]
  backStations: SchoolBusStationDisplay[]
}

export interface SchoolBusLineDisplay {
  id: string | number
  showName: string
  hasPay?: boolean
  carImageUrl: string
  carNumber: string
  carList: SchoolBusCar[]
  weekDays: SchoolBusWeekDayDisplay[]
}

export interface SchoolBusSectionQuery {
  externId: string
}

export interface SchoolBusLineListQuery extends SchoolBusSectionQuery {
  sectionId: string | number
  admissonNo: string
}

export interface SchoolBusOrderLineQuery {
  admissionNo: string
}

/** getStudentOrderLineList 列表项 */
export interface SchoolBusOrderLineIdItem {
  id: string | number
}

export interface SchoolBusOrderListQuery {
  admissionNo: string
}

export interface SchoolBusOrderLineItem {
  lineId?: string | number
  lineCnName?: string
  lineEnName?: string
  stationCnName?: string
  stationEnName?: string
  stationId?: string | number
  studentLineType?: number
  ridingWeekDay?: string
  stationPriceId?: string | number
  weekdaysId?: string | number
  weekDayStr?: string
  goTime?: string
  backTime?: string
  busLineDTO?: SchoolBusLineRaw
}

export interface SchoolBusOrderParentInfo {
  pickupRelationships?: string
  pickupPhone?: string
  pickupImageUrl?: string
}

export interface SchoolBusOrderDetail {
  id: string | number
  createTime?: string
  approvalStatus?: number
  amountDue?: number | string | null
  denyReason?: string
  pickupMethod?: number | string
  signImageUrl?: string
  sectionId?: string | number
  sectionDTO?: {
    id?: string | number
    intentEndDate?: string
  }
  orderLines?: SchoolBusOrderLineItem[]
  parentInfos?: SchoolBusOrderParentInfo[]
}

export interface SchoolBusOrderEditLinePayload {
  lineId: string | number
  stationId: string | number
  studentLineType: number
  ridingWeekDay?: string
  stationPriceId?: string | number
  weekDaysId?: string | number | null
}

export interface SchoolBusOrderEditPayload {
  id: string | number
  schoolId?: string | number
  admissionNo: string
  sectionId: string | number
  pickupMethod?: string | number
  signature?: string
  signImageUrl?: string
  amountDue?: number | string
  orderLines: SchoolBusOrderEditLinePayload[]
  parentInfos?: SchoolBusOrderParentInfo[]
}

export interface SchoolBusBusTimetableRow {
  goName: string
  goTime: string
  backName: string
  backTime: string
}

export interface SchoolBusStudentInfoQuery {
  admissionNo: string
}

export interface SchoolBusStudentInfo {
  admissionNo?: string
  admissonNo?: string
  cnName?: string
  enName?: string
  grade?: string
  yearGroup?: string
  className?: string
}

export interface SchoolBusPickupMethod {
  value?: string | number
  label?: string
  enLabel?: string
  cnLabel?: string
}

/** 对齐 old getOrderStationList4wechat：按 schoolIds + lineId 拉星期站点价表 */
export interface SchoolBusOrderStationQuery {
  schoolIds: string | number
  lineId: string | number
}

export interface SchoolBusOrderStationPriceRow {
  id?: string | number
  stationId?: string | number
  goTime?: string
  backTime?: string
  busStationDTO?: SchoolBusStationDto
}

export interface SchoolBusOrderWeekSchedule {
  id?: string | number
  weekDays?: string
  stationPrices?: SchoolBusOrderStationPriceRow[]
}

/** 兼容旧 page 命名；实际多返回星期调度列表 */
export type SchoolBusOrderStation = SchoolBusOrderWeekSchedule

export interface SchoolBusLineStationPriceItem {
  lineId: number
  stationPriceId: number
  stationId: number
  studentLineType: number
}

export interface SchoolBusProtocolInfo {
  documentUrl?: string
  needSign?: boolean
  protocolTypeCnName?: string
  protocolTypeEnName?: string
}

export interface SchoolBusProtocolQuery {
  module: string
  protocolType: string
  externId: string
}

export interface SchoolBusOrderExistQuery {
  schoolId: string | number
  sectionId: string | number
  admissionNo: string
}

/** busorder/edit4wechat 写操作原始响应 */
export type SchoolBusEditOrderRawResult = boolean | { success?: boolean; data?: unknown } | null

/** busorder/add4wechat 原始成功包体（经 parseApplySubmitResult 归一化） */
export type SchoolBusApplySubmitRawResult =
  | boolean
  | string
  | number
  | {
      success?: boolean
      id?: string | number
      data?: { id?: string | number; success?: boolean }
    }

/** busorder/add4wechat 成功响应 */
export interface SchoolBusApplySubmitResult {
  success: boolean
  orderId?: string | number
}

export interface SchoolBusApplyOrderLinePayload {
  lineId: string | number
  weekDaysId?: string | number | null
  stationPriceId: string | number
  stationId: string | number
  studentLineType: number
  ridingWeekDay: string
}

/** 对齐 old busorder/add4wechat */
export interface SchoolBusApplySubmitPayload {
  schoolId: string | number
  admissionNo: string
  sectionId: string | number
  pickupMethod: string | number
  signImageUrl?: string
  amountDue?: number | string | null
  orderLines: SchoolBusApplyOrderLinePayload[]
  parentInfos?: SchoolBusOrderParentInfo[]
}
