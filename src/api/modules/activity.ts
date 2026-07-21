/**
 * 校园活动外部接口（activityExternal）。
 * 新网关响应常包在 `{ success, data }` 中，本模块统一解包；需 VERSION 头的请求走 `activityExternalHeaders()`。
 * 支付/年会邮箱/openid 等仍走 legacy java 后端。
 */
import type {
  ActivityAnnualMeetingEmailPayload,
  ActivityBlessingItem,
  ActivityBlessingListQuery,
  ActivityBlessingSubmitPayload,
  ActivityBlessingSubmitResult,
  ActivityCreatePaymentPayload,
  ActivityCreateTicketPayload,
  ActivityDetailRaw,
  ActivityFeedbackCheckQuery,
  ActivityFeedbackCheckResult,
  ActivityFeedbackSubmitPayload,
  ActivityFixedStudentInfoPayload,
  ActivityHistoryStudent,
  ActivityMyTicketsQuery,
  ActivityOrderTicketRaw,
  ActivityProgramDetail,
  ActivityProgramVoteQuery,
  ActivityProgramVotedInfo,
  ActivityProgramVotedQuery,
  ActivityQuestionnaireQuery,
  ActivityQuestionnaireRaw,
  ActivitySchoolOption,
  ActivitySelfCheckinPayload,
  ActivitySelfCheckinResult,
  ActivitySpecialAnswer,
  ActivitySpecialAnswerQuery,
  ActivityStudentSurveyPayload,
  ActivityTicketOrderItem,
  ActivityTicketsQuery,
  ActivityListItem,
  ActivityListPageResult,
  ActivityListQuery,
  ActivityWxPrepayParams,
  StaffScanCheckinPayload,
  StaffScanCheckinResult,
  StaffScanQueryPayload,
  StaffScanTicket
} from '@/types/modules/activity'
import type { GatewaySuccessPayload } from '@/types/modules/http'
import type { ProgramFromCodeMeta } from '@/types/modules/registration'
import {
  ACTIVITY_EXTERNAL_BASE,
  ACTIVITY_SCREEN_H5_BASE,
  API_LEGACY_BASE_URL,
  API_LOGIN_BASE_URL,
  JAVA_BASE
} from '@/utils/api-endpoints'
import {
  activityExternalHeaders,
  mapApiResponse,
  unwrapActivityExternalPage
} from '@/utils/modules/activity-external'
import { unwrapGatewayList } from '@/utils/modules/api-payload'
import { request } from '@/utils/request'

function readRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {}
  }
  return value as Record<string, unknown>
}

function coerceScalar(value: unknown): string | number | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined
  }
  if (typeof value === 'string' || typeof value === 'number') {
    return value
  }
  return undefined
}

function cleanQuery(query: ActivityListQuery) {
  const next: Record<string, string | number | string[] | number[]> = {}
  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return
    }
    if (Array.isArray(value) && value.length === 0) {
      return
    }
    next[key] = value
  })
  return next
}

function normalizeActivityTicketOrderItem(raw: ActivityTicketOrderItem): ActivityTicketOrderItem {
  const root = readRecord(raw)
  const activityRaw = readRecord(raw.activity)
  const activityId = coerceScalar(
    activityRaw.id ?? raw.activityId ?? raw.activity_id ?? root.activity_id ?? root.activityId
  )

  return {
    ...raw,
    id: coerceScalar(raw.id ?? raw.order_id ?? root.ticket_id),
    outer_id: raw.outer_id ?? raw.orderNo ?? String(root.outer_id ?? ''),
    fee: coerceScalar(raw.fee ?? raw.paidAmount ?? root.paid_amount),
    person: Number(raw.person ?? raw.peopleCount ?? root.person ?? 0) || undefined,
    activityId,
    activity_id: activityId,
    activity: {
      ...raw.activity,
      id: activityId,
      cn_name: String(activityRaw.cn_name ?? ''),
      en_name: String(activityRaw.en_name ?? ''),
      start_date: String(activityRaw.start_date ?? ''),
      start_time: String(activityRaw.start_time ?? ''),
      end_time: String(activityRaw.end_time ?? ''),
      cn_location: String(activityRaw.cn_location ?? ''),
      en_location: String(activityRaw.en_location ?? ''),
      image: String(activityRaw.image ?? ''),
      ticket_price: coerceScalar(activityRaw.ticket_price)
    }
  }
}

function unwrapTicketOrderList(payload: unknown): ActivityTicketOrderItem[] {
  if (Array.isArray(payload)) {
    return payload.map((item) => normalizeActivityTicketOrderItem(item as ActivityTicketOrderItem))
  }
  if (!payload || typeof payload !== 'object') {
    return []
  }
  const gateway = payload as GatewaySuccessPayload<ActivityTicketOrderItem[]>
  if (gateway.success === false) {
    return []
  }
  const inner = gateway.data ?? payload
  if (!Array.isArray(inner)) {
    return []
  }
  return inner.map((item) => normalizeActivityTicketOrderItem(item as ActivityTicketOrderItem))
}


function unwrapGatewayDetail<T>(payload: unknown): { data: T | null; message?: string } {
  if (!payload || typeof payload !== 'object') {
    return { data: null }
  }
  const gateway = payload as GatewaySuccessPayload<T>
  if (gateway.success === false) {
    return { data: null, message: gateway.msg }
  }
  return { data: (gateway.data ?? payload) as T }
}

function unwrapGatewayListWithMessage<T>(payload: unknown): { data: T[]; message?: string } {
  if (Array.isArray(payload)) {
    return { data: payload }
  }
  if (!payload || typeof payload !== 'object') {
    return { data: [] }
  }
  const gateway = payload as GatewaySuccessPayload<T[]>
  if (gateway.success === false) {
    return { data: [], message: gateway.msg }
  }
  const inner = gateway.data ?? payload
  return { data: Array.isArray(inner) ? inner : [] }
}

const activityApi = {
  listPage: {
    url: `${ACTIVITY_EXTERNAL_BASE}/activity`,
    name: '活动分页',
    get: async function (this: { url: string }, query: ActivityListQuery) {
      const response = await request<ActivityListPageResult>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: cleanQuery(query),
        header: activityExternalHeaders()
      })
      return mapApiResponse(response, (payload) =>
        unwrapActivityExternalPage<ActivityListItem>(payload)
      )
    }
  },

  schoolList: {
    url: `${ACTIVITY_EXTERNAL_BASE}/getSchoolList`,
    name: '活动校区列表',
    get: async function (this: { url: string }) {
      const response = await request<ActivitySchoolOption[]>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        header: activityExternalHeaders()
      })
      return mapApiResponse(response, (data) => unwrapGatewayList<ActivitySchoolOption>(data))
    }
  },

  detail: {
    url: `${ACTIVITY_EXTERNAL_BASE}/activity`,
    name: '活动详情',
    get: async function (this: { url: string }, id: string | number) {
      const response = await request<ActivityDetailRaw>({
        url: `${this.url}/${id}`,
        method: 'GET',
        platform: 'new',
        header: activityExternalHeaders()
      })
      if (response.code !== 0) {
        return response
      }
      const { data, message } = unwrapGatewayDetail<ActivityDetailRaw>(response.data)
      return { ...response, data, message: message || response.message }
    }
  },

  tickets: {
    url: `${ACTIVITY_EXTERNAL_BASE}/ticket`,
    name: '活动门票列表',
    get: async function (this: { url: string }, query: ActivityTicketsQuery) {
      const response = await request<ActivityOrderTicketRaw[]>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: {
          parent_id: query.parent_id,
          activity_id: query.activity_id
        },
        header: activityExternalHeaders()
      })
      if (response.code !== 0) {
        return response
      }
      const { data, message } = unwrapGatewayListWithMessage<ActivityOrderTicketRaw>(response.data)
      return { ...response, data, message: message || response.message }
    }
  },

  listMyTickets: {
    url: `${ACTIVITY_EXTERNAL_BASE}/ticket`,
    name: '我的报名门票',
    get: async function (this: { url: string }, query: ActivityMyTicketsQuery) {
      const data: Record<string, string | number> = {
        parent_id: query.parent_id
      }
      if (query.activity_id !== undefined && query.activity_id !== '') {
        data.activity_id = query.activity_id
      }
      const response = await request<ActivityTicketOrderItem[]>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data,
        header: activityExternalHeaders()
      })
      return mapApiResponse(response, unwrapTicketOrderList)
    }
  },

  createTicket: {
    url: `${ACTIVITY_EXTERNAL_BASE}/ticket`,
    name: '创建门票',
    post: async function (this: { url: string }, payload: ActivityCreateTicketPayload) {
      const response = await request<ActivityOrderTicketRaw | string | number>({
        url: this.url,
        method: 'POST',
        platform: 'new',
        data: payload,
        header: activityExternalHeaders()
      })
      if (response.code !== 0) {
        return response
      }
      const payloadData = response.data
      if (!payloadData || typeof payloadData !== 'object') {
        return response
      }
      const { data, message } = unwrapGatewayDetail<ActivityOrderTicketRaw | string | number>(
        payloadData
      )
      return { ...response, data, message: message || response.message }
    }
  },

  confirmFreeTicket: {
    url: `${ACTIVITY_EXTERNAL_BASE}/free-ticket/pay`,
    name: '确认免费票',
    post: async function (this: { url: string }, ticketId: string | number) {
      const response = await request<{ success?: boolean; err_msg?: string }>({
        url: this.url,
        method: 'POST',
        platform: 'new',
        data: { ticket_id: Number(ticketId) || 0 },
        header: activityExternalHeaders()
      })
      if (response.code !== 0) {
        return response
      }
      const payload = response.data
      if (!payload || typeof payload !== 'object') {
        return { ...response, data: { success: true } }
      }
      const gateway = payload as GatewaySuccessPayload<{ success?: boolean; err_msg?: string }>
      if (gateway.success === false) {
        return { ...response, data: { success: false }, message: gateway.msg || response.message }
      }
      return {
        ...response,
        data: (gateway.data ?? payload) as { success?: boolean; err_msg?: string }
      }
    }
  },

  questionnaire: {
    url: `${ACTIVITY_EXTERNAL_BASE}/questionnaire`,
    name: '活动问卷',
    get: async function (this: { url: string }, query: ActivityQuestionnaireQuery) {
      const response = await request<ActivityQuestionnaireRaw | null>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: {
          activity_id: query.activity_id,
          externId: query.externId || undefined
        },
        header: activityExternalHeaders()
      })
      if (response.code !== 0) {
        return response
      }
      const { data, message } = unwrapGatewayDetail<ActivityQuestionnaireRaw>(response.data)
      return { ...response, data, message: message || response.message }
    }
  },

  checkAnnualMeetingEmail: {
    url: `${JAVA_BASE}/activity/free-ticket/checkemail/`,
    name: '年会邮箱校验',
    post: async function (this: { url: string }, payload: ActivityAnnualMeetingEmailPayload) {
      return request<{ err_msg?: string }>({
        url: this.url,
        method: 'POST',
        data: payload,
        platform: 'legacy',
        noEncrypt: true,
        authMode: 'raw'
      })
    }
  },

  openIdForPay: {
    url: `${JAVA_BASE}/activity/get-user-info-for-pay/`,
    name: '支付 OpenId',
    get: async function (this: { url: string }, code: string) {
      return request<{ openid?: string }>({
        url: this.url,
        method: 'GET',
        data: { code },
        platform: 'legacy',
        noEncrypt: true,
        authMode: 'raw'
      })
    }
  },

  historyStudentByParent: {
    url: `${ACTIVITY_EXTERNAL_BASE}/get-history-student-by-parent`,
    name: '家长历史学生',
    get: async function (this: { url: string }, parentId: string | number) {
      const response = await request<ActivityHistoryStudent[]>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: { parent_id: parentId },
        header: activityExternalHeaders()
      })
      if (response.code !== 0) {
        return response
      }
      const { data, message } = unwrapGatewayListWithMessage<ActivityHistoryStudent>(response.data)
      return { ...response, data, message: message || response.message }
    }
  },

  saveActivityStudentSurvey: {
    url: `${ACTIVITY_EXTERNAL_BASE}/student-survey`,
    name: '保存活动学生问卷',
    post: async function (this: { url: string }, payload: ActivityStudentSurveyPayload) {
      const data: Record<string, string | number> = {
        birthDate: payload.birthDate,
        createTime: payload.createTime || '',
        gender: Number(payload.gender || 0),
        name: payload.name,
        parentId: Number(payload.parentId || 0),
        questionnaireId: Number(payload.questionnaireId || 0),
        school: payload.school,
        updateTime: payload.updateTime || ''
      }
      if (payload.id !== undefined && payload.id !== null && String(payload.id).trim() !== '') {
        const sid = Number(payload.id)
        data.id = Number.isNaN(sid) ? payload.id : sid
      }
      const response = await request<boolean>({
        url: this.url,
        method: 'POST',
        platform: 'new',
        data,
        header: activityExternalHeaders()
      })
      if (response.code !== 0) {
        return response
      }
      const payloadData = response.data
      if (typeof payloadData === 'boolean') {
        return response
      }
      const gateway = payloadData as GatewaySuccessPayload<unknown>
      if (gateway.success === false) {
        return { ...response, data: false, message: gateway.msg || response.message }
      }
      return { ...response, data: true }
    }
  },

  saveFixedStudentInfo: {
    url: `${API_LOGIN_BASE_URL}/questionnaire/fixed-student-info/`,
    name: '保存固定学生信息',
    post: async function (this: { url: string }, payload: ActivityFixedStudentInfoPayload) {
      const response = await request<boolean>({
        url: this.url,
        method: 'POST',
        data: payload,
        platform: 'legacy',
        noEncrypt: true,
        authMode: 'raw'
      })
      if (response.code !== 0) {
        return response
      }
      return { ...response, data: true }
    }
  },

  createPayment: {
    url: `${API_LEGACY_BASE_URL}/payment/create/`,
    name: '创建活动支付',
    post: async function (this: { url: string }, payload: ActivityCreatePaymentPayload) {
      const response = await request<ActivityWxPrepayParams | null>({
        url: this.url,
        method: 'POST',
        data: payload,
        platform: 'legacy',
        noEncrypt: true,
        authMode: 'raw'
      })
      if (response.code !== 0 || !response.data) {
        return { ...response, data: null }
      }
      const payloadData = response.data
      if (typeof payloadData !== 'object') {
        return { ...response, data: null }
      }
      const root = payloadData as ActivityWxPrepayParams & {
        data?: ActivityWxPrepayParams
      }
      const inner = root.data && typeof root.data === 'object' ? root.data : null
      const prepayId = root.prepay_id || inner?.prepay_id
      if (!prepayId && !root.timeStamp && !inner?.timeStamp) {
        return { ...response, data: null }
      }
      if (root.timeStamp) {
        return { ...response, data: root }
      }
      if (inner?.timeStamp) {
        return { ...response, data: inner }
      }
      return {
        ...response,
        data: inner && !root.prepay_id ? { ...root, ...inner } : root
      }
    }
  },

  verifyMagicNo: {
    url: `${JAVA_BASE}/activity/staff-scan/verify/`,
    name: '验证员工验证码',
    get: async function (this: { url: string }, magicNo: string) {
      return request<{ result?: boolean }>({
        url: this.url,
        method: 'GET',
        data: { magic_no: magicNo },
        noEncrypt: true,
        authMode: 'raw'
      })
    }
  },

  findTicketByQrCode: {
    url: `${JAVA_BASE}/activity/staff-scan/query/`,
    name: '扫码查门票',
    get: async function (this: { url: string }, payload: StaffScanQueryPayload) {
      const response = await request<StaffScanTicket | null>({
        url: this.url,
        method: 'GET',
        data: payload,
        noEncrypt: true,
        authMode: 'raw'
      })
      if (response.code !== 0 || !response.data || typeof response.data !== 'object') {
        return { ...response, data: null }
      }
      return response
    }
  },

  staffScanCheckin: {
    url: `${JAVA_BASE}/activity/staff-scan/checkin/`,
    name: '员工扫码签到',
    post: async function (this: { url: string }, payload: StaffScanCheckinPayload) {
      const response = await request<StaffScanCheckinResult | null>({
        url: this.url,
        method: 'POST',
        data: payload,
        noEncrypt: true,
        authMode: 'raw'
      })
      if (response.code !== 0) {
        return { ...response, data: null }
      }
      const payloadData = response.data
      if (!payloadData || typeof payloadData !== 'object') {
        return { ...response, data: null }
      }
      return response
    }
  },

  selfCheckin: {
    url: `${ACTIVITY_EXTERNAL_BASE}/self-checkin`,
    name: '自助签到',
    post: async function (this: { url: string }, payload: ActivitySelfCheckinPayload) {
      const response = await request<ActivitySelfCheckinResult>({
        url: this.url,
        method: 'POST',
        platform: 'new',
        data: payload,
        header: activityExternalHeaders()
      })
      if (response.code !== 0) {
        return response
      }
      const payloadData = response.data
      if (!payloadData || typeof payloadData !== 'object') {
        return { ...response, data: {} }
      }
      const { data, message } = unwrapGatewayDetail<ActivitySelfCheckinResult>(payloadData)
      return { ...response, data, message: message || response.message }
    }
  },

  programFromCode: {
    url: `${ACTIVITY_EXTERNAL_BASE}/program/from-code`,
    name: '节目码元信息',
    get: async function (this: { url: string }, activityId: string | number) {
      const response = await request<ProgramFromCodeMeta | null>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: { activity_id: activityId },
        header: activityExternalHeaders()
      })
      if (response.code !== 0) {
        return response
      }
      const { data, message } = unwrapGatewayDetail<ProgramFromCodeMeta>(response.data)
      return { ...response, data, message: message || response.message }
    }
  },

  blessingList: {
    url: `${ACTIVITY_SCREEN_H5_BASE}/program/blessing`,
    name: '祝福列表',
    get: async function (this: { url: string }, query: ActivityBlessingListQuery) {
      const response = await request<ActivityBlessingItem[]>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: {
          ticket_id: query.ticket_id,
          program_id: query.program_id
        },
        header: activityExternalHeaders()
      })
      if (response.code !== 0) {
        return response
      }
      const { data, message } = unwrapGatewayListWithMessage<ActivityBlessingItem>(response.data)
      return { ...response, data, message: message || response.message }
    }
  },

  submitBlessing: {
    url: `${ACTIVITY_EXTERNAL_BASE}/program/blessing`,
    name: '提交祝福',
    post: async function (this: { url: string }, payload: ActivityBlessingSubmitPayload) {
      const response = await request<ActivityBlessingSubmitResult>({
        url: this.url,
        method: 'POST',
        platform: 'new',
        data: {
          content: payload.content,
          parentId: payload.parentId,
          programId: payload.programId,
          ticketId: payload.ticketId,
          visible: payload.visible ?? 0
        },
        header: activityExternalHeaders()
      })
      if (response.code !== 0) {
        return response
      }
      const payloadData = response.data
      if (!payloadData || typeof payloadData !== 'object') {
        return response
      }
      const { data, message } = unwrapGatewayDetail<ActivityBlessingSubmitResult>(payloadData)
      return { ...response, data, message: message || response.message }
    }
  },

  programDetail: {
    url: `${ACTIVITY_EXTERNAL_BASE}/program`,
    name: '节目详情',
    get: async function (this: { url: string }, programId: string | number) {
      const response = await request<ActivityProgramDetail | null>({
        url: `${this.url}/${programId}`,
        method: 'GET',
        platform: 'new',
        header: activityExternalHeaders()
      })
      if (response.code !== 0) {
        return response
      }
      const { data, message } = unwrapGatewayDetail<ActivityProgramDetail>(response.data)
      return { ...response, data, message: message || response.message }
    }
  },

  programVoted: {
    url: `${ACTIVITY_EXTERNAL_BASE}/program/voted`,
    name: '节目投票状态',
    get: async function (this: { url: string }, query: ActivityProgramVotedQuery) {
      const response = await request<ActivityProgramVotedInfo | null>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: {
          program_id: Number(query.program_id) || 0,
          ticket_id: Number(query.ticket_id) || 0
        },
        header: activityExternalHeaders()
      })
      if (response.code !== 0) {
        return response
      }
      const { data, message } = unwrapGatewayDetail<ActivityProgramVotedInfo>(response.data)
      return { ...response, data, message: message || response.message }
    }
  },

  submitProgramVote: {
    url: `${ACTIVITY_EXTERNAL_BASE}/program/voting`,
    name: '提交节目投票',
    post: async function (this: { url: string }, query: ActivityProgramVoteQuery) {
      const programId = Number(query.program_id) || 0
      const ticketId = Number(query.ticket_id) || 0
      const topicId = Number(query.topic_id) || 0
      const response = await request<{ success?: boolean }>({
        url: `${this.url}?program_id=${programId}&ticket_id=${ticketId}&topic_id=${topicId}`,
        method: 'POST',
        platform: 'new',
        data: {},
        header: activityExternalHeaders()
      })
      if (response.code !== 0) {
        return response
      }
      const payload = response.data
      if (!payload || typeof payload !== 'object') {
        return { ...response, data: { success: true } }
      }
      const gateway = payload as GatewaySuccessPayload<{ success?: boolean }>
      if (gateway.success === false) {
        return { ...response, data: { success: false }, message: gateway.msg || response.message }
      }
      return { ...response, data: { success: true } }
    }
  },

  cancelProgramVote: {
    url: `${ACTIVITY_EXTERNAL_BASE}/program/cancel-voting`,
    name: '取消节目投票',
    post: async function (this: { url: string }, query: ActivityProgramVoteQuery) {
      const programId = Number(query.program_id) || 0
      const ticketId = Number(query.ticket_id) || 0
      const topicId = Number(query.topic_id) || 0
      const response = await request<{ success?: boolean }>({
        url: `${this.url}?program_id=${programId}&ticket_id=${ticketId}&topic_id=${topicId}`,
        method: 'POST',
        platform: 'new',
        data: {},
        header: activityExternalHeaders()
      })
      if (response.code !== 0) {
        return response
      }
      const payload = response.data
      if (!payload || typeof payload !== 'object') {
        return { ...response, data: { success: true } }
      }
      const gateway = payload as GatewaySuccessPayload<{ success?: boolean }>
      if (gateway.success === false) {
        return { ...response, data: { success: false }, message: gateway.msg || response.message }
      }
      return { ...response, data: { success: true } }
    }
  },

  feedbackCheck: {
    url: `${ACTIVITY_EXTERNAL_BASE}/feedback/check`,
    name: '反馈资格检查',
    get: async function (this: { url: string }, query: ActivityFeedbackCheckQuery) {
      const response = await request<ActivityFeedbackCheckResult | null>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: {
          activity_id: Number(query.activity_id) || 0,
          parent_id: Number(query.parent_id) || 0,
          phone_number: query.phone_number || ''
        },
        header: activityExternalHeaders()
      })
      if (response.code !== 0) {
        return response
      }
      const { data, message } = unwrapGatewayDetail<ActivityFeedbackCheckResult>(response.data)
      return { ...response, data, message: message || response.message }
    }
  },

  submitFeedback: {
    url: `${ACTIVITY_EXTERNAL_BASE}/feedback`,
    name: '提交活动反馈',
    post: async function (this: { url: string }, payload: ActivityFeedbackSubmitPayload) {
      const response = await request<{ success?: boolean; message?: string }>({
        url: this.url,
        method: 'POST',
        platform: 'new',
        data: payload,
        header: activityExternalHeaders()
      })
      if (response.code !== 0) {
        return { ...response, data: { success: false, message: response.message } }
      }
      const payloadData = response.data
      if (!payloadData || typeof payloadData !== 'object') {
        return { ...response, data: { success: true } }
      }
      const gateway = payloadData as GatewaySuccessPayload<{ success?: boolean; message?: string }>
      if (gateway.success === false) {
        return {
          ...response,
          data: { success: false, message: gateway.msg || response.message }
        }
      }
      return {
        ...response,
        data: { success: true, message: gateway.msg || response.message }
      }
    }
  },

  specialAnswer: {
    url: `${JAVA_BASE}/questionnaire/get-special-answer/`,
    name: '特殊问卷答案',
    get: async function (this: { url: string }, query: ActivitySpecialAnswerQuery) {
      const response = await request<ActivitySpecialAnswer[]>({
        url: this.url,
        method: 'GET',
        data: query,
        platform: 'legacy',
        noEncrypt: true,
        authMode: 'raw'
      })
      return mapApiResponse(response, (data) => unwrapGatewayList<ActivitySpecialAnswer>(data))
    }
  }
}

export default activityApi
