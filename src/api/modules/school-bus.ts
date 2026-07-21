/**
 * School bus API (align old isacommunity/schoolbus.js *4wechat).
 */
import type {
  SchoolBusApplySubmitPayload,
  SchoolBusApplySubmitRawResult,
  SchoolBusApplySubmitResult,
  SchoolBusApiListPayload,
  SchoolBusApiObjectPayload,
  SchoolBusEditOrderRawResult,
  SchoolBusLineRaw,
  SchoolBusLineListQuery,
  SchoolBusLineStationPriceItem,
  SchoolBusOrderDetail,
  SchoolBusOrderEditPayload,
  SchoolBusOrderExistQuery,
  SchoolBusOrderLineIdItem,
  SchoolBusOrderListQuery,
  SchoolBusOrderLineQuery,
  SchoolBusOrderStationQuery,
  SchoolBusOrderWeekSchedule,
  SchoolBusPickupMethod,
  SchoolBusProtocolInfo,
  SchoolBusProtocolQuery,
  SchoolBusSection,
  SchoolBusSectionQuery,
  SchoolBusStudentInfo,
  SchoolBusStudentInfoQuery
} from '@/types/modules/school-bus'
import type { RequestOptions } from '@/types/modules/http'
import { BUS_COMMON_BASE, BUS_ORDER_BASE } from '@/utils/api-endpoints'
import { unwrapIsaMiniappPayload } from '@/utils/modules/api-payload'
import { uploadFileWithPrefix } from '@/utils/modules/file-upload'
import { request } from '@/utils/request'

function busRequest<T>(options: RequestOptions<T>) {
  const apiKey = import.meta.env.VITE_API_GATEWAY_API_KEY || import.meta.env.VITE_API_LEGACY_API_KEY
  const gatewayToken = import.meta.env.VITE_API_GATEWAY_TOKEN || '123456789012'
  return request<T>({
    ...options,
    platform: options.platform ?? 'new',
    authMode: options.authMode ?? 'raw',
    noEncrypt: options.noEncrypt ?? true,
    header: {
      'x-target-scene': 'community',
      ...(apiKey ? { apikey: apiKey } : {}),
      token: gatewayToken,
      ...options.header
    }
  })
}

function parseApplySubmitResult(
  body: SchoolBusApplySubmitRawResult | null
): SchoolBusApplySubmitResult {
  if (body === true) {
    return { success: true }
  }
  if (body == null || body === false) {
    return { success: false }
  }
  if (typeof body === 'string' || typeof body === 'number') {
    const orderId = String(body).trim()
    return orderId ? { success: true, orderId: body as string | number } : { success: false }
  }
  if (typeof body !== 'object') {
    return { success: false }
  }

  const record = body as Record<string, unknown>
  if (record.success === false) {
    return { success: false }
  }

  const nested = record.data
  if (typeof nested === 'object' && nested !== null) {
    const nestedRecord = nested as Record<string, unknown>
    const orderId = nestedRecord.id
    if (orderId != null && orderId !== '') {
      return { success: true, orderId: orderId as string | number }
    }
    if (nestedRecord.success === true || Object.keys(nestedRecord).length > 0) {
      return { success: true }
    }
  }

  if (record.success === true || record.id != null) {
    return {
      success: true,
      orderId: record.id != null ? (record.id as string | number) : undefined
    }
  }

  return { success: true }
}

function unwrapIsaList<T>(payload: unknown): T[] {
  const unwrapped = unwrapIsaMiniappPayload<unknown>(payload)
  if (Array.isArray(unwrapped)) {
    return unwrapped as T[]
  }
  if (!unwrapped || typeof unwrapped !== 'object') {
    return []
  }
  const record = unwrapped as Record<string, unknown>
  for (const key of ['data', 'list', 'records', 'rows']) {
    const value = record[key]
    if (Array.isArray(value)) {
      return value as T[]
    }
  }
  return []
}

const schoolBusApi = {
  latestSection: {
    url: `${BUS_COMMON_BASE}/getLatestSection`,
    name: '最新学期',
    get: async function (this: { url: string }, params: SchoolBusSectionQuery) {
      const response = await busRequest<SchoolBusApiObjectPayload<SchoolBusSection>>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: params
      })
      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: null as SchoolBusSection | null
        }
      }
      return {
        code: 0,
        message: 'ok',
        data: unwrapIsaMiniappPayload<SchoolBusSection>(response.data)
      }
    }
  },

  latestLineList: {
    url: `${BUS_COMMON_BASE}/getLatestLineList`,
    name: '线路列表',
    get: async function (this: { url: string }, params: SchoolBusLineListQuery) {
      const response = await busRequest<SchoolBusApiListPayload<SchoolBusLineRaw>>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: params
      })
      if (response.code !== 0) {
        return { code: response.code, message: response.message, data: [] as SchoolBusLineRaw[] }
      }
      return {
        code: 0,
        message: 'ok',
        data: unwrapIsaList<SchoolBusLineRaw>(response.data)
      }
    }
  },

  schoolId: {
    url: `${BUS_COMMON_BASE}/getSchoolId4wechat`,
    name: '校区 ID',
    get: async function (this: { url: string }, params: { externId: string }) {
      const response = await busRequest<
        SchoolBusApiObjectPayload<string | number | Array<string | number>>
      >({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: params
      })
      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: null as string | number | null
        }
      }
      const raw = unwrapIsaMiniappPayload<string | number | Array<string | number>>(response.data)
      if (Array.isArray(raw)) {
        return { code: 0, message: 'ok', data: raw[0] ?? null }
      }
      return { code: 0, message: 'ok', data: raw }
    }
  },

  studentOrderList: {
    url: `${BUS_ORDER_BASE}/getOrderList4wechat`,
    name: '学生订单列表',
    get: async function (this: { url: string }, params: SchoolBusOrderListQuery) {
      const response = await busRequest<SchoolBusApiListPayload<SchoolBusOrderDetail>>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: params
      })
      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: [] as SchoolBusOrderDetail[]
        }
      }
      return {
        code: 0,
        message: 'ok',
        data: unwrapIsaList<SchoolBusOrderDetail>(response.data)
      }
    }
  },

  orderDetail: {
    url: `${BUS_ORDER_BASE}/getOrder4wechat`,
    name: '订单详情',
    get: async function (this: { url: string }, orderId: string | number) {
      const response = await busRequest<SchoolBusApiObjectPayload<SchoolBusOrderDetail>>({
        url: `${this.url}/${orderId}`,
        method: 'GET',
        platform: 'new'
      })
      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: null as SchoolBusOrderDetail | null
        }
      }
      return {
        code: 0,
        message: 'ok',
        data: unwrapIsaMiniappPayload<SchoolBusOrderDetail>(response.data)
      }
    }
  },

  editOrder: {
    url: `${BUS_ORDER_BASE}/edit4wechat`,
    name: '编辑订单',
    post: async function (this: { url: string }, payload: SchoolBusOrderEditPayload) {
      const response = await busRequest<SchoolBusEditOrderRawResult>({
        url: this.url,
        method: 'POST',
        platform: 'new',
        data: payload
      })
      if (response.code !== 0) {
        return { code: response.code, message: response.message, data: null as boolean | null }
      }
      const body = response.data
      const success =
        body === true ||
        (typeof body === 'object' &&
          body !== null &&
          ((body as { success?: boolean }).success === true ||
            (body as { data?: unknown }).data != null)) ||
        body != null
      return {
        code: 0,
        message: 'ok',
        data: Boolean(success)
      }
    }
  },

  studentOrderLineList: {
    url: `${BUS_ORDER_BASE}/getStudentOrderLineList`,
    name: '学生已购线路',
    get: async function (this: { url: string }, params: SchoolBusOrderLineQuery) {
      const response = await busRequest<SchoolBusApiListPayload<SchoolBusOrderLineIdItem>>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: params
      })
      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: [] as SchoolBusOrderLineIdItem[]
        }
      }
      return {
        code: 0,
        message: 'ok',
        data: unwrapIsaList<SchoolBusOrderLineIdItem>(response.data)
      }
    }
  },

  studentOrderExist: {
    url: `${BUS_ORDER_BASE}/getStudentOrderExist`,
    name: '订单是否存在',
    get: async function (this: { url: string }, params: SchoolBusOrderExistQuery) {
      const response = await busRequest<SchoolBusApiObjectPayload<boolean | number | string>>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: params
      })
      if (response.code !== 0) {
        return { code: response.code, message: response.message, data: false }
      }
      const raw = unwrapIsaMiniappPayload<boolean | number | string>(response.data)
      return {
        code: 0,
        message: 'ok',
        data: Boolean(raw)
      }
    }
  },

  studentInfo: {
    url: `${BUS_ORDER_BASE}/getStudentInfo`,
    name: '学生信息',
    get: async function (this: { url: string }, params: SchoolBusStudentInfoQuery) {
      const response = await busRequest<SchoolBusApiObjectPayload<SchoolBusStudentInfo>>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: params
      })
      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: null as SchoolBusStudentInfo | null
        }
      }
      return {
        code: 0,
        message: 'ok',
        data: unwrapIsaMiniappPayload<SchoolBusStudentInfo>(response.data)
      }
    }
  },

  pickupMethodList: {
    url: `${BUS_COMMON_BASE}/getPickupMethodList`,
    name: '接送方式字典',
    get: async function (this: { url: string }) {
      const response = await busRequest<SchoolBusApiListPayload<SchoolBusPickupMethod>>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        skipAuthRedirect: true
      })
      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: [] as SchoolBusPickupMethod[]
        }
      }
      return {
        code: 0,
        message: 'ok',
        data: unwrapIsaList<SchoolBusPickupMethod>(response.data)
      }
    }
  },

  orderStationList: {
    url: `${BUS_COMMON_BASE}/getOrderStationList4wechat`,
    name: '站点时刻表',
    get: async function (this: { url: string }, params: SchoolBusOrderStationQuery) {
      const response = await busRequest<SchoolBusApiListPayload<SchoolBusOrderWeekSchedule>>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: params
      })
      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: [] as SchoolBusOrderWeekSchedule[]
        }
      }
      return {
        code: 0,
        message: 'ok',
        data: unwrapIsaList<SchoolBusOrderWeekSchedule>(response.data)
      }
    }
  },

  lineStationPrice: {
    url: `${BUS_ORDER_BASE}/getLineStationPrice4wechat`,
    name: '线路站点价格',
    post: async function (this: { url: string }, items: SchoolBusLineStationPriceItem[]) {
      const response = await busRequest<SchoolBusApiObjectPayload<number | string>>({
        url: this.url,
        method: 'POST',
        platform: 'new',
        data: items
      })
      if (response.code !== 0) {
        return { code: response.code, message: response.message, data: null as number | null }
      }
      const raw = unwrapIsaMiniappPayload<number | string>(response.data)
      const price = raw != null && raw !== '' ? Number(raw) : null
      return {
        code: 0,
        message: 'ok',
        data: price != null && !Number.isNaN(price) ? price : null
      }
    }
  },

  protocolList: {
    url: `${BUS_COMMON_BASE}/getProtocolList`,
    name: '协议列表',
    get: async function (this: { url: string }, params: SchoolBusProtocolQuery) {
      const response = await busRequest<
        SchoolBusApiObjectPayload<SchoolBusProtocolInfo[] | SchoolBusProtocolInfo>
      >({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: params,
        skipAuthRedirect: true
      })
      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: null as SchoolBusProtocolInfo | null
        }
      }
      const list = unwrapIsaMiniappPayload<SchoolBusProtocolInfo[] | SchoolBusProtocolInfo>(
        response.data
      )
      if (Array.isArray(list)) {
        return { code: 0, message: 'ok', data: list[0] ?? null }
      }
      return { code: 0, message: 'ok', data: list }
    }
  },

  submitApply: {
    url: `${BUS_ORDER_BASE}/add4wechat`,
    name: '提交校车申请',
    post: async function (this: { url: string }, payload: SchoolBusApplySubmitPayload) {
      const response = await busRequest<SchoolBusApplySubmitRawResult>({
        url: this.url,
        method: 'POST',
        platform: 'new',
        data: payload
      })
      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: null as SchoolBusApplySubmitResult | null
        }
      }
      return {
        code: 0,
        message: 'ok',
        data: parseApplySubmitResult(response.data)
      }
    }
  },

  uploadFile: {
    name: '上传校车附件',
    post: (filePath: string, prefix = 'school_bus_upload') => uploadFileWithPrefix(filePath, prefix)
  }
}

export default schoolBusApi
