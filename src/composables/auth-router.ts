/**
 * 统一路由跳转：登录守卫 + redirect 参数写入。
 */
import {
  HOME_PAGE,
  LOGIN_PAGE,
  buildUrl,
  isTabBarPage,
  normalizeRedirectPath
} from '@/utils/modules/auth-path'
import { consumeNavDirection, getToken, setNavDirection, setRedirectPath } from '@/utils/storage'

export type { NavDirection } from '@/utils/storage'
export { consumeNavDirection }

type NavigateMethod = 'navigateTo' | 'switchTab' | 'reLaunch' | 'redirectTo'

interface AuthRouteOptions {
  url: string
  /** 未登录时是否拦截并跳转登录页 */
  requireAuth?: boolean
  method?: NavigateMethod
  query?: Record<string, string | number | boolean | undefined>
}

function resolveMethod(url: string, method?: NavigateMethod): NavigateMethod {
  if (method) {
    return method
  }
  return isTabBarPage(url) ? 'switchTab' : 'navigateTo'
}

function shouldFallbackRedirect(errMsg: string): boolean {
  return errMsg.includes('timeout') || errMsg.includes('limit') || errMsg.includes('webview count')
}

function go(method: NavigateMethod, url: string) {
  setNavDirection('forward')
  if (method === 'switchTab') {
    uni.switchTab({ url: url.split('?')[0] })
    return
  }
  if (method === 'reLaunch') {
    uni.reLaunch({ url })
    return
  }
  if (method === 'redirectTo') {
    uni.redirectTo({ url })
    return
  }
  // DevTools/栈满常见 navigateTo:fail timeout：降级 redirectTo，避免卡在当前页
  uni.navigateTo({
    url,
    fail: (err) => {
      if (shouldFallbackRedirect(String(err?.errMsg || ''))) {
        uni.redirectTo({ url })
      }
    }
  })
}

export function authNavigate(options: AuthRouteOptions) {
  const fullUrl = buildUrl(options.url, options.query)
  const method = resolveMethod(options.url, options.method)

  if (options.requireAuth && !getToken()) {
    const redirect = normalizeRedirectPath(fullUrl)
    if (!redirect) {
      go('switchTab', HOME_PAGE)
      return
    }
    setRedirectPath(redirect)
    go('navigateTo', `${LOGIN_PAGE}?redirect=${encodeURIComponent(redirect)}`)
    return
  }

  go(method, fullUrl)
}

export function authNavigateTo(url: string, requireAuth = false) {
  authNavigate({ url, requireAuth, method: 'navigateTo' })
}

export function authSwitchTab(url: string, requireAuth = false) {
  authNavigate({ url, requireAuth, method: 'switchTab' })
}

export function authReLaunch(url: string, requireAuth = false) {
  authNavigate({ url, requireAuth, method: 'reLaunch' })
}

export function authNavigateBack(delta = 1) {
  setNavDirection('back')
  uni.navigateBack({ delta })
}
