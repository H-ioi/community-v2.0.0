/**
 * 访校预约：legacy gate `/gate/appointment/*` + 科学城 CardSolution 访客接口。
 */
import type { ApiResponse } from '@/types/modules/http'
import type {
  AppointmentGatePayload,
  AppointmentItem,
  AppointmentSavePayload,
  CardSolutionEnvelope,
  ScienceCityInterviewee,
  ScienceCityVisitSubmitPayload
} from '@/types/modules/appointment'
import { API_LEGACY_BASE_URL } from '@/utils/api-endpoints'
import { legacyNoEncryptOptions } from '@/utils/modules/api-request-options'
import { request } from '@/utils/request'

function unwrapLegacyGateData<T>(payload: unknown): T | null {
  if (payload == null) {
    return null
  }
  if (typeof payload !== 'object') {
    return payload as T
  }
  const body = payload as Record<string, unknown>
  if ('data' in body) {
    return body.data as T
  }
  return payload as T
}

const gateBase = `${API_LEGACY_BASE_URL}/gate/appointment`
const cardSolutionBase =
  import.meta.env.VITE_API_SCIENCE_CITY_VISITOR_BASE_URL || 'https://visitor.isagzsc.com'

const appointmentApi = {
  item: {
    name: '预约详情',
    get: async (id: string | number): Promise<ApiResponse<AppointmentItem | null>> => {
      const response = await request<AppointmentGatePayload<AppointmentItem>>({
        url: `${gateBase}/item/${id}`,
        method: 'GET',
        ...legacyNoEncryptOptions()
      })
      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: null as AppointmentItem | null
        }
      }
      const data = unwrapLegacyGateData<AppointmentItem>(response.data)
      return { code: 0, message: 'ok', data: data ?? null }
    }
  },

  list: {
    name: '预约历史',
    get: async (parentId: string | number): Promise<ApiResponse<AppointmentItem[]>> => {
      const response = await request<AppointmentGatePayload<AppointmentItem[]>>({
        url: `${gateBase}/list/${parentId}`,
        method: 'GET',
        ...legacyNoEncryptOptions()
      })
      if (response.code !== 0) {
        return { code: response.code, message: response.message, data: [] as AppointmentItem[] }
      }
      const data = unwrapLegacyGateData<AppointmentItem[]>(response.data)
      return { code: 0, message: 'ok', data: Array.isArray(data) ? data : [] }
    }
  },

  save: {
    url: `${gateBase}/save`,
    name: '保存预约',
    post: async function (
      this: { url: string },
      payload: AppointmentSavePayload
    ): Promise<ApiResponse<boolean>> {
      const response = await request<AppointmentGatePayload<boolean>>({
        url: this.url,
        method: 'POST',
        data: {
          parentid: payload.parentid,
          cardid: payload.cardid,
          phone: payload.phone,
          certificate_number: payload.certificate_number
        },
        ...legacyNoEncryptOptions()
      })
      if (response.code !== 0) {
        return { code: response.code, message: response.message, data: false }
      }
      const data = unwrapLegacyGateData<boolean>(response.data)
      return { code: 0, message: 'ok', data: Boolean(data) }
    }
  },

  getPersonByPhone: {
    name: '按手机号查被访人',
    post: async (phone: string): Promise<ApiResponse<ScienceCityInterviewee | null>> => {
      const response = await request<CardSolutionEnvelope<ScienceCityInterviewee>>({
        url: `${cardSolutionBase}/CardSolution/card/visitor/getPersonByPhone/${encodeURIComponent(phone)}?systime=${Date.now()}`,
        method: 'POST',
        ...legacyNoEncryptOptions(),
        skipAuthRedirect: true
      })
      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: null as ScienceCityInterviewee | null
        }
      }
      const body = response.data
      if (!body?.success) {
        return { code: -1, message: body?.errMsg || 'interviewee not found', data: null }
      }
      const id = body.id ?? body.data?.id
      const name = body.name ?? body.data?.name
      if (id == null || !name) {
        return { code: -1, message: 'invalid interviewee response', data: null }
      }
      return { code: 0, message: 'ok', data: { id, name } }
    }
  },

  createVisitorAppointment: {
    name: '提交访校预约',
    post: async (payload: ScienceCityVisitSubmitPayload): Promise<ApiResponse<string | null>> => {
      const response = await request<CardSolutionEnvelope<string>>({
        url: `${cardSolutionBase}/CardSolution/card/visitor/appointment?systime=${Date.now()}`,
        method: 'POST',
        ...legacyNoEncryptOptions(),
        skipAuthRedirect: true,
        // uni.request data 类型较宽；CardSolution 网关接受 JSON 对象
        data: payload as unknown as Record<string, unknown>
      })
      if (response.code !== 0) {
        return { code: response.code, message: response.message, data: null as string | null }
      }
      const body = response.data
      if (!body?.success) {
        return { code: -1, message: body?.errMsg || 'appointment failed', data: null }
      }
      const cardId = body.data
      if (cardId == null || cardId === '') {
        return { code: -1, message: 'empty card id', data: null }
      }
      return { code: 0, message: 'ok', data: String(cardId) }
    }
  }
}

export default appointmentApi
