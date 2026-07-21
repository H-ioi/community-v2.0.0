/**
 * Taidii 缴费单详情（公众号发票支付入口）。
 * 走 Taidii 独立域名，raw 鉴权且不触发全局 401 跳转。
 */
import type { TaidiiPaymentDetail, TaidiiPaymentRequest } from '@/types/modules/payment'
import { TAIDII_ORDER_BASE_URL } from '@/utils/api-endpoints'
import { request } from '@/utils/request'

function taidiiPaymentRequestOptions() {
  return {
    platform: 'legacy' as const,
    noEncrypt: true,
    authMode: 'raw' as const,
    skipAuthRedirect: true
  }
}

function cleanQuery(query: TaidiiPaymentRequest) {
  const next: Record<string, string> = {}
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      next[key] = String(value)
    }
  })
  return next
}

const paymentApi = {
  invoicePaymentDetail: {
    url: `${TAIDII_ORDER_BASE_URL}/api/admission/wx/official_account/invoices/detail/`,
    name: '发票支付详情',
    get: async function (this: { url: string }, query: TaidiiPaymentRequest) {
      return request<TaidiiPaymentDetail>({
        url: this.url,
        method: 'GET',
        data: cleanQuery(query),
        ...taidiiPaymentRequestOptions()
      })
    }
  }
}

export default paymentApi
