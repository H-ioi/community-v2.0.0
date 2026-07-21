/**
 * @deprecated Prefer `@/composables/auth-router` for navigation; path helpers live in `auth-path`.
 */
export {
  HOME_PAGE,
  LOGIN_PAGE,
  TAB_BAR_PAGES,
  buildUrl,
  getCurrentPagePath,
  isTabBarPage,
  normalizeRedirectPath
} from '@/utils/modules/auth-path'

export {
  authNavigate,
  authNavigateBack,
  authNavigateTo,
  authReLaunch,
  authSwitchTab,
  consumeNavDirection,
  type NavDirection
} from '@/composables/auth-router'
