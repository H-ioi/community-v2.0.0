import { getWindowMetrics } from '@/utils/modules/platform'
import { computed, onMounted, ref } from 'vue'

const DEFAULT_NAV_BAR_HEIGHT = 44
/** 对齐 old `usePageNavMetrics`：导航内容区相对胶囊额外底衬 */
const NAV_CONTENT_PADDING_BOTTOM = 10

/** 状态栏 + 导航内容区高度（对齐旧 PageNavBar / 胶囊） */
export function usePageNavMetrics() {
  const statusBarHeight = ref(0)
  const navBarHeight = ref(DEFAULT_NAV_BAR_HEIGHT)
  const navContentPaddingBottom = NAV_CONTENT_PADDING_BOTTOM

  onMounted(() => {
    statusBarHeight.value = getWindowMetrics().statusBarHeight

    // #ifdef MP-WEIXIN
    const menuButton = uni.getMenuButtonBoundingClientRect()
    if (menuButton?.height) {
      // 对齐 old：menuButton.bottom - statusBar + 底衬 10，避免对称公式偏矮
      navBarHeight.value = menuButton.bottom - statusBarHeight.value + NAV_CONTENT_PADDING_BOTTOM
    }
    // #endif
  })

  const navTotalHeight = computed(() => statusBarHeight.value + navBarHeight.value)

  return {
    statusBarHeight,
    navBarHeight,
    navContentPaddingBottom,
    navTotalHeight
  }
}
