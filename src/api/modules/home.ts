/**
 * 首页内容聚合：公告、Banner、推荐 Feed、讨论、分类文章。
 * 新 content 接口失败或空列表时回退 legacy `/content/api/v1/frontend/*`。
 */
import type { ContentGatewayListPayload, ContentGatewayPayload } from '@/types/modules/content'
import type {
  HomeAggregateParams,
  HomeAnnouncement,
  HomeArticlePageResult,
  HomeBannerSlide,
  HomeDiscussionTag,
  HomeNewsSchoolStat,
  HomeRecommendActivity,
  HomeRecommendedAggregate
} from '@/types/modules/home'
import { CONTENT_BASE, LEGACY_CONTENT_BASE, MINIAPP_BASE } from '@/utils/api-endpoints'
import { unwrapGatewayData, unwrapGatewayList } from '@/utils/modules/api-payload'
import {
  mapDiscussionForInformationItem,
  mapDiscussionTags
} from '@/utils/modules/content-feed-normalize'
import {
  mapArticleForReminderItem,
  mapArticlePage,
  mapBannerAggregate,
  mapNewsSchoolStats,
  pickRecommendActivityCover,
  pickCampusIdForFilter
} from '@/utils/modules/home-miniapp-normalize'
import { request } from '@/utils/request'

function buildAggregateQuery(params: HomeAggregateParams = {}) {
  const query: Record<string, string | number | boolean> = {
    recommended: params.recommended ?? true
  }
  if (params.externId) {
    query.externId = params.externId
  }
  if (params.admissionNo) {
    query.admissionNo = params.admissionNo
  }
  if (params.parentId != null && params.parentId !== '') {
    const parentId = Number(params.parentId)
    query.parentId = Number.isFinite(parentId) ? parentId : params.parentId
  }
  if (params.studentStatus != null) {
    query.studentStatus = params.studentStatus
  }
  if (params.tagIds != null && params.tagIds !== '') {
    query.tagIds = params.tagIds
  }
  if (params.keyword) {
    query.keyword = params.keyword
  }
  return query
}

interface AggregatePayload {
  activities?: unknown[]
  activity?: unknown[]
  article?: unknown[]
  articles?: unknown[]
  discussions?: unknown[]
  discussion?: unknown[]
  recommendDiscussions?: unknown[]
  recommendArticles?: unknown[]
}

function hasAggregateListKeys(payload: AggregatePayload | null): boolean {
  if (!payload) {
    return false
  }
  return (
    Array.isArray(payload.activities) ||
    Array.isArray(payload.activity) ||
    Array.isArray(payload.article) ||
    Array.isArray(payload.articles) ||
    Array.isArray(payload.discussions) ||
    Array.isArray(payload.discussion) ||
    Array.isArray(payload.recommendDiscussions) ||
    Array.isArray(payload.recommendArticles)
  )
}

/** 剥开网关多层 data 包裹，落到含列表字段的一层 */
function peelRecommendedAggregateData(payload: unknown): AggregatePayload | null {
  let current = payload
  for (let index = 0; index < 5; index += 1) {
    if (!current || typeof current !== 'object' || Array.isArray(current)) {
      return null
    }
    const record = current as AggregatePayload & { data?: unknown }
    if (hasAggregateListKeys(record)) {
      return record
    }
    const inner = record.data
    if (inner != null && typeof inner === 'object' && !Array.isArray(inner)) {
      current = inner
      continue
    }
    break
  }
  return typeof current === 'object' && !Array.isArray(current)
    ? (current as AggregatePayload)
    : null
}

const homeApi = {
  announcementList: {
    url: `${CONTENT_BASE}/announcement/list`,
    name: '公告列表',
    get: async function (this: { url: string }, params: { admissionNo?: string } = {}) {
      const response = await request<HomeAnnouncement[]>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: params
      })
      if (response.code !== 0) {
        return response
      }
      return {
        ...response,
        data: unwrapGatewayList<HomeAnnouncement>(response.data)
      }
    }
  },

  recommendBanner: {
    url: `${MINIAPP_BASE}/banners/aggregate`,
    name: 'Banner 聚合',
    get: async function (this: { url: string }, params: HomeAggregateParams = {}) {
      const response = await request<HomeBannerSlide[]>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: buildAggregateQuery(params)
      })
      if (response.code !== 0) {
        return response
      }
      return {
        ...response,
        data: mapBannerAggregate(response.data)
      }
    }
  },

  recommendedAggregatePayload: {
    url: `${MINIAPP_BASE}/recommended/aggregate`,
    name: '推荐聚合原始包体',
    get: async function (this: { url: string }, params: HomeAggregateParams = {}) {
      const response = await request<HomeRecommendedAggregate | null>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: buildAggregateQuery(params)
      })
      if (response.code !== 0) {
        return response
      }
      return {
        ...response,
        data: peelRecommendedAggregateData(response.data)
      }
    }
  },

  recommendedAggregate: {
    name: '推荐活动封面列表',
    get: async function (params: HomeAggregateParams = {}) {
      const response = await homeApi.recommendedAggregatePayload.get(params)
      if (response.code !== 0) {
        return response
      }
      const aggregate = response.data
      const activityList = aggregate?.activities || aggregate?.activity || []
      const recommendActivities = activityList
        .map((item) => {
          const record = item as Record<string, unknown>
          const image = pickRecommendActivityCover(record)
          if (!image) {
            return null
          }
          return {
            id: String(record.id ?? ''),
            image,
            schoolId: pickCampusIdForFilter(record)
          } as HomeRecommendActivity & { schoolId?: string }
        })
        .filter((item): item is HomeRecommendActivity & { schoolId?: string } => item !== null)
      return {
        ...response,
        data: recommendActivities
      }
    }
  },

  discussionTagList: {
    url: `${CONTENT_BASE}/discussion-tag/list`,
    name: '讨论标签列表',
    get: async function (this: { url: string }) {
      const response = await request<HomeDiscussionTag[]>({
        url: this.url,
        method: 'GET',
        platform: 'new'
      })
      if (response.code === 0 && mapDiscussionTags(response.data).length > 0) {
        return { ...response, data: mapDiscussionTags(response.data) }
      }
      const legacy = await request<ContentGatewayListPayload<Record<string, unknown>>>({
        url: `${LEGACY_CONTENT_BASE}/discussion/tag/`,
        method: 'GET',
        platform: 'new'
      })
      if (legacy.code !== 0) {
        return response.code === 0 ? { ...response, data: [] } : response
      }
      return { ...legacy, data: mapDiscussionTags(legacy.data) }
    }
  },

  discussionList: {
    url: `${CONTENT_BASE}/discussion/list`,
    name: '讨论列表',
    get: async function (
      this: { url: string },
      params: HomeAggregateParams & { offset?: number; limit?: number } = {}
    ) {
      const query: Record<string, string | number | boolean> = {
        studentStatus: params.studentStatus ?? 0,
        recommended: params.recommended ?? false
      }
      if (params.parentId != null && params.parentId !== '') {
        query.parentId = params.parentId
      }
      if (params.externId) {
        query.externId = params.externId
      }
      if (params.admissionNo) {
        query.admissionNo = params.admissionNo
      }
      if (params.tagIds != null && params.tagIds !== '') {
        query.tagIds = params.tagIds
      }
      const response = await request<Record<string, unknown>[]>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: query
      })
      if (response.code === 0) {
        const list = unwrapGatewayList<Record<string, unknown>>(response.data)
        if (list.length > 0 || params.offset) {
          return { ...response, data: list.map((row) => mapDiscussionForInformationItem(row)) }
        }
      }
      const legacy = await request<ContentGatewayListPayload<Record<string, unknown>>>({
        url: `${LEGACY_CONTENT_BASE}/discussion/`,
        method: 'GET',
        platform: 'new',
        data: {
          ...query,
          offset: params.offset ?? 0,
          limit: params.limit ?? 10
        }
      })
      if (legacy.code !== 0) {
        return response.code === 0 ? { ...response, data: [] } : response
      }
      const legacyList = unwrapGatewayList<Record<string, unknown>>(legacy.data)
      return {
        ...legacy,
        data: legacyList.map((row) => mapDiscussionForInformationItem(row))
      }
    }
  },

  articleCategoryStats: {
    url: `${CONTENT_BASE}/article/category/stats`,
    name: '文章分类统计',
    get: async function (
      this: { url: string },
      params: { categoryId: number; externId?: string | null } = { categoryId: 1 }
    ) {
      const query: Record<string, string | number> = { categoryId: params.categoryId }
      if (params.externId) {
        query.externId = params.externId
      }
      const response = await request<HomeNewsSchoolStat[]>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: query
      })
      if (response.code === 0) {
        const mapped = mapNewsSchoolStats(unwrapGatewayData(response.data))
        if (mapped.length > 0) {
          return { ...response, data: mapped }
        }
      }
      const legacy = await request<ContentGatewayPayload<unknown>>({
        url: `${LEGACY_CONTENT_BASE}/category/`,
        method: 'GET',
        platform: 'new',
        data: query
      })
      if (legacy.code !== 0) {
        return response.code === 0 ? { ...response, data: [] } : response
      }
      return { ...legacy, data: mapNewsSchoolStats(unwrapGatewayData(legacy.data)) }
    }
  },

  categoryArticleList: {
    url: `${CONTENT_BASE}/article/category/minipage`,
    name: '分类文章分页',
    post: async function (
      this: { url: string },
      params: {
        categoryId: number
        current?: number
        size?: number
        externId?: string
        admissionNo?: string
      }
    ) {
      const current = params.current ?? 1
      const size = params.size ?? 10
      const response = await request<HomeArticlePageResult>({
        url: this.url,
        method: 'POST',
        platform: 'new',
        data: {
          current,
          size,
          categoryId: params.categoryId,
          externId: params.externId || '',
          admissionNo: params.admissionNo || ''
        }
      })
      if (response.code === 0) {
        return { ...response, data: mapArticlePage(response.data) }
      }
      const legacy = await request<ContentGatewayListPayload<Record<string, unknown>>>({
        url: `${LEGACY_CONTENT_BASE}/article/`,
        method: 'GET',
        platform: 'new',
        data: {
          offset: (current - 1) * size,
          limit: size,
          categoryId: params.categoryId,
          externId: params.externId,
          admissionNo: params.admissionNo
        }
      })
      if (legacy.code !== 0) {
        return response.code === 0
          ? { ...response, data: { list: [], total: 0, current, size } }
          : response
      }
      const legacyRows = unwrapGatewayList<Record<string, unknown>>(legacy.data)
      return {
        ...legacy,
        data: {
          list: legacyRows.map((row) => mapArticleForReminderItem(row)),
          total: legacyRows.length,
          current,
          size
        }
      }
    }
  }
}

export default homeApi
