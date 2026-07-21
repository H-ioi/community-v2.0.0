import {
  HOME_PAGE,
  authNavigateBack,
  authReLaunch,
  authSwitchTab,
  isTabBarPage
} from '@/utils/auth-router'
import { unref, type MaybeRef } from 'vue'

function resolveFallback(fallback: MaybeRef<string> | undefined): string {
  const raw = unref(fallback) || HOME_PAGE
  if (raw === 'home') {
    return HOME_PAGE
  }
  return raw
}

/** 非 Tab 页统一返回：有栈 navigateBack，分享/直达单页栈兜底回 fallback（默认首页 Tab）。 */
export function usePageReturn(fallback: MaybeRef<string> = HOME_PAGE) {
  function goBack() {
    const pages = getCurrentPages()
    if (pages.length > 1) {
      authNavigateBack()
      return
    }

    const target = resolveFallback(fallback)
    if (isTabBarPage(target)) {
      authSwitchTab(target.split('?')[0])
      return
    }
    authReLaunch(target)
  }

  return { goBack }
}
