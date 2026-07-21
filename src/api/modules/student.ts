/**
 * 学生接口模块。
 * 旧绑定学生接口可能要求 gateway apikey 与场景 header；真实值只允许由环境变量注入。
 */
import { request } from '@/utils/request'
import { API_LOGIN_BASE_URL } from '@/utils/api-endpoints'
import type { BoardingRoomInfo, StudentRoomSearchPayload } from '@/types/modules/boarding'
import type { StudentItem, StudentSearchResult } from '@/types/modules/user'

function unwrapRoomSearch(payload: unknown): BoardingRoomInfo | null {
  if (!Array.isArray(payload) || payload.length === 0) {
    return null
  }
  const first = payload[0] as {
    bed?: Array<{
      label?: string
      room?: {
        number?: string
        floor?: {
          name?: string
          building?: { name?: string }
        }
      }
    }>
  }
  const bed = first.bed?.[0]
  if (!bed?.room?.floor) {
    return null
  }
  return {
    building: bed.room.floor.building?.name || '',
    floor: bed.room.floor.name || '',
    room: bed.room.number || '',
    bed: bed.label || ''
  }
}

const base = '/api/v1/student'

export default {
  list: {
    url: `${base}/from-parent/`,
    name: '家长绑定学生列表',
    get(this: { url: string }) {
      /** GET from-parent：当前家长绑定学生；需 gateway apikey + x-target-scene */
      const apiKey = import.meta.env.VITE_API_GATEWAY_API_KEY

      return request<StudentItem[]>({
        url: this.url,
        method: 'GET',
        platform: 'legacy',
        authMode: 'raw',
        header: {
          ...(apiKey ? { apikey: apiKey, 'x-target-scene': 'community' } : {})
        }
      })
    }
  },

  searchByAdmissionNo: {
    url: base,
    name: '爱莎学号查询',
    async get(this: { url: string }, admissionNo: string) {
      const response = await request<StudentSearchResult | null>({
        url: `${this.url}/${encodeURIComponent(admissionNo)}/`,
        method: 'GET',
        data: { only_isa: 1 },
        platform: 'legacy',
        authMode: 'raw'
      })
      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message || 'student not found',
          data: null as StudentSearchResult | null
        }
      }
      return {
        code: 0,
        message: 'ok',
        data: response.data
      }
    }
  },

  findRoom: {
    url: `${API_LOGIN_BASE_URL}/dormitory/student/search/`,
    name: '学号查宿舍',
    async get(this: { url: string }, admissionNo: string) {
      const response = await request<StudentRoomSearchPayload>({
        url: this.url,
        method: 'GET',
        platform: 'legacy',
        authMode: 'raw',
        data: { admission_no: admissionNo }
      })
      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: null as BoardingRoomInfo | null
        }
      }
      return {
        code: 0,
        message: 'ok',
        data: unwrapRoomSearch(response.data)
      }
    }
  }
}
