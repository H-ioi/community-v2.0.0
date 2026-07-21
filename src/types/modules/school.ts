export interface SchoolMomentImage {
  url: string
}

export interface SchoolMomentItem {
  id: string | number
  /** 动态类型，与列表筛选 type 参数对应 */
  type: number
  content: string
  createdAt: string
  images: SchoolMomentImage[]
}

export interface SchoolMomentListParams {
  admissionNo?: string
  externId?: string
  current?: number
  size?: number
  type?: string | number
  push?: number
}
