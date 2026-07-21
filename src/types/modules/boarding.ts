export interface BoardingRoomInfo {
  building: string
  floor: string
  room: string
  bed: string
}

export interface BoardingPickupRecord {
  id: string | number
  /** 接送申请流程状态码，展示名见 statusName */
  status: number
  statusName?: string
  studentName?: string
  arrive_date?: string
  arrive_time?: string
  pickup_location?: string
  traffic_no?: string
  process_remark?: string
}

export interface BoardingPickupSubmitPayload {
  admission_no: string
  pickup_type: number
  arrive_date: string
  arrive_time: string
  traffic_type: number
  traffic_no?: string
  pickup_location: string
  contact_phone: string
  companions?: string
  remark?: string
}

/** miniapp pickupRecord 列表常见包体 */
export type BoardingApiListPayload<T> =
  | T[]
  | {
      code?: number
      data?: T[] | { list?: T[]; records?: T[]; rows?: T[]; data?: T[] }
    }

/** miniapp pickupRecord 单对象常见包体 */
export type BoardingApiObjectPayload<T> = T | { code?: number; data?: T }

/** submit/cancel 写操作 body 通常为空 */
export type BoardingMutationResult = null | boolean | Record<string, unknown>

/** GET /dormitory/student/search/ 床位树 */
export interface StudentRoomSearchBed {
  label?: string
  room?: {
    number?: string
    floor?: {
      name?: string
      building?: { name?: string }
    }
  }
}

export interface StudentRoomSearchRecord {
  bed?: StudentRoomSearchBed[]
}

export type StudentRoomSearchPayload = StudentRoomSearchRecord[]

export interface BoardingPickupDetail {
  id: string | number
  status: number
  statusName?: string
  pickup_type?: number
  pickupType?: number
  pickup_type_name?: string
  pickupTypeName?: string
  traffic_type?: number
  trafficType?: number
  traffic_type_name?: string
  trafficTypeName?: string
  arrive_date?: string
  arriveDate?: string
  arrive_time?: string
  arriveTime?: string
  traffic_no?: string
  trafficNo?: string
  pickup_location?: string
  pickupLocation?: string
  contact_phone?: string
  contactPhone?: string
  companions?: string
  remark?: string
}
