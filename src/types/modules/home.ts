export interface HomeAnnouncement {
  cnContent?: string
  enContent?: string
}

export interface HomeBannerSlide {
  type: 'activities' | 'articles'
  id: string | number
  image: string
  schoolId?: string
  articleData?: Record<string, unknown>
}

export interface HomeMiniProgramItem {
  id: 'isaAcademy' | 'isaIc' | 'isaStore' | 'isaCharityFund'
  icon: string
  labelKey: string
}

export interface HomeSubsystemItem {
  id: string
  nameKey: string
  textKey?: string
  icon: string
  page?: string
  show: boolean
}

export interface HomeRecommendActivity {
  id: string | number
  image: string
}

export interface HomeAggregateParams {
  externId?: string
  admissionNo?: string
  parentId?: string | number
  recommended?: boolean
  /** 0=非在校，1=在校生；传给 content 聚合接口 */
  studentStatus?: number
  tagIds?: string | number
  keyword?: string
}

export interface HomeDiscussionTag {
  id: string | number
  cnName: string
  enName: string
}

export interface HomeDiscussionDisplay {
  id: string | number
  cnSchool: string
  enSchool: string
  cnContent: string
  enContent: string
  images: string[]
  favored: boolean
  liked: boolean
  favorCount: number
  likeCount: number
  commentCount: number
  date: string
  tags: Array<{ cnName: string; enName: string }>
  top?: boolean
  school?: unknown
}

export interface HomeArticleDisplay {
  id: string | number
  cnTitle: string
  enTitle: string
  mainImage: string
  createdAt: string
  schoolNames: string
  schoolEnNames: string
  wechatUrl: string
  categoryId: string | number
}

export interface HomeNewsSchoolStat {
  schoolId: string
  cnName: string
  enName: string
  count: number
}

export interface HomeRecommendedAggregate {
  activities?: unknown[]
  activity?: unknown[]
  discussions?: unknown[]
  discussion?: unknown[]
  recommendDiscussions?: unknown[]
  articles?: unknown[]
  article?: unknown[]
  recommendArticles?: unknown[]
}

export interface HomeArticlePageResult {
  list: HomeArticleDisplay[]
  total: number
  current: number
  size: number
}

/** 0=推荐 1=留言板 2=资讯 3=活动 4=家长课程 */
export type HomeFeedTabIndex = 0 | 1 | 2 | 3 | 4
