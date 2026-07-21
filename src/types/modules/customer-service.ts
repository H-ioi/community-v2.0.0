export type CustomerMessageType = 'text' | 'img' | 'imgUrl'

export interface CustomerMessageContent {
  nickname: string
  avatarUrl: string
  type: CustomerMessageType
  message: string
  flag: boolean
}

export interface CustomerChatMessage {
  type?: 'toast'
  content: CustomerMessageContent | string
  from?: string
  to?: string
  code?: number
  createdAt?: string
  errMsg?: string
  tempId?: string
}

export interface CustomerServiceWaiter {
  waiter_id: number
  waiter_name: string
  online: boolean
}

export interface CustomerOfflineMessage {
  content: {
    content: string
    csname: string
    type: CustomerMessageType
  }
  sent_at: string
  from_uid: string
}

export interface WxUserProfile {
  nickName: string
  avatarUrl: string
}
