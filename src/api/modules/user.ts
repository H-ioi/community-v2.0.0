/**
 * 家长扩展信息：主号判断、活动报名表单（personal-info）。
 * 主号接口响应结构多层嵌套，由 `parseIsMasterResult` 解析。
 */
import type { PersonalInfoPayload, PersonalInfoRecord } from '@/types/modules/profile'
import type { UserIsMasterPayload } from '@/types/modules/user'
import { request } from '@/utils/request'
import { API_LOGIN_BASE_URL } from '@/utils/api-endpoints'

const isaBase = import.meta.env.VITE_API_ISA_GATEWAY_BASE_URL
const personalInfoBase = `${API_LOGIN_BASE_URL}/activity/personal-info`

function parseIsMasterResult(payload: unknown): boolean {
  if (payload === true) {
    return true
  }
  if (!payload || typeof payload !== 'object') {
    return false
  }
  const body = payload as { data?: boolean; result?: { data?: boolean } }
  if (body.data === true) {
    return true
  }
  return body.result?.data === true
}

export default {
  isMaster: {
    url: `${isaBase}/isadatacenter/commoninterface/getIsmaseter`,
    name: '是否主号',
    async get(this: { url: string }, telephoneNumber: string) {
      if (!telephoneNumber) {
        return { code: 0, message: 'ok', data: false }
      }

      const response = await request<UserIsMasterPayload>({
        url: this.url,
        method: 'GET',
        data: { telephoneNumber },
        noEncrypt: true,
        authMode: 'raw'
      })

      if (response.code !== 0) {
        return { code: response.code, message: response.message, data: false }
      }

      return {
        code: 0,
        message: 'ok',
        data: parseIsMasterResult(response.data)
      }
    }
  },

  personalInfo: {
    url: `${personalInfoBase}/`,
    name: '活动个人信息',
    get: async function (this: { url: string }, parentId: string) {
      if (!parentId) {
        return { code: 400, message: 'missing parent id', data: null as PersonalInfoRecord | null }
      }

      const response = await request<PersonalInfoRecord | null>({
        url: `${personalInfoBase}/${parentId}/`,
        method: 'GET',
        noEncrypt: true,
        authMode: 'raw'
      })

      if (response.code === 401) {
        return response
      }

      const record = response.data
      if (!record || typeof record !== 'object' || !('id' in record)) {
        return { code: 404, message: 'not found', data: null }
      }

      return { code: 0, message: 'ok', data: record }
    },

    post: function (this: { url: string }, payload: PersonalInfoPayload) {
      return request<PersonalInfoRecord | null>({
        url: this.url,
        method: 'POST',
        data: payload,
        noEncrypt: true,
        authMode: 'raw'
      })
    },

    put: function (this: { url: string }, parentId: string, payload: PersonalInfoPayload) {
      return request<PersonalInfoRecord | null>({
        url: `${personalInfoBase}/${parentId}/`,
        method: 'PUT',
        data: { ...payload, parent_id: parentId },
        noEncrypt: true,
        authMode: 'raw'
      })
    }
  }
}
