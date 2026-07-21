/** Taidii 公众号发票支付 DTO */
export interface TaidiiPaymentRequest {
  payment_link_id: string
  student_id?: string
  is_encrypted?: string
  wechat_open_id: string
  split_amount?: string
}

export interface TaidiiWxMiniPayRequest {
  timeStamp?: string
  nonceStr?: string
  package?: string
  signType?: string
  paySign?: string
}

export interface TaidiiPaymentDetail {
  wechat_mini_pay_request?: TaidiiWxMiniPayRequest
}

export interface TaidiiPaymentRouteQuery {
  paymentLinkId?: string
  studentId?: string
  isEncrypted?: string
  splitAmount?: string
}
