/**
 * 统一 HTTP 请求入口：token 挂载、401 会话清理、new/legacy 平台分流、mockData 联调。
 * legacy 解密仅在响应层处理，页面与 api 模块不感知。
 */
import type { ApiPlatform, ApiResponse, RequestOptions } from '@/types/modules/http'
import { LOGIN_PAGE, getCurrentPagePath, normalizeRedirectPath } from '@/utils/modules/auth-path'
import { clearAuthStorage, getToken, setNavDirection, setRedirectPath } from '@/utils/storage'
import { decryptLegacyResponse, isFernetCiphertext } from '@/utils/modules/legacy-fernet'
import { appendQueryToUrl } from '@/utils/query-string'

function getDefaultPlatform(): ApiPlatform {
  return import.meta.env.VITE_API_DEFAULT_PLATFORM === 'legacy' ? 'legacy' : 'new'
}

function resolveBaseUrl(platform: ApiPlatform): string {
  if (platform === 'legacy') {
    return import.meta.env.VITE_API_LEGACY_BASE_URL
  }
  return import.meta.env.VITE_API_NEW_BASE_URL
}

let handling401 = false

function redirectToLogin() {
  if (handling401) {
    return
  }
  handling401 = true
  clearAuthStorage()

  const currentPath = getCurrentPagePath()
  const redirect = normalizeRedirectPath(currentPath)
  if (currentPath.split('?')[0] === LOGIN_PAGE) {
    handling401 = false
    return
  }
  if (redirect) {
    setRedirectPath(redirect)
  }

  setNavDirection('forward')
  uni.reLaunch({
    url: redirect ? `${LOGIN_PAGE}?redirect=${encodeURIComponent(redirect)}` : LOGIN_PAGE,
    complete: () => {
      handling401 = false
    }
  })
}

function isUnauthorized(statusCode: number, body: ApiResponse<unknown> | null): boolean {
  return statusCode === 401 || coerceResponseCode(body?.code, statusCode) === 401
}

function buildRequestHeader<TData>(
  platform: ApiPlatform,
  token: string,
  options: RequestOptions<TData>
) {
  const legacyApiKey = import.meta.env.VITE_API_LEGACY_API_KEY

  return {
    'Content-Type': 'application/json',
    ...(platform === 'legacy'
      ? {
          'x-target-scene': 'community',
          ...(legacyApiKey ? { apikey: legacyApiKey } : {})
        }
      : {}),
    ...options.header,
    ...(token
      ? {
          Authorization:
            platform === 'legacy' || options.authMode === 'raw' ? token : `Bearer ${token}`
        }
      : {})
  }
}

function coerceResponseCode(code: unknown, statusCode: number): number {
  if (typeof code === 'number' && Number.isFinite(code)) {
    return code
  }
  if (typeof code === 'string' && code.trim() !== '') {
    const parsed = Number(code)
    if (Number.isFinite(parsed)) {
      return parsed
    }
  }
  return statusCode >= 200 && statusCode < 300 ? 0 : -1
}

function isLegacySuccessCode(code: number): boolean {
  return code === 0 || code === 200
}

function isHttpSuccess(statusCode: number): boolean {
  return statusCode >= 200 && statusCode < 300
}

/** legacy 登录/校验响应：data 为空时 token/profile 可能与 code 并列在顶层 */
function resolveLegacyEnvelopeData<TData>(record: Record<string, unknown>): TData {
  if (record.data != null) {
    return record.data as TData
  }
  const hasLoginFields =
    record.token ||
    record.access_token ||
    record.accessToken ||
    record.key ||
    record.is_signup != null
  const hasProfileFields = record.id || record.nickname || record.phone || record.phone_number
  if (hasLoginFields || hasProfileFields) {
    return record as TData
  }
  return null as TData
}

async function normalizeRequestResult<TData>(
  result: UniNamespace.RequestSuccessCallbackResult,
  platform: ApiPlatform,
  url: string,
  options: RequestOptions<TData>
): Promise<ApiResponse<TData>> {
  let body = (result.data ?? null) as ApiResponse<TData> | null

  if (platform === 'legacy' && body !== null) {
    body = (await decryptLegacyResponse(body, url, options)) as ApiResponse<TData>
  }

  if (isFernetCiphertext(body)) {
    return {
      code: -1,
      message: 'legacy fernet decrypt failed',
      data: null as TData
    }
  }

  if (isUnauthorized(result.statusCode, body)) {
    if (!options.skipAuthRedirect) {
      redirectToLogin()
    }
    return {
      code: 401,
      message: body?.message ?? 'unauthorized',
      data: null as TData
    }
  }

  if (result.statusCode === 204) {
    return {
      code: 0,
      message: 'ok',
      data: null as TData
    }
  }

  if (body === null) {
    return {
      code: isHttpSuccess(result.statusCode) ? 0 : -1,
      message: isHttpSuccess(result.statusCode) ? 'ok' : 'empty response',
      data: null as TData
    }
  }

  if (typeof body === 'object' && body !== null && 'code' in body && 'data' in body) {
    // uni.request 响应体经窄化后仍带 code/data；双断言越过与 Record 的结构差异
    const record = body as unknown as Record<string, unknown>
    const code = coerceResponseCode(record.code, result.statusCode)
    const normalizedCode = isHttpSuccess(result.statusCode) && isLegacySuccessCode(code) ? 0 : code
    return {
      code: normalizedCode,
      message: typeof record.message === 'string' ? record.message : 'ok',
      data: resolveLegacyEnvelopeData<TData>(record)
    }
  }

  return {
    code: isHttpSuccess(result.statusCode) ? 0 : -1,
    message: 'ok',
    data: body as TData
  }
}

export async function request<TData>(options: RequestOptions<TData>): Promise<ApiResponse<TData>> {
  if (options.mockData !== undefined) {
    return {
      code: 0,
      message: 'ok',
      data: options.mockData
    }
  }

  const platform = options.platform ?? getDefaultPlatform()
  const baseUrl = resolveBaseUrl(platform)
  const token = getToken()
  const url = options.url.startsWith('http') ? options.url : `${baseUrl}${options.url}`
  const method = (options.method ?? 'GET').toUpperCase() as UniNamespace.RequestOptions['method']
  const useQueryString =
    method === 'GET' &&
    options.data !== undefined &&
    options.data !== null &&
    typeof options.data === 'object' &&
    !Array.isArray(options.data)
  const requestUrl = useQueryString
    ? appendQueryToUrl(url, options.data as Record<string, unknown>)
    : url

  const {
    mockData: _mockData,
    platform: _platform,
    authMode: _authMode,
    noEncrypt: _noEncrypt,
    skipAuthRedirect: _skipAuthRedirect,
    ...uniRequestOptions
  } = options

  let result: UniNamespace.RequestSuccessCallbackResult
  try {
    result = await uni.request({
      ...uniRequestOptions,
      method,
      timeout: 10000,
      url: requestUrl,
      data: useQueryString ? undefined : options.data,
      header: buildRequestHeader(platform, token, options)
    })
  } catch (error) {
    return {
      code: -1,
      message: error instanceof Error ? error.message : 'request failed',
      data: null as TData
    }
  }
  return normalizeRequestResult(result, platform, url, options)
}
