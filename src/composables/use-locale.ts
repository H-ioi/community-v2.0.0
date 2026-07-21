/**
 * 语言切换 composable。
 * 切换 locale 后同步持久化 Storage 与当前页导航栏标题。
 * 消费者：我的页、后续设置页 / 顶栏语言入口。
 */
import { LOCALE_DISPLAY_NAMES, type AppLocale, SUPPORTED_LOCALES } from '@/locales/constants'
import { persistLocale, syncNavigationBarForCurrentRoute } from '@/locales'
import { refreshCustomTabBar } from '@/utils/custom-tab-bar-bridge'
import { useI18n } from 'vue-i18n'

export function useLocaleSwitcher() {
  const { locale } = useI18n()

  /** 切换语言：写 Storage → 刷新当前路由标题（避免切语言后标题仍为旧文案） */
  function setLocale(next: AppLocale) {
    locale.value = next
    persistLocale(next)
    syncNavigationBarForCurrentRoute()
    refreshCustomTabBar()
  }

  const localeOptions = SUPPORTED_LOCALES.map((code) => ({
    value: code,
    label: LOCALE_DISPLAY_NAMES[code]
  }))

  return {
    localeOptions,
    setLocale,
    currentLocale: locale
  }
}
