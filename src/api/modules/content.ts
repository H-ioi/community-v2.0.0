/**
 * 内容域接口：投票 + 文章详情 + 讨论详情。
 */
import type {
  ArticleDetail,
  CanVoteResult,
  ContentGatewayListPayload,
  ContentGatewayPayload,
  DiscussionDetailDisplay,
  MyMessageBoardListParams,
  MyMessageBoardType,
  VoteRecordResult,
  VoteTopic
} from '@/types/modules/content'
import type { HomeDiscussionDisplay } from '@/types/modules/home'
import type { SchoolMomentItem, SchoolMomentListParams } from '@/types/modules/school'
import { CONTENT_BASE, LEGACY_CONTENT_BASE, LEGACY_VOTING_BASE } from '@/utils/api-endpoints'
import { unwrapGatewayData, unwrapGatewayList } from '@/utils/modules/api-payload'
import {
  mapArticleDetailFromRaw,
  mapDiscussionDetailFromRaw,
  mapDiscussionForInformationItem
} from '@/utils/modules/content-feed-normalize'
import { request } from '@/utils/request'

function unwrapMomentRows(payload: unknown): Record<string, unknown>[] {
  const top = unwrapGatewayData<unknown>(payload)
  if (Array.isArray(top)) {
    return top as Record<string, unknown>[]
  }
  if (top && typeof top === 'object') {
    const nested = (top as { data?: unknown }).data
    if (Array.isArray(nested)) {
      return nested as Record<string, unknown>[]
    }
    if (nested && typeof nested === 'object') {
      const inner = (nested as { data?: unknown }).data
      if (Array.isArray(inner)) {
        return inner as Record<string, unknown>[]
      }
    }
  }
  return []
}

function mapMomentItem(raw: Record<string, unknown>): SchoolMomentItem {
  const images = Array.isArray(raw.images)
    ? raw.images
        .map((image) => {
          if (typeof image === 'string') {
            return { url: image }
          }
          const record = image as Record<string, unknown>
          const url = String(record.url || '')
          return url ? { url } : null
        })
        .filter((image): image is { url: string } => image !== null)
    : []
  return {
    id: raw.id as string | number,
    type: Number(raw.type ?? 0),
    content: String(raw.content ?? raw.cnContent ?? raw.cn_content ?? ''),
    createdAt: String(raw.createdAt ?? raw.created_at ?? ''),
    images
  }
}

const contentApi = {
  votes: {
    url: `${LEGACY_VOTING_BASE}/topic/`,
    name: '投票主题列表',
    get: async function (this: { url: string }) {
      return request<VoteTopic[]>({
        url: this.url,
        method: 'GET',
        data: {
          with_options: 1,
          with_counts: 1
        },
        platform: 'new'
      })
    }
  },

  canVote: {
    url: `${LEGACY_VOTING_BASE}/record/can/`,
    name: '是否可投票',
    get: async function (this: { url: string }, topicId: string, parentId: string | number) {
      return request<CanVoteResult>({
        url: this.url,
        method: 'GET',
        data: {
          topic_id: topicId,
          parent_id: parentId
        },
        platform: 'new'
      })
    }
  },

  vote: {
    url: `${LEGACY_VOTING_BASE}/record/`,
    name: '提交投票',
    post: async function (this: { url: string }, optionId: string, parentId: string | number) {
      return request<VoteRecordResult>({
        url: this.url,
        method: 'POST',
        data: {
          option_id: optionId,
          parent_id: parentId
        },
        platform: 'new'
      })
    }
  },

  articleById: {
    url: CONTENT_BASE,
    name: '文章详情',
    get: async function (this: { url: string }, id: string | number) {
      const response = await request<ArticleDetail>({
        url: `${this.url}/article/${id}`,
        method: 'GET',
        platform: 'new'
      })
      const raw = unwrapGatewayData<Record<string, unknown>>(response.data)
      if (response.code === 0 && raw) {
        return { ...response, data: mapArticleDetailFromRaw(raw) }
      }
      const legacy = await request<ContentGatewayPayload<Record<string, unknown>>>({
        url: `${LEGACY_CONTENT_BASE}/article/${id}/`,
        method: 'GET',
        platform: 'new'
      })
      if (legacy.code !== 0) {
        return response
      }
      const legacyRaw = unwrapGatewayData<Record<string, unknown>>(legacy.data)
      if (!legacyRaw) {
        return { ...legacy, data: null }
      }
      return { ...legacy, data: mapArticleDetailFromRaw(legacyRaw) }
    }
  },

  discussionById: {
    url: CONTENT_BASE,
    name: '讨论详情',
    get: async function (
      this: { url: string },
      id: string | number,
      parentId?: string | number | null
    ) {
      const response = await request<DiscussionDetailDisplay>({
        url: `${this.url}/discussion/${id}`,
        method: 'GET',
        platform: 'new'
      })
      const raw = unwrapGatewayData<Record<string, unknown>>(response.data)
      if (response.code === 0 && raw) {
        return { ...response, data: mapDiscussionDetailFromRaw(raw, parentId) }
      }
      const legacy = await request<ContentGatewayPayload<Record<string, unknown>>>({
        url: `${LEGACY_CONTENT_BASE}/discussion/${id}/`,
        method: 'GET',
        platform: 'new'
      })
      if (legacy.code !== 0) {
        return response
      }
      const legacyRaw = unwrapGatewayData<Record<string, unknown>>(legacy.data)
      if (!legacyRaw) {
        return { ...legacy, data: null }
      }
      return { ...legacy, data: mapDiscussionDetailFromRaw(legacyRaw, parentId) }
    }
  },

  commentPermission: {
    url: `${CONTENT_BASE}/discussion/can-comment`,
    name: '讨论评论权限',
    get: async function (
      this: { url: string },
      discussionId: string | number,
      parentId: string | number
    ) {
      const query = `discussionId=${encodeURIComponent(String(discussionId))}&parentId=${encodeURIComponent(String(parentId))}`
      const response = await request<{ canComment?: boolean } | boolean>({
        url: `${this.url}?${query}`,
        method: 'GET',
        platform: 'new'
      })
      if (response.code === 0) {
        const payload = unwrapGatewayData<{ canComment?: boolean }>(response.data)
        const canComment = typeof payload === 'boolean' ? payload : Boolean(payload?.canComment)
        return { ...response, data: canComment }
      }
      const legacy = await request<ContentGatewayPayload<{ canComment?: boolean }>>({
        url: `${LEGACY_CONTENT_BASE}/discussion/can-comment?${query}`,
        method: 'GET',
        platform: 'new'
      })
      if (legacy.code !== 0) {
        return { code: 0, data: false, message: legacy.message }
      }
      const legacyPayload = unwrapGatewayData<{ canComment?: boolean }>(legacy.data)
      return {
        ...legacy,
        data: Boolean(legacyPayload?.canComment)
      }
    }
  },

  sendComment: {
    url: `${CONTENT_BASE}/discussion/add-comment`,
    name: '发送讨论评论',
    post: async function (
      this: { url: string },
      payload: {
        content: string
        discussionId: string | number
        parentId: string | number
      }
    ) {
      const query = [
        `content=${encodeURIComponent(payload.content)}`,
        `discussionId=${encodeURIComponent(String(payload.discussionId))}`,
        `parentId=${encodeURIComponent(String(payload.parentId))}`
      ].join('&')
      const response = await request<boolean>({
        url: `${this.url}?${query}`,
        method: 'POST',
        platform: 'new'
      })
      if (response.code === 0) {
        return response
      }
      return request<boolean>({
        url: `${LEGACY_CONTENT_BASE}/discussion/add-comment?${query}`,
        method: 'POST',
        platform: 'new'
      })
    }
  },

  toggleDiscussionLike: {
    url: `${CONTENT_BASE}/like-and-favor/like`,
    name: '讨论点赞/取消',
    post: async function (
      this: { url: string },
      payload: {
        discussionId: string | number
        like: boolean
        parentId: string | number
      }
    ) {
      const query = [
        `discussionId=${encodeURIComponent(String(payload.discussionId))}`,
        `like=${payload.like}`,
        `parentId=${encodeURIComponent(String(payload.parentId))}`
      ].join('&')
      const response = await request<boolean>({
        url: `${this.url}?${query}`,
        method: 'POST',
        platform: 'new'
      })
      return {
        ...response,
        data: response.code === 0
      }
    }
  },

  toggleDiscussionFavor: {
    url: `${CONTENT_BASE}/like-and-favor/favor`,
    name: '讨论收藏/取消',
    post: async function (
      this: { url: string },
      payload: {
        discussionId: string | number
        favor: boolean
        parentId: string | number
      }
    ) {
      const query = [
        `discussionId=${encodeURIComponent(String(payload.discussionId))}`,
        `favor=${payload.favor}`,
        `parentId=${encodeURIComponent(String(payload.parentId))}`
      ].join('&')
      const response = await request<boolean>({
        url: `${this.url}?${query}`,
        method: 'POST',
        platform: 'new'
      })
      return {
        ...response,
        data: response.code === 0
      }
    }
  },

  myDiscussionList: {
    url: `${CONTENT_BASE}/discussion/list`,
    name: '我的讨论列表',
    get: async function (
      this: { url: string },
      type: Extract<MyMessageBoardType, 'favored' | 'liked'>,
      params: MyMessageBoardListParams
    ) {
      const query: Record<string, string | number | boolean> = {
        current: params.current ?? 1,
        size: params.size ?? 200,
        parentId: params.parentId
      }
      if (type === 'liked') {
        query.like = true
      } else {
        query.favor = true
      }
      const response = await request<HomeDiscussionDisplay[]>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: query
      })
      if (response.code === 0) {
        const list = unwrapGatewayList<Record<string, unknown>>(response.data)
        if (list.length > 0) {
          return { ...response, data: list.map((row) => mapDiscussionForInformationItem(row)) }
        }
      }
      const legacy = await request<ContentGatewayListPayload<Record<string, unknown>>>({
        url: `${LEGACY_CONTENT_BASE}/discussion/`,
        method: 'GET',
        platform: 'new',
        data: {
          ...query,
          offset: 0,
          limit: params.size ?? 200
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

  commentDiscussionList: {
    url: `${CONTENT_BASE}/discussion/with-comment`,
    name: '带评论的讨论列表',
    get: async function (this: { url: string }, params: MyMessageBoardListParams) {
      const query: Record<string, string | number> = {
        current: params.current ?? 1,
        size: params.size ?? 200,
        parentId: params.parentId
      }
      const response = await request<HomeDiscussionDisplay[]>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: query
      })
      if (response.code === 0) {
        const list = unwrapGatewayList<Record<string, unknown>>(response.data)
        if (list.length > 0) {
          return { ...response, data: list.map((row) => mapDiscussionForInformationItem(row)) }
        }
      }
      const legacy = await request<ContentGatewayListPayload<Record<string, unknown>>>({
        url: `${LEGACY_CONTENT_BASE}/discussion/with-comment`,
        method: 'GET',
        platform: 'new',
        data: query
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

  momentList: {
    url: `${CONTENT_BASE}/moment/minipage`,
    name: '校园动态列表',
    get: async function (this: { url: string }, params: SchoolMomentListParams = {}) {
      const query: Record<string, string | number | boolean> = {
        visible: 1,
        current: params.current ?? 1,
        size: params.size ?? 50,
        admissionNo: params.admissionNo || '',
        externId: params.externId || ''
      }
      if (params.type != null && params.type !== '') {
        query.type = params.type
      }
      if (params.push != null) {
        query.push = params.push
      }
      const response = await request<SchoolMomentItem[]>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: query
      })
      if (response.code !== 0) {
        return response
      }
      const list = unwrapMomentRows(response.data).map((row) => mapMomentItem(row))
      return { ...response, data: list }
    }
  }
}

export default contentApi
