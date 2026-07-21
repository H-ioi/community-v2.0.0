/**
 * vue-i18n 实例与语言运行时同步。
 * - 启动时从 Storage 恢复 locale
 * - 切换语言时更新当前页 navigationBarTitle（小程序/H5 原生标题不随 i18n 自动变）
 */
import { createI18n } from 'vue-i18n'

import { DEFAULT_LOCALE, LOCALE_STORAGE_KEY, isAppLocale, type AppLocale } from './constants'

import messagesEnUS from './lang/en-US'
import messagesZhCN from './lang/zh-CN'

function readStoredLocale(): AppLocale {
  try {
    const raw = uni.getStorageSync(LOCALE_STORAGE_KEY)
    if (typeof raw === 'string' && isAppLocale(raw)) {
      return raw
    }
  } catch {
    // Storage 不可用时回退默认语言，不阻断启动
  }

  return DEFAULT_LOCALE
}

export const i18n = createI18n({
  legacy: false,
  globalInjection: true,
  locale: readStoredLocale(),
  fallbackLocale: DEFAULT_LOCALE,
  messages: {
    'zh-CN': messagesZhCN,
    zh: messagesZhCN,
    'en-US': messagesEnUS
  }
})

export default i18n

/** 持久化用户语言偏好，与 LOCALE_STORAGE_KEY 一致 */
export function persistLocale(locale: AppLocale) {
  uni.setStorageSync(LOCALE_STORAGE_KEY, locale)
}

/** 四 Tab 路由 → nav 标题键（语言切换时同步系统导航栏，与 onShow 互补） */
const TAB_ROUTE_TITLE_KEYS: Record<string, string> = {
  '/pages/home/index': 'nav.homeTitle',
  '/pages/school/index': 'nav.schoolTitle',
  '/pages/campus-activities/index': 'nav.campusActivitiesTitle',
  '/pages/mine/index': 'nav.mineTitle'
}

/** 语言切换后通知自定义顶栏等依赖 i18n 的 UI 刷新 */
export function syncNavigationBarForCurrentRoute() {
  uni.$emit('page-nav-bar:refresh')

  const pages = getCurrentPages()
  const current = pages[pages.length - 1] as { route?: string } | undefined
  const route = current?.route ? `/${current.route}` : ''
  const titleKey = TAB_ROUTE_TITLE_KEYS[route]
  if (titleKey) {
    uni.setNavigationBarTitle({ title: String(i18n.global.t(titleKey)) })
  }
}
