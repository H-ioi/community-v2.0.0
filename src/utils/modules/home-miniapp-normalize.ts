import type {
  HomeArticleDisplay,
  HomeArticlePageResult,
  HomeBannerSlide,
  HomeNewsSchoolStat
} from '@/types/modules/home'
import type { StudentItem } from '@/types/modules/user'
import { ACTIVITY_DEFAULT_COVER } from '@/utils/modules/activity-display'
import { normalizeArticleRowForHome } from '@/utils/modules/content-feed-normalize'

function patchLiwanSchoolStat(item: Record<string, unknown>) {
  const sid = item.school_id != null ? item.school_id : item.schoolId
  if (sid === 'CL5-0001') {
    item.cn_name = '广州荔湾爱莎(文华国内)'
    item.en_name = 'ISA Liwan (Domestic)'
  }
  if (sid === 'CL5-0002') {
    item.cn_name = '广州荔湾爱莎(外籍&文华国际)'
    item.en_name = 'ISA Liwan (International)'
  }
  return item
}

export function mapNewsSchoolStats(payload: unknown): HomeNewsSchoolStat[] {
  const statsList = Array.isArray(payload) ? payload : []
  const newsCategory = statsList.find(
    (item) =>
      (item as { id?: string | number }).id === 1 || (item as { id?: string | number }).id === '1'
  ) as { counts?: Record<string, unknown>[] } | undefined
  const counts = newsCategory?.counts
  const schoolList = Array.isArray(counts) ? counts : []
  return schoolList.map((item) => {
    const record = patchLiwanSchoolStat({ ...item })
    const schoolId = String(record.school_id != null ? record.school_id : record.schoolId || '')
    return {
      schoolId,
      cnName: String(record.cn_name != null ? record.cn_name : record.cnName || ''),
      enName: String(record.en_name != null ? record.en_name : record.enName || ''),
      count: Number(record.count || 0)
    }
  })
}

function peelArticlePagePayload(payload: unknown): {
  rows: Record<string, unknown>[]
  total: number
  current: number
  size: number
} {
  if (payload == null) {
    return { rows: [], total: 0, current: 1, size: 10 }
  }
  if (Array.isArray(payload)) {
    const rows = payload as Record<string, unknown>[]
    return { rows, total: rows.length, current: 1, size: rows.length || 10 }
  }
  if (typeof payload !== 'object') {
    return { rows: [], total: 0, current: 1, size: 10 }
  }

  let record = payload as Record<string, unknown>
  for (let depth = 0; depth < 3; depth += 1) {
    const nested = record.data
    if (Array.isArray(nested)) {
      return {
        rows: nested as Record<string, unknown>[],
        total: Number(record.total ?? nested.length),
        current: Number(record.current ?? 1),
        size: Number(record.size ?? (nested.length || 10))
      }
    }
    if (nested && typeof nested === 'object') {
      record = nested as Record<string, unknown>
      continue
    }
    break
  }

  const rawRows = record.data ?? record.records ?? record.list
  const rows = Array.isArray(rawRows) ? (rawRows as Record<string, unknown>[]) : []
  return {
    rows,
    total: Number(record.total ?? rows.length),
    current: Number(record.current ?? 1),
    size: Number(record.size ?? (rows.length || 10))
  }
}

export function mapArticlePage(payload: unknown): HomeArticlePageResult {
  const { rows, total, current, size } = peelArticlePagePayload(payload)
  return {
    list: rows.map((row) => mapArticleForReminderItem(row)),
    total,
    current,
    size
  }
}

export function mapBannerAggregate(payload: unknown): HomeBannerSlide[] {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return []
  }
  const bannerList: HomeBannerSlide[] = []
  Object.keys(payload as Record<string, unknown>).forEach((key) => {
    const list = (payload as Record<string, unknown[]>)[key]
    if (!Array.isArray(list)) {
      return
    }
    let navType: HomeBannerSlide['type'] = 'articles'
    if (key === 'activity' || key === 'activities') {
      navType = 'activities'
    }
    list.forEach((bannerItem) => {
      const record = bannerItem as Record<string, unknown>
      let image = pickBannerImage(record)
      if (!image && navType === 'articles') {
        image = ACTIVITY_DEFAULT_COVER
      }
      if (!image) {
        return
      }
      bannerList.push({
        type: navType,
        id: String(record.id ?? ''),
        image,
        schoolId: pickCampusIdForFilter(record),
        articleData: navType === 'articles' ? normalizeArticleRowForHome(record) : undefined
      })
    })
  })
  return bannerList.filter((item) => Boolean(item.image))
}

/** 活动、文章上取用于校区过滤的 campus 标识 */
export function pickCampusIdForFilter(item: Record<string, unknown> | null | undefined): string {
  if (!item || typeof item !== 'object') {
    return ''
  }
  const rawDigitId = item.schoolId ?? item.school_id
  if (rawDigitId != null && String(rawDigitId).trim() !== '') {
    const schoolId = String(rawDigitId).trim()
    if (/^-?\d+$/.test(schoolId)) {
      return schoolId
    }
  }
  const school = item.school
  if (school && typeof school === 'object') {
    const schoolRecord = school as Record<string, unknown>
    return String(schoolRecord.extern_id || schoolRecord.externId || '').trim()
  }
  if (typeof school === 'string') {
    return school.trim()
  }
  return String(item.schoolId || item.school_id || '').trim()
}

function filterSchoolId(currentStudent: StudentItem | null, campusId: string): boolean {
  const externId = currentStudent?.school?.extern_id
  if (!externId || !campusId) {
    return true
  }
  return externId === campusId
}

/** 网关 schoolId 为纯数字时视为后端已控范围，前端放行 */
export function passesHomeMiniappCampusFilter(
  currentStudent: StudentItem | null,
  campusId: string | undefined
): boolean {
  if (campusId === undefined || campusId === null || String(campusId).trim() === '') {
    return true
  }
  const normalizedCampusId = String(campusId).trim()
  if (/^-?\d+$/.test(normalizedCampusId)) {
    return true
  }
  return filterSchoolId(currentStudent, normalizedCampusId)
}

function firstRemoteImgFromRichText(html: unknown): string {
  if (!html || typeof html !== 'string') {
    return ''
  }
  const match = html.match(/<img[^>]+src\s*=\s*["']([^"']+)["']/i)
  if (!match?.[1]) {
    return ''
  }
  const url = String(match[1]).trim()
  if (url.startsWith('blob:') || url.startsWith('data:')) {
    return ''
  }
  return url
}

function pickBannerImage(item: Record<string, unknown> | null | undefined): string {
  if (!item) {
    return ''
  }
  return String(
    item.imageUrl ||
      item.mainImage ||
      item.main_image ||
      item.image ||
      firstRemoteImgFromRichText(item.content) ||
      firstRemoteImgFromRichText(item.enContent) ||
      firstRemoteImgFromRichText(item.cn_content) ||
      firstRemoteImgFromRichText(item.en_content) ||
      ''
  )
}

export function pickRecommendActivityCover(
  item: Record<string, unknown> | null | undefined
): string {
  if (!item) {
    return ''
  }
  return String(item.image || item.main_image || item.imageUrl || item.mainImage || '')
}

function patchLiwanArticleSchoolNames(item: Record<string, unknown>) {
  const sid = item.school ?? item.school_id
  if (sid === 'CL5-0001') {
    item.school_name = {
      cn_name: '广州荔湾爱莎(文华国内)',
      en_name: 'ISA Liwan (Domestic)'
    }
  }
  if (sid === 'CL5-0002') {
    item.school_name = {
      cn_name: '广州荔湾爱莎(外籍&文华国际)',
      en_name: 'ISA Liwan (International)'
    }
  }
  return item
}

export function mapArticleForReminderItem(raw: Record<string, unknown>): HomeArticleDisplay {
  patchLiwanArticleSchoolNames(raw)
  const normalized = normalizeArticleRowForHome(raw)
  const categoryId = normalized.category_id != null ? normalized.category_id : raw.categoryId
  let created =
    typeof normalized.created_at === 'string' ? normalized.created_at : '1970-01-01 00:00:00'
  if (!created.includes('T')) {
    created = created.replace(' ', 'T')
  }
  const schoolName = normalized.school_name as { cn_name?: string; en_name?: string } | undefined
  return {
    id: raw.id as string | number,
    cnTitle: String(normalized.cn_title || ''),
    enTitle: String(normalized.en_title || ''),
    mainImage: String(normalized.main_image || raw.mainImage || ''),
    createdAt: created,
    wechatUrl: String(normalized.wechat_url || raw.wechatUrl || ''),
    categoryId: String(categoryId != null ? categoryId : ''),
    schoolNames:
      String(schoolName?.cn_name || raw.schoolNames || '')
        .split(',')[0]
        ?.trim() || '',
    schoolEnNames:
      String(schoolName?.en_name || raw.schoolEnNames || '')
        .split(',')[0]
        ?.trim() || ''
  }
}
