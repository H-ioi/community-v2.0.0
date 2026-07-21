import type { ApiResponse, GatewaySuccessPayload } from '@/types/modules/http'

interface ActivityExternalPageResult<T> {
  size: number
  total: number
  current: number
  data: T[]
}

/** activityExternal / entrance 网关 VERSION 头 */
export function activityExternalHeaders(): Record<string, string> {
  const version = import.meta.env.VITE_ACTIVITY_EXTERNAL_VERSION
  return version ? { VERSION: version } : {}
}

/** 解包 activityExternal 分页响应（支持顶层数组、gateway、分页对象） */
export function unwrapActivityExternalPage<T>(
  payload: unknown,
  normalizeItems?: (items: T[]) => T[]
): ActivityExternalPageResult<T> {
  const normalize = normalizeItems ?? ((items: T[]) => items)

  if (Array.isArray(payload)) {
    const data = normalize(payload as T[])
    return { size: data.length, total: data.length, current: 1, data }
  }
  if (!payload || typeof payload !== 'object') {
    return { size: 10, total: 0, current: 1, data: [] }
  }

  const gateway = payload as GatewaySuccessPayload<ActivityExternalPageResult<T> | T[]>
  const inner = gateway.success === false ? null : (gateway.data ?? payload)

  if (Array.isArray(inner)) {
    const data = normalize(inner as T[])
    return { size: data.length, total: data.length, current: 1, data }
  }
  if (
    inner &&
    typeof inner === 'object' &&
    Array.isArray((inner as ActivityExternalPageResult<T>).data)
  ) {
    const page = inner as ActivityExternalPageResult<T>
    return {
      size: Number(page.size || 10),
      total: Number(page.total || 0),
      current: Number(page.current || 1),
      data: normalize(page.data)
    }
  }
  return { size: 10, total: 0, current: 1, data: [] }
}

export async function mapApiResponse<T, U>(
  response: ApiResponse<T>,
  map: (data: T) => U
): Promise<ApiResponse<U>> {
  if (response.code !== 0) {
    // 错误响应 data 形态与 map 输出 U 无关，仅收窄外层 ApiResponse
    return response as unknown as ApiResponse<U>
  }
  return {
    ...response,
    data: map(response.data)
  }
}
