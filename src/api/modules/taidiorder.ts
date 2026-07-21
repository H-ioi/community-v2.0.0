/**
 * 泰迪订单（钉钉缴费）：列表、详情、支付/退款信息。
 * 基址 `VITE_API_TAIDII_ORDER_BASE_URL`，响应可能再包一层 `data`。
 */
import type {
  TaidiOrderApiPayload,
  TaidiOrderDetail,
  TaidiOrderListItem,
  TaidiOrderListQuery,
  TaidiOrderPaymentDetailQuery,
  TaidiOrderRefundDetailQuery
} from '@/types/modules/taidiorder'
import type { ApiResponse } from '@/types/modules/http'
import { TAIDII_ORDER_PREFIX } from '@/utils/api-endpoints'
import { request } from '@/utils/request'

function taidiOrderRequestOptions() {
  return {
    platform: 'legacy' as const,
    noEncrypt: true,
    authMode: 'raw' as const
  }
}

function cleanQuery(
  query: TaidiOrderListQuery | TaidiOrderPaymentDetailQuery | TaidiOrderRefundDetailQuery
) {
  const next: Record<string, string | number> = {}
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      next[key] = value
    }
  })
  return next
}

function unwrapResult<T>(
  response: ApiResponse<TaidiOrderApiPayload<T> | T>
): ApiResponse<T | null> {
  if (response.code !== 0) {
    return { ...response, data: null }
  }
  const payload = response.data
  if (payload && typeof payload === 'object' && 'result' in payload) {
    return { ...response, data: (payload as TaidiOrderApiPayload<T>).result ?? null }
  }
  return { ...response, data: (payload as T) ?? null }
}

const taidiorderApi = {
  paymentRecords: {
    url: `${TAIDII_ORDER_PREFIX}/refund-records/invoice_list/`,
    name: '缴费记录列表',
    get: async function (this: { url: string }, query: TaidiOrderListQuery) {
      const response = await request<TaidiOrderApiPayload<TaidiOrderListItem[]>>({
        url: this.url,
        method: 'GET',
        data: cleanQuery(query),
        ...taidiOrderRequestOptions()
      })
      return unwrapResult(response)
    }
  },

  paymentRecordsDetail: {
    url: `${TAIDII_ORDER_PREFIX}/refund-records/invoice_detail/`,
    name: '缴费记录详情',
    get: async function (this: { url: string }, query: TaidiOrderPaymentDetailQuery) {
      const response = await request<TaidiOrderApiPayload<TaidiOrderDetail>>({
        url: this.url,
        method: 'GET',
        data: cleanQuery(query),
        ...taidiOrderRequestOptions()
      })
      return unwrapResult(response)
    }
  },

  refundRecords: {
    url: `${TAIDII_ORDER_PREFIX}/refund-records/`,
    name: '退款记录列表',
    get: async function (
      this: { url: string },
      query: Pick<TaidiOrderListQuery, 'registration_no'> & Partial<TaidiOrderListQuery>
    ) {
      const response = await request<TaidiOrderApiPayload<TaidiOrderListItem[]>>({
        url: this.url,
        method: 'GET',
        data: cleanQuery(query),
        ...taidiOrderRequestOptions()
      })
      return unwrapResult(response)
    }
  },

  refundRecordsDetail: {
    url: `${TAIDII_ORDER_PREFIX}/refund-records/detail/`,
    name: '退款记录详情',
    get: async function (this: { url: string }, query: TaidiOrderRefundDetailQuery) {
      const response = await request<TaidiOrderApiPayload<TaidiOrderDetail>>({
        url: this.url,
        method: 'GET',
        data: cleanQuery(query),
        ...taidiOrderRequestOptions()
      })
      return unwrapResult(response)
    }
  }
}

export default taidiorderApi
