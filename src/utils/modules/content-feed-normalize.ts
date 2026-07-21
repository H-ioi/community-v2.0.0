import type { ArticleDetail, DiscussionDetailDisplay } from '@/types/modules/content'
import type { HomeDiscussionDisplay, HomeDiscussionTag } from '@/types/modules/home'
import { unwrapGatewayList } from '@/utils/modules/api-payload'

/** 讨论标签列表 → HomeDiscussionTag */
export function mapDiscussionTags(payload: unknown): HomeDiscussionTag[] {
  const list = unwrapGatewayList<Record<string, unknown>>(payload)
  return list.map((tag) => ({
    id: tag.id as string | number,
    cnName: String(tag.cn_name != null ? tag.cn_name : tag.cnName || ''),
    enName: String(tag.en_name != null ? tag.en_name : tag.enName || '')
  }))
}

/** 文章列表/详情行字段归一（首页 Feed、文章详情共用） */
export function normalizeArticleRowForHome(item: Record<string, unknown>): Record<string, unknown> {
  if (item.cn_title != null && item.school_name && typeof item.school_name === 'object') {
    return item
  }
  const created = item.created_at || item.createdAt || ''
  const createdStr = typeof created === 'string' ? created.replace('T', ' ') : ''
  const schoolNames = String(item.schoolNames || '').split(',')
  const schoolEnNames = String(item.schoolEnNames || '').split(',')
  const categoryId =
    item.category_id != null ? Number(item.category_id) : Number(item.categoryId || 0)
  return {
    ...item,
    cn_title: item.cn_title != null ? item.cn_title : item.cnTitle,
    en_title: item.en_title != null ? item.en_title : item.enTitle,
    main_image: item.main_image || item.mainImage,
    created_at:
      createdStr ||
      (typeof item.updatedAt === 'string'
        ? item.updatedAt.replace('T', ' ')
        : '1970-01-01 00:00:00'),
    category_id: Number.isNaN(categoryId) ? 0 : categoryId,
    wechat_url: item.wechat_url != null ? item.wechat_url : item.wechatUrl || '',
    school_name: item.school_name || {
      cn_name: (schoolNames[0] || '').trim(),
      en_name: (schoolEnNames[0] || '').trim()
    }
  }
}

/** 讨论（aggregate / list）→ 留言板列表项 */
export function normalizeDiscussionRowForHome(
  item: Record<string, unknown> | null | undefined
): Record<string, unknown> {
  if (!item || typeof item !== 'object') {
    return {}
  }
  if (Array.isArray(item.tags) && item.created_at != null && item.main_img != null) {
    return item
  }
  const images: string[] = []
  ;[
    item.mainImg,
    item.secondImg,
    item.thirdImg,
    item.fourthImage,
    item.fifthImage,
    item.sixthImage,
    item.seventhImage,
    item.eighthImage,
    item.ninthImage
  ].forEach((img) => {
    if (img != null && String(img).trim() !== '') {
      images.push(String(img).trim())
    }
  })
  const tags = Array.isArray(item.tagList)
    ? (item.tagList as Record<string, unknown>[]).map((tag) => ({
        cn_name: tag.cn_name != null ? tag.cn_name : tag.cnName,
        en_name: tag.en_name != null ? tag.en_name : tag.enName
      }))
    : Array.isArray(item.tags)
      ? item.tags
      : []
  const created = item.created_at || item.createdAt || ''
  const createdStr = typeof created === 'string' ? created.replace('T', ' ') : ''
  let visibleNorm = 0
  if (item.visible === true || item.visible === 1 || item.visible === '1') {
    visibleNorm = 1
  } else if (item.visible === false || item.visible === 0 || item.visible === '0') {
    visibleNorm = 0
  } else if (item.scope === 1) {
    visibleNorm = 1
  }
  return {
    ...item,
    visible: visibleNorm,
    main_img:
      item.main_img != null ? item.main_img : item.mainImg != null ? item.mainImg : images[0],
    second_img: item.second_img != null ? item.second_img : item.secondImg,
    third_img: item.third_img != null ? item.third_img : item.thirdImg,
    tags,
    school_cn_name:
      item.school_cn_name != null
        ? item.school_cn_name
        : String(item.schoolNames || '')
            .split(',')[0]
            ?.trim() || '',
    school_en_name:
      item.school_en_name != null
        ? item.school_en_name
        : String(item.schoolEnNames || '')
            .split(',')[0]
            ?.trim() || '',
    cn_content: item.cn_content != null ? item.cn_content : item.cnContent,
    en_content: item.en_content != null ? item.en_content : item.enContent,
    created_at: createdStr || '1970-01-01 00:00:00',
    like_count: item.like_count != null ? item.like_count : Number(item.likeCount) || 0,
    comment_count: item.comment_count != null ? item.comment_count : Number(item.commentCount) || 0,
    favored: item.favored === true,
    liked: item.liked === true
  }
}

function collectDiscussionImages(item: Record<string, unknown>): string[] {
  const images: string[] = []
  ;[
    item.mainImg,
    item.secondImg,
    item.thirdImg,
    item.fourthImg,
    item.fifthImage,
    item.sixthImg,
    item.seventhImg,
    item.eighthImg,
    item.ninthImg
  ].forEach((img) => {
    if (img != null && String(img).trim() !== '') {
      images.push(String(img).trim())
    }
  })
  return images
}

/** 讨论详情页数据映射（对齐旧 information/index format） */
export function mapDiscussionDetailFromRaw(
  item: Record<string, unknown>,
  _parentId?: string | number | null
): DiscussionDetailDisplay {
  const images = collectDiscussionImages(item)
  const favorList = Array.isArray(item.favorList) ? item.favorList : []
  const comments = Array.isArray(item.comments) ? item.comments : []
  const tags = (Array.isArray(item.tagList) ? item.tagList : []).map(
    (tag: Record<string, unknown>) => ({
      cnName: String(tag.cn_name != null ? tag.cn_name : tag.cnName || ''),
      enName: String(tag.en_name != null ? tag.en_name : tag.enName || '')
    })
  )
  const updatedAt = String(item.updatedAt || item.updated_at || '')
  const date = updatedAt ? updatedAt.substr(0, 19).replace('T', ' ') : ''
  const pdfList = Array.isArray(item.pdfList) ? item.pdfList : []
  return {
    id: item.id as string | number,
    cnSchool: String(item.schoolNames || ''),
    enSchool: String(item.schoolEnNames || ''),
    cnContent: String(item.cnContent != null ? item.cnContent : item.cn_content || ''),
    enContent: String(item.enContent != null ? item.enContent : item.en_content || ''),
    images,
    tags,
    comments: comments as DiscussionDetailDisplay['comments'],
    favorCount: favorList.length,
    commentCount: comments.length,
    date,
    fileList: pdfList as DiscussionDetailDisplay['fileList']
  }
}

export function mapDiscussionForInformationItem(
  raw: Record<string, unknown>
): HomeDiscussionDisplay {
  const normalized = normalizeDiscussionRowForHome(raw)
  const tagList = (Array.isArray(normalized.tags) ? normalized.tags : []).map(
    (tag: Record<string, unknown>) => ({
      cnName: String(tag.cn_name != null ? tag.cn_name : tag.cnName || ''),
      enName: String(tag.en_name != null ? tag.en_name : tag.enName || '')
    })
  )
  let created =
    typeof normalized.created_at === 'string' ? normalized.created_at : '1970-01-01 00:00:00'
  if (!created.includes('T')) {
    created = created.replace(' ', 'T')
  }
  return {
    id: raw.id as string | number,
    cnSchool: String(normalized.school_cn_name || raw.schoolNames || ''),
    enSchool: String(normalized.school_en_name || raw.schoolEnNames || ''),
    cnContent: String(normalized.cn_content || ''),
    enContent: String(normalized.en_content || ''),
    images: [normalized.main_img, normalized.second_img, normalized.third_img].filter(
      (img): img is string => typeof img === 'string' && img.trim() !== ''
    ),
    favored: Boolean(normalized.favored),
    liked: Boolean(normalized.liked),
    favorCount: Number(raw.favor_count != null ? raw.favor_count : raw.favorCount || 0),
    likeCount: Number(normalized.like_count || 0),
    commentCount: Number(normalized.comment_count || 0),
    date: created.substr(0, 19).replace('T', ' '),
    tags: tagList,
    top: Boolean(raw.top),
    school: raw.school
  }
}

/** 文章详情 DTO 归一（对齐 document/newdocument 字段） */
export function mapArticleDetailFromRaw(raw: Record<string, unknown>): ArticleDetail {
  const normalized = normalizeArticleRowForHome(raw)
  return {
    id: raw.id as string | number,
    cnTitle: String(normalized.cn_title ?? raw.cnTitle ?? ''),
    enTitle: String(normalized.en_title ?? raw.enTitle ?? ''),
    cn_title: String(normalized.cn_title ?? raw.cnTitle ?? ''),
    en_title: String(normalized.en_title ?? raw.enTitle ?? ''),
    cnContent: String(raw.cnContent ?? raw.cn_content ?? raw.content ?? ''),
    enContent: String(raw.enContent ?? raw.en_content ?? ''),
    cn_content: String(raw.cnContent ?? raw.cn_content ?? raw.content ?? ''),
    en_content: String(raw.enContent ?? raw.en_content ?? ''),
    content: String(raw.content ?? raw.cnContent ?? raw.cn_content ?? ''),
    mainImage: String(normalized.main_image ?? raw.mainImage ?? raw.main_image ?? ''),
    main_image: String(normalized.main_image ?? raw.mainImage ?? raw.main_image ?? ''),
    wechatUrl: String(normalized.wechat_url ?? raw.wechatUrl ?? ''),
    wechat_url: String(normalized.wechat_url ?? raw.wechatUrl ?? '')
  }
}
