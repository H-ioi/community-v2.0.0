interface GatewayPayload<T> {
  success?: boolean
  data?: T
}

/** 解包 content/legacy 网关单对象响应（success=false 或空 data 返回 null） */
export function unwrapGatewayData<T>(payload: unknown): T | null {
  if (payload == null) {
    return null
  }
  if (typeof payload !== 'object') {
    return payload as T
  }
  const record = payload as GatewayPayload<T>
  if (record.success === false) {
    return null
  }
  if ('data' in record && record.data != null) {
    return record.data as T
  }
  return payload as T
}

/** ISA miniapp 单对象解包（success=false 返回 null；支持 data / data.data 嵌套） */
export function unwrapIsaMiniappPayload<T>(payload: unknown): T | null {
  if (payload == null) {
    return null
  }
  if (Array.isArray(payload)) {
    return payload as T
  }
  if (typeof payload !== 'object') {
    return payload as T
  }
  const body = payload as Record<string, unknown>
  if (body.success === false) {
    return null
  }
  if ('data' in body && body.data != null) {
    const nested = body.data
    if (Array.isArray(nested)) {
      return nested as T
    }
    if (
      typeof nested === 'object' &&
      nested !== null &&
      'data' in (nested as Record<string, unknown>)
    ) {
      return (nested as { data?: T }).data ?? null
    }
    return nested as T
  }
  return payload as T
}

/** 解包 content/legacy 网关列表响应（支持顶层数组、{ data: [] }、{ data: { data: [] } }） */
export function unwrapGatewayList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) {
    return payload as T[]
  }
  if (!payload || typeof payload !== 'object') {
    return []
  }
  const record = payload as GatewayPayload<T[]>
  if (record.success && Array.isArray(record.data)) {
    return record.data
  }
  if ('data' in record && Array.isArray(record.data)) {
    return record.data
  }
  if ('data' in record && record.data && typeof record.data === 'object') {
    const nested = (record.data as { data?: unknown }).data
    if (Array.isArray(nested)) {
      return nested as T[]
    }
  }
  return []
}
