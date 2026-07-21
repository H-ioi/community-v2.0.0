<template>
  <view class="custom-tab-bar">
    <view
      v-for="item in visibleTabItems"
      :key="item.path"
      class="custom-tab-bar__item motion-pressable"
      :class="{ 'custom-tab-bar__item--active': activePath === item.path }"
      @tap="handleSwitchTab(item)">
      <view class="custom-tab-bar__icon">
        <image
          class="custom-tab-bar__image motion-tab-icon"
          :class="{ 'motion-tab-icon--active': activePath === item.path }"
          :src="resolveTabIcon(item)"
          mode="aspectFit" />
        <view
          v-if="item.path === '/pages/school/index' && hasSchoolContentUnread"
          class="custom-tab-bar__dot motion-badge-pop" />
      </view>
      <text class="custom-tab-bar__label motion-label-transition">{{ t(item.labelKey) }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
/**
 * 自定义 TabBar（H5 页内 + 微信 `custom-tab-bar` 目录编译入口）。
 * 微信端须 `defineExpose(refreshTabBar)` 供 `getTabBar()`；禁用 `onBeforeUnmount`（MP vendor 未导出）。
 */
import { useUserStore } from '@/stores/modules/user'
import { setNavDirection, setRedirectPath } from '@/utils/storage'
import { getMediaUrl } from '@/utils/modules/media'
import { storeToRefs } from 'pinia'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

interface TabItem {
  path: string
  labelKey: string
  icon: string
  activeIcon: string
  /** 未登录点击先跳登录，登录后 redirect 回本 Tab */
  requireAuth?: boolean
  /** 仅在校 ISA 学生时展示（与 `canShowSchoolTab` 联动） */
  matchSchoolStudent?: boolean
}

declare function getCurrentPages(): Array<{ route?: string }>

const tabItems: TabItem[] = [
  {
    path: '/pages/home/index',
    labelKey: 'tab.home',
    icon: getMediaUrl('foot_home_off.png'),
    activeIcon: getMediaUrl('foot_home_on.png')
  },
  {
    path: '/pages/school/index',
    labelKey: 'tab.school',
    icon: getMediaUrl('foot_action_off.png'),
    activeIcon: getMediaUrl('foot_action_on.png'),
    matchSchoolStudent: true
  },
  {
    path: '/pages/campus-activities/index',
    labelKey: 'tab.campusActivities',
    icon: getMediaUrl('campus_activities_off.png'),
    activeIcon: getMediaUrl('campus_activities_on.png'),
    requireAuth: true
  },
  {
    path: '/pages/mine/index',
    labelKey: 'tab.mine',
    icon: getMediaUrl('foot_me_off.png'),
    activeIcon: getMediaUrl('foot_me_on.png')
  }
]

const { t } = useI18n()
const activePath = ref('/pages/home/index')
const userStore = useUserStore()
const { token, canShowSchoolTab, hasSchoolContentUnread } = storeToRefs(userStore)

const visibleTabItems = computed(() =>
  tabItems.filter((item) => !item.matchSchoolStudent || canShowSchoolTab.value)
)

/** 我的 Tab 仍用旧版 blue 图标资源；底栏背景保持白底不变 */
const isMineTabActive = computed(() => activePath.value === '/pages/mine/index')

function resolveTabIcon(item: TabItem) {
  const isActive = activePath.value === item.path
  if (!isMineTabActive.value) {
    return isActive ? item.activeIcon : item.icon
  }

  if (item.path === '/pages/home/index') {
    return getMediaUrl('foot_home_blue.png')
  }
  if (item.path === '/pages/school/index') {
    return getMediaUrl('foot_action_blue.png')
  }
  if (item.path === '/pages/mine/index') {
    return isActive ? getMediaUrl('foot_me_blue.png') : getMediaUrl('foot_me_blue_off.png')
  }
  return isActive ? item.activeIcon : item.icon
}

/** H5 在 tabBar.custom 时仍可能渲染原生底栏，须隐藏以免与页内 Vue 底栏叠层 */
function hideNativeTabBarOnH5() {
  // #ifdef H5
  uni.hideTabBar({ animation: false, fail: () => undefined })
  // #endif
}

function refreshTabBar() {
  hideNativeTabBarOnH5()

  const pages = getCurrentPages()
  const currentPage = pages[pages.length - 1]
  activePath.value = currentPage?.route ? `/${currentPage.route}` : '/pages/home/index'

  if (token.value && canShowSchoolTab.value) {
    void userStore.fetchSchoolContentUnread().catch(() => undefined)
  }
}

function handleSwitchTab(item: TabItem) {
  if (item.path === activePath.value) {
    return
  }

  if (item.requireAuth && !token.value) {
    setRedirectPath(item.path)
    setNavDirection('forward')
    uni.navigateTo({ url: `/pages/auth/login?redirect=${encodeURIComponent(item.path)}` })
    return
  }

  activePath.value = item.path
  uni.switchTab({
    url: item.path,
    fail: refreshTabBar
  })
}

onMounted(() => {
  refreshTabBar()
  uni.$on('custom-tab-bar:refresh', refreshTabBar)
})

onUnmounted(() => {
  uni.$off('custom-tab-bar:refresh', refreshTabBar)
})

defineExpose({
  refreshTabBar
})
</script>

<style scoped lang="scss">
.custom-tab-bar {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 999;
  display: flex;
  min-height: 100rpx;
  padding-bottom: constant(safe-area-inset-bottom);
  padding-bottom: env(safe-area-inset-bottom);
  background: #fff;
  box-shadow: 0 -4rpx 14rpx rgba(0, 0, 0, 0.1);

  &__item {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6rpx;
    color: #757575;
  }

  &__item--active {
    color: #a58f7e;
  }

  &__icon {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 48rpx;
    height: 48rpx;
  }

  &__image {
    width: 44rpx;
    height: 44rpx;
  }

  &__dot {
    position: absolute;
    top: -4rpx;
    right: -4rpx;
    width: 14rpx;
    height: 14rpx;
    background: #ff5b00;
    border-radius: 50%;
  }

  &__label {
    font-size: 22rpx;
    line-height: 1;
  }
}
</style>
