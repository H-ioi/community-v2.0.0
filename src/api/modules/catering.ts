/**
 * 食堂周菜单接口。
 * 对齐旧 client studentApi.getAWeekFoodForSchool：GET loginService/food/?school_id=
 * 响应为 Fernet 密文，由 request 层 legacy 解密。
 */
import type { ApiResponse } from '@/types/modules/http'
import type {
  CateringWeeklyMenu,
  CateringWeeklyMenuListPayload,
  CateringWeeklyMenuListResult,
  CateringWeeklyMenuRawRow
} from '@/types/modules/catering'
import { API_LOGIN_BASE_URL } from '@/utils/api-endpoints'
import { legacyAuthOptions } from '@/utils/modules/api-request-options'
import { request } from '@/utils/request'

const base = `${API_LOGIN_BASE_URL}/food/`

function unwrapWeeklyMenuRows(payload: CateringWeeklyMenuListPayload): CateringWeeklyMenuRawRow[] {
  if (Array.isArray(payload)) {
    return payload
  }
  if (!payload || typeof payload !== 'object') {
    return []
  }
  const body = payload as { data?: CateringWeeklyMenuRawRow[] }
  if (Array.isArray(body.data)) {
    return body.data
  }
  return []
}

function mapWeeklyMenuItem(raw: CateringWeeklyMenuRawRow): CateringWeeklyMenu {
  const wechatUrl = String(raw.wechat_url ?? raw.wechatUrl ?? '').trim()
  return {
    id: raw.id as string | number | undefined,
    wechat_url: wechatUrl || undefined,
    cnTitle: String(raw.cnTitle ?? raw.cn_title ?? ''),
    enTitle: String(raw.enTitle ?? raw.en_title ?? ''),
    cnContent: String(raw.cnContent ?? raw.cn_content ?? ''),
    enContent: String(raw.enContent ?? raw.en_content ?? ''),
    startDate: String(raw.startDate ?? raw.start_date ?? raw.startTime ?? raw.start_time ?? ''),
    endDate: String(raw.endDate ?? raw.end_date ?? raw.endTime ?? raw.end_time ?? ''),
    createdAt: String(raw.createdAt ?? raw.created_at ?? '')
  }
}

async function fetchWeeklyMenuList(
  externId: string
): Promise<ApiResponse<CateringWeeklyMenuListResult>> {
  const response = await request<CateringWeeklyMenuListPayload>({
    url: base,
    method: 'GET',
    data: { school_id: externId },
    ...legacyAuthOptions()
  })
  if (response.code !== 0) {
    return {
      code: response.code,
      message: response.message,
      data: { list: [], hasMore: false } as CateringWeeklyMenuListResult
    }
  }
  const rows = unwrapWeeklyMenuRows(response.data)
  return {
    code: 0,
    message: 'ok',
    data: {
      list: rows.map(mapWeeklyMenuItem),
      hasMore: false
    }
  }
}

const cateringApi = {
  weeklyMenus: {
    url: base,
    name: '周菜单列表',
    get: async function (
      this: { url: string },
      externId: string,
      current = 1,
      size = 12
    ): Promise<ApiResponse<CateringWeeklyMenuListResult>> {
      const response = await fetchWeeklyMenuList(externId)
      if (response.code !== 0) {
        return response
      }
      const offset = Math.max(0, (current - 1) * size)
      const slice = response.data.list.slice(offset, offset + size)
      return {
        code: 0,
        message: 'ok',
        data: {
          list: slice,
          hasMore: offset + slice.length < response.data.list.length
        }
      }
    }
  },

  weeklyMenu: {
    name: '最新周菜单',
    get: async (externId: string): Promise<ApiResponse<CateringWeeklyMenu | null>> => {
      const response = await fetchWeeklyMenuList(externId)
      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: null as CateringWeeklyMenu | null
        }
      }
      const list = response.data.list
      return {
        code: 0,
        message: 'ok',
        data: list.length > 0 ? list[0] : null
      }
    }
  }
}

export default cateringApi
