/**
 * 校长专栏/校园动态未读数。
 * 对齐旧 helper.js（git 3b49f09）：GET javabackendUrl/moments/* + legacy auth + Fernet 解密。
 */
import type {
  PrincipalColumnBriefPayload,
  PrincipalColumnBriefRawRow,
  PrincipalColumnItem,
  PrincipalColumnListParams,
  PrincipalColumnMarkReadParams,
  PrincipalColumnMarkReadResult,
  PrincipalColumnUnreadPayload,
  SchoolContentUnreadItem,
  SchoolContentUnreadParams
} from '@/types/modules/principal-column'
import { JAVA_BASE } from '@/utils/api-endpoints'
import { legacyAuthOptions } from '@/utils/modules/api-request-options'
import { request } from '@/utils/request'

const MOMENT_BASE = `${JAVA_BASE}/moments`

function unwrapBriefRows(payload: PrincipalColumnBriefPayload): PrincipalColumnBriefRawRow[] {
  if (Array.isArray(payload)) {
    return payload
  }
  if (!payload || typeof payload !== 'object') {
    return []
  }
  const record = payload as {
    data?: PrincipalColumnBriefRawRow[] | { data?: PrincipalColumnBriefRawRow[] }
  }
  if (Array.isArray(record.data)) {
    return record.data
  }
  const nested = record.data
  if (nested && typeof nested === 'object' && Array.isArray(nested.data)) {
    return nested.data
  }
  return []
}

function unwrapUnreadRows(payload: PrincipalColumnUnreadPayload): SchoolContentUnreadItem[] {
  if (Array.isArray(payload)) {
    return payload
  }
  if (!payload || typeof payload !== 'object') {
    return []
  }
  const record = payload as { data?: SchoolContentUnreadItem[] }
  if (Array.isArray(record.data)) {
    return record.data
  }
  return []
}

function parsePdfUrls(raw: unknown): string[] {
  if (typeof raw === 'string' && raw.trim()) {
    return [raw.trim()]
  }
  if (!Array.isArray(raw)) {
    return []
  }
  return raw
    .map((item) => (typeof item === 'string' ? item.trim() : String(item || '').trim()))
    .filter(Boolean)
}

function mapBriefItem(raw: PrincipalColumnBriefRawRow): PrincipalColumnItem {
  const readStatus = raw.read_status ?? raw.readStatus
  const isUnread = readStatus === false || readStatus === 'false' || readStatus === 0
  return {
    id: (raw.id ?? raw.moment_id ?? '') as string | number,
    title: String(raw.title ?? ''),
    content: String(raw.content ?? ''),
    createdAt: String(raw.created_at ?? raw.createdAt ?? ''),
    isUnread,
    pdfUrls: parsePdfUrls(raw.pdf)
  }
}

function momentRequest<T>(path: string, data: Record<string, unknown>) {
  return request<T>({
    url: `${MOMENT_BASE}${path}`,
    method: 'GET',
    data,
    ...legacyAuthOptions()
  })
}

const principalColumnApi = {
  schoolContentUnread: {
    url: `${MOMENT_BASE}/unreadCount/`,
    name: '校园内容未读数',
    get: async function (this: { url: string }, data: SchoolContentUnreadParams) {
      const response = await momentRequest<PrincipalColumnUnreadPayload>('/unreadCount/', {
        ...data
      })
      if (response.code !== 0) {
        return { ...response, data: [] as SchoolContentUnreadItem[] }
      }
      return { ...response, data: unwrapUnreadRows(response.data) }
    }
  },

  briefList: {
    url: `${MOMENT_BASE}/briefs/`,
    name: '校长专栏简报列表',
    get: async function (this: { url: string }, params: PrincipalColumnListParams) {
      const response = await momentRequest<PrincipalColumnBriefPayload>('/briefs/', { ...params })
      if (response.code !== 0) {
        return { ...response, data: [] as PrincipalColumnItem[] }
      }
      const list = unwrapBriefRows(response.data).map((row) => mapBriefItem(row))
      return { ...response, data: list }
    }
  },

  markMomentRead: {
    url: `${MOMENT_BASE}/updateMsg/`,
    name: '标记动态已读',
    get: async function (this: { url: string }, params: PrincipalColumnMarkReadParams) {
      return momentRequest<PrincipalColumnMarkReadResult>('/updateMsg/', { ...params })
    }
  }
}

export default principalColumnApi
