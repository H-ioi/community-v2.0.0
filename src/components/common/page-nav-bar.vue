<template>
  <view
    v-if="!hidden"
    class="page-nav-bar"
    :style="{ '--page-nav-bar-height': `${navTotalHeight}px` }">
    <view
      v-if="fixed"
      class="page-nav-bar__placeholder"
      :style="{ height: `${navTotalHeight}px` }" />
    <view
      class="page-nav-bar__bar"
      :class="[`page-nav-bar__bar--${variant}`, { 'page-nav-bar__bar--fixed': fixed }]">
      <view class="page-nav-bar__status" :style="{ height: `${statusBarHeight}px` }" />
      <view
        class="page-nav-bar__content"
        :style="{
          height: `${navBarHeight}px`,
          paddingBottom: `${navContentPaddingBottom}px`
        }">
        <view class="page-nav-bar__side page-nav-bar__side--left">
          <slot name="left">
            <view v-if="showBack" class="page-nav-bar__back motion-pressable" @tap="handleBack">
              <app-icon icon="back" :color="backIconColor" size="50rpx" />
            </view>
          </slot>
        </view>
        <view class="page-nav-bar__title-wrap">
          <slot name="title">
            <text class="page-nav-bar__title">{{ displayTitle }}</text>
          </slot>
        </view>
        <view class="page-nav-bar__side page-nav-bar__side--right">
          <slot name="right" />
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { usePageNavMetrics } from '@/components/common/use-page-nav-metrics'
import AppIcon from '@/components/common/app-icon.vue'
import { HOME_PAGE, authNavigateBack, authSwitchTab } from '@/utils/auth-router'
import { onShow } from '@dcloudio/uni-app'
import { computed, nextTick, onMounted, onUnmounted, ref, unref, type MaybeRef } from 'vue'
import { useI18n } from 'vue-i18n'

type NavVariant = 'dark' | 'light' | 'surface'

interface PageNavBarProps {
  title?: string
  titleKey?: MaybeRef<string>
  variant?: NavVariant
  showBack?: boolean
  /** 为 false 时仅 emit('back')，由父页处理跳转（避免与 @back 双跳） */
  autoBack?: boolean
  fixed?: boolean
  hidden?: boolean
}

declare function getCurrentPages(): Array<{ route?: string }>

const MINE_TAB_PAGE = '/pages/mine/index'

const props = withDefaults(defineProps<PageNavBarProps>(), {
  title: '',
  titleKey: '',
  variant: 'light',
  fixed: true,
  hidden: false,
  showBack: true,
  autoBack: true
})

const emit = defineEmits<{
  back: []
}>()

const { t, locale } = useI18n()
const { statusBarHeight, navBarHeight, navContentPaddingBottom, navTotalHeight } =
  usePageNavMetrics()

const pageStackDepth = ref(1)
const currentRoute = ref('')
const navRefreshKey = ref(0)

function syncNavState() {
  const pages = getCurrentPages()
  pageStackDepth.value = pages.length
  const current = pages[pages.length - 1]
  currentRoute.value = current?.route ? `/${current.route}` : ''
}

syncNavState()
function handleNavRefresh() {
  navRefreshKey.value += 1
  syncNavState()
}

onMounted(() => {
  syncNavState()
  void nextTick(syncNavState)
  uni.$on('page-nav-bar:refresh', handleNavRefresh)
})
onUnmounted(() => {
  uni.$off('page-nav-bar:refresh', handleNavRefresh)
})
onShow(syncNavState)

const displayTitle = computed(() => {
  void locale.value
  void navRefreshKey.value
  if (props.title) {
    return props.title
  }
  const titleKey = unref(props.titleKey)
  if (titleKey) {
    return String(t(titleKey))
  }
  return ''
})

const backIconColor = computed(() => {
  if (props.variant === 'dark') {
    return '#ffffff'
  }
  if (props.variant === 'surface') {
    return 'rgba(0,0,0,0.9)'
  }
  return '#111111'
})

// 栈深 >1 正常返回；根页（如 redirectTo 进入的报名成功页）回切对应 Tab
function handleBack() {
  emit('back')
  if (!props.autoBack) {
    return
  }
  if (pageStackDepth.value > 1) {
    authNavigateBack()
    return
  }
  if (currentRoute.value.startsWith('/pages/mine-sub/')) {
    authSwitchTab(MINE_TAB_PAGE)
    return
  }
  authSwitchTab(HOME_PAGE)
}
</script>

<style scoped lang="scss">
.page-nav-bar {
  &__bar {
    box-sizing: border-box;
    width: 100%;

    &--fixed {
      position: fixed;
      top: 0;
      right: 0;
      left: 0;
      z-index: 1000;
    }

    &--dark {
      background: #2a3f54;

      .page-nav-bar__title,
      .page-nav-bar__back {
        color: #fff;
      }
    }

    &--light {
      background: #fff;

      .page-nav-bar__title,
      .page-nav-bar__back {
        color: #111;
      }
    }

    &--surface {
      background: #f5f7fb;

      .page-nav-bar__title,
      .page-nav-bar__back {
        color: rgb(0 0 0 / 90%);
      }
    }
  }

  &__content {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    padding: 0 24rpx;
  }

  &__side {
    display: flex;
    flex: 1;
    align-items: center;
    min-width: 0;

    &--left {
      justify-content: flex-start;
    }

    &--right {
      justify-content: flex-end;
    }
  }

  &__title-wrap {
    display: flex;
    flex: 2;
    align-items: center;
    justify-content: center;
    min-width: 0;
  }

  &__title {
    overflow: hidden;
    font-size: 32rpx;
    font-weight: 500;
    line-height: 1.2;
    text-align: center;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__back {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 64rpx;
    height: 64rpx;
    margin-left: -12rpx;
  }
}
</style>
