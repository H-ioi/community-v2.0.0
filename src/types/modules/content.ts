/** legacy `/content/api/v1/frontend/*` 常见网关包体 */
export type ContentGatewayPayload<T> = T | { success?: boolean; data?: T }

/** legacy 列表：data 可能再嵌套一层 data */
export type ContentGatewayListPayload<T> = T[] | { success?: boolean; data?: T[] | { data?: T[] } }

/** 首页投票话题与选项（对齐旧 content voting topic API） */
export interface VoteOption {
  id: string
  cn_title: string
  en_title: string
  total_vote_count: number
}

export interface VoteTopic {
  id: string
  cn_title: string
  en_title: string
  visible: boolean
  closed_at: string
  is_two_options: boolean
  multi_vote?: boolean
  topic_total_vote_count: number
  options: VoteOption[]
}

export interface CanVoteResult {
  result: boolean
  reason?: number
}

export interface VoteRecordResult {
  voted_count_today: number
  topic_option: {
    topic: {
      multi_vote: boolean
      vote_times_per_date: number
    }
  }
}

export interface VoteClickPayload {
  topicid: string
  optionid: string
}

export interface ArticleDetail {
  id?: string | number
  cnTitle?: string
  enTitle?: string
  cn_title?: string
  en_title?: string
  content?: string
  cnContent?: string
  enContent?: string
  cn_content?: string
  en_content?: string
  mainImage?: string
  main_image?: string
  wechatUrl?: string
  wechat_url?: string
}

export interface DiscussionComment {
  content: string
  phone_number?: string
  phoneNumber?: string
}

export interface DiscussionPdfFile {
  pdf?: string
  url?: string
}

export interface DiscussionDetailDisplay {
  id: string | number
  cnSchool: string
  enSchool: string
  cnContent: string
  enContent: string
  images: string[]
  tags: Array<{ cnName: string; enName: string }>
  comments: DiscussionComment[]
  favorCount: number
  commentCount: number
  date: string
  fileList: DiscussionPdfFile[]
}

export type MyMessageBoardType = 'favored' | 'comment' | 'liked'

export interface MyMessageBoardListParams {
  parentId: string | number
  current?: number
  size?: number
}
