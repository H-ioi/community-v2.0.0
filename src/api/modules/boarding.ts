/**
 * 寄宿接送记录接口（isacommunity/dormitory/miniapp/pickupRecord）。
 */
import type { ApiResponse } from '@/types/modules/http'
import type {
  BoardingApiListPayload,
  BoardingApiObjectPayload,
  BoardingMutationResult,
  BoardingPickupDetail,
  BoardingPickupRecord,
  BoardingPickupSubmitPayload
} from '@/types/modules/boarding'
import { API_NEW_BASE_URL } from '@/utils/api-endpoints'
import { unwrapIsaMiniappPayload } from '@/utils/modules/api-payload'
import { appendQueryToUrl } from '@/utils/query-string'
import { request } from '@/utils/request'

const base = `${API_NEW_BASE_URL}/dormitory/miniapp/pickupRecord`

function unwrapPickupPayload<T>(payload: unknown): T | null {
  if (payload != null && typeof payload === 'object') {
    const body = payload as Record<string, unknown>
    if (body.code != null && Number(body.code) !== 0) {
      return null
    }
  }
  return unwrapIsaMiniappPayload<T>(payload)
}

function extractPickupRows(payload: unknown): Record<string, unknown>[] {
  const top = unwrapPickupPayload<unknown>(payload)
  if (Array.isArray(top)) {
    return top as Record<string, unknown>[]
  }
  if (!top || typeof top !== 'object') {
    return []
  }
  const record = top as Record<string, unknown>
  for (const key of ['list', 'records', 'rows', 'data']) {
    const value = record[key]
    if (Array.isArray(value)) {
      return value as Record<string, unknown>[]
    }
  }
  return []
}

function normalizePickupRecord(raw: Record<string, unknown>): BoardingPickupRecord | null {
  const id = raw.id
  if (id === undefined || id === null || id === '') {
    return null
  }
  return {
    id: id as string | number,
    status: Number(raw.status ?? 0),
    statusName: String(raw.statusName ?? raw.status_name ?? ''),
    studentName: String(raw.studentName ?? raw.student_name ?? ''),
    arrive_date: String(raw.arrive_date ?? raw.arriveDate ?? ''),
    arrive_time: String(raw.arrive_time ?? raw.arriveTime ?? ''),
    pickup_location: String(raw.pickup_location ?? raw.pickupLocation ?? ''),
    traffic_no: String(raw.traffic_no ?? raw.trafficNo ?? ''),
    process_remark: String(raw.process_remark ?? raw.processRemark ?? '')
  }
}

function normalizePickupList(payload: unknown): BoardingPickupRecord[] {
  return extractPickupRows(payload)
    .map((row) => normalizePickupRecord(row))
    .filter((item): item is BoardingPickupRecord => item !== null)
}

const boardingApi = {
  list: {
    url: `${base}/list`,
    name: '接送记录列表',
    get: async function (
      this: { url: string },
      admissionNo: string
    ): Promise<ApiResponse<BoardingPickupRecord[]>> {
      const response = await request<BoardingApiListPayload<Record<string, unknown>>>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: {
          admissionNo,
          admission_no: admissionNo
        }
      })
      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: [] as BoardingPickupRecord[]
        }
      }
      return {
        code: 0,
        message: 'ok',
        data: normalizePickupList(response.data)
      }
    }
  },

  detail: {
    url: `${base}/detail`,
    name: '接送记录详情',
    get: async function (
      this: { url: string },
      id: string | number,
      admissionNo: string
    ): Promise<ApiResponse<BoardingPickupDetail | null>> {
      const response = await request<BoardingApiObjectPayload<BoardingPickupDetail>>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: { id, admissionNo }
      })
      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: null as BoardingPickupDetail | null
        }
      }
      const detail = unwrapPickupPayload<BoardingPickupDetail>(response.data)
      return {
        code: 0,
        message: 'ok',
        data: detail
      }
    }
  },

  submit: {
    url: `${base}/submit`,
    name: '提交接送申请',
    post: async function (
      this: { url: string },
      payload: BoardingPickupSubmitPayload
    ): Promise<ApiResponse<boolean>> {
      const response = await request<BoardingMutationResult>({
        url: this.url,
        method: 'POST',
        platform: 'new',
        data: payload
      })
      return {
        code: response.code,
        message: response.message,
        data: response.code === 0
      }
    }
  },

  cancel: {
    url: `${base}/cancel`,
    name: '取消接送申请',
    post: async function (
      this: { url: string },
      id: string | number,
      admissionNo: string
    ): Promise<ApiResponse<boolean>> {
      const response = await request<BoardingMutationResult>({
        url: appendQueryToUrl(this.url, { id, admissionNo }),
        method: 'POST',
        platform: 'new',
        data: {}
      })
      return {
        code: response.code,
        message: response.message,
        data: response.code === 0
      }
    }
  }
}

export default boardingApi
