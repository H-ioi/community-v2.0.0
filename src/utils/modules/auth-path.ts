/**
 * 纯路由路径工具（无 uni 导航副作用）。
 * `request.ts` 401 重定向与 `composables/auth-router` 共用常量/路径解析。
 */
export const HOME_PAGE = '/pages/home/index'
export const LOGIN_PAGE = '/pages/auth/login'

export const TAB_BAR_PAGES = [
  HOME_PAGE,
  '/pages/school/index',
  '/pages/campus-activities/index',
  '/pages/mine/index'
]

type AuthRouteQuery = Record<string, string | number | boolean | undefined>

interface CurrentPage {
  route?: string
  options?: AuthRouteQuery
}

export function buildUrl(url: string, query?: AuthRouteQuery): string {
  if (!query) {
    return url
  }

  const params = Object.entries(query)
    .filter(([, value]) => value !== undefined && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&')

  if (!params) {
    return url
  }

  return url.includes('?') ? `${url}&${params}` : `${url}?${params}`
}

export function isTabBarPage(url: string): boolean {
  const path = url.split('?')[0]
  return TAB_BAR_PAGES.includes(path)
}

export function normalizeRedirectPath(path: string): string {
  let value: string
  try {
    value = decodeURIComponent(path)
  } catch {
    return ''
  }

  const route = value.split('?')[0]
  if (!route.startsWith('/pages/') || route === LOGIN_PAGE || route.includes('://')) {
    return ''
  }
  return value
}

export function getCurrentPagePath(query?: AuthRouteQuery): string {
  const pages = getCurrentPages()
  const current = pages[pages.length - 1] as CurrentPage | undefined
  const route = current?.route ? `/${current.route}` : ''
  if (!route) {
    return ''
  }
  return buildUrl(route, query ?? current?.options)
}
