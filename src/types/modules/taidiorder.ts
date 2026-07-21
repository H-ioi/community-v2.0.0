/** 缴费单 vs 退款单详情 */
export type TaidiOrderRecordType = 'payment' | 'refund'

export interface TaidiOrderFeeName {
  fee_type_cn?: string
  fee_type?: string
}

export interface TaidiOrderListItem {
  fee_names?: TaidiOrderFeeName[]
  total_amount?: string | number
  balance?: string | number
  payment_dates?: string | string[]
  refund_dates?: string | string[]
  center_name?: string
  center_name_en?: string
  invoice_no?: string
  credit_no?: string
  invoice_id?: string | number
  credit_id?: string | number
}

export interface TaidiOrderListQuery {
  registration_no: string
  month?: string
  fee_type?: string
  payment_status?: string
  refund_status?: string
}

export interface TaidiOrderPaymentDetailQuery {
  registration_no: string
  invoice_id: string | number
}

export interface TaidiOrderRefundDetailQuery {
  registration_no: string
  credit_id: string | number
}

export interface TaidiOrderDetailItem {
  fee_name?: string
  amount?: string | number
}

export interface TaidiOrderPaymentInfo {
  payment_date?: string
  payment_method?: Array<{ cn?: string; en?: string }>
  offset_amount?: string | number
  paid_amount?: string | number
}

export interface TaidiOrderRefundInfo {
  refund_date?: string
  refund_amount?: string | number
  refund_type?: string
}

export interface TaidiOrderDetail {
  student_name?: string
  center_name?: string
  center_name_en?: string
  invoice_no?: string
  credit_no?: string
  items?: TaidiOrderDetailItem[]
  total_amount?: string | number
  payment_info?: TaidiOrderPaymentInfo[]
  refund_info?: TaidiOrderRefundInfo[]
}

export interface TaidiOrderApiPayload<T> {
  result?: T
}

export interface TaidiOrderFilterOption {
  id: string
  cnName: string
  enName: string
}
