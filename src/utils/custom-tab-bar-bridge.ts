/**
 * 刷新自定义 TabBar 选中态与文案。
 * 全端：`uni.$emit('custom-tab-bar:refresh')` 通知 `custom-tab-bar/index.vue`。
 * 微信小程序：框架挂载 `custom-tab-bar/index.vue`，经 `getTabBar()` 调 `refreshTabBar`。
 */
type TabBarPage = {
  getTabBar?: () => { refreshTabBar?: () => void } | undefined
}

export function refreshCustomTabBar() {
  uni.$emit('custom-tab-bar:refresh')

  // #ifdef MP-WEIXIN
  const pages = getCurrentPages()
  const page = pages[pages.length - 1] as TabBarPage | undefined
  page?.getTabBar?.()?.refreshTabBar?.()
  // #endif
}
