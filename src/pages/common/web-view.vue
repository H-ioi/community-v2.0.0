<template>
  <view class="web-view-page">
    <page-nav-bar title-key="nav.webViewTitle" variant="light" />

    <empty-state
      v-if="!pageUrl"
      :title="t('home.loadError')"
      :description="t('home.webViewNoUrl')" />

    <web-view v-else class="web-view-page__frame" :src="pageUrl" />
  </view>
</template>

<script setup lang="ts">
import EmptyState from '@/components/common/empty-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const pageUrl = ref('')

onLoad((query) => {
  const rawUrl = typeof query?.url === 'string' ? query.url : ''
  if (!rawUrl) {
    return
  }
  // url 经路由 encodeURIComponent 传入；无白名单校验，依赖调用方（Banner/指引等）仅传可信外链
  try {
    pageUrl.value = decodeURIComponent(rawUrl)
  } catch {
    pageUrl.value = rawUrl
  }
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.webViewTitle') })
})
</script>

<style scoped lang="scss">
.web-view-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #fff;

  &__frame {
    flex: 1;
    width: 100%;
  }
}
</style>
