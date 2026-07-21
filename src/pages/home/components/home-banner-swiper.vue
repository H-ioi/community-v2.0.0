<template>
  <view v-if="items.length > 0" class="home-banner">
    <swiper
      class="home-banner__swiper"
      :indicator-dots="items.length > 1"
      :autoplay="items.length > 1"
      :interval="3000"
      circular
      indicator-color="rgba(255, 255, 255, 0.6)"
      indicator-active-color="#2A3F54">
      <swiper-item v-for="item in items" :key="`${item.type}-${item.id}`">
        <image
          class="home-banner__image motion-pressable"
          :src="item.image"
          mode="aspectFill"
          @tap="handleBannerTap(item)" />
      </swiper-item>
    </swiper>
  </view>
</template>

<script setup lang="ts">
import type { HomeBannerSlide } from '@/types/modules/home'
import { navigateToHomeArticle } from '@/composables/use-home-article-nav'
import { authNavigate } from '@/utils/auth-router'

defineProps<{
  items: HomeBannerSlide[]
}>()

/** 对齐旧 `goArticle`：外链走 web-view，站内富文本走 document 页。 */
function handleArticleTap(article: Record<string, unknown>) {
  navigateToHomeArticle({
    id: String(article.id ?? ''),
    wechat_url: String(article.wechat_url ?? article.wechatUrl ?? '')
  })
}

function handleBannerTap(item: HomeBannerSlide) {
  if (item.type === 'activities') {
    authNavigate({
      url: '/pages/activity/detail',
      query: { id: String(item.id), share: 0 }
    })
    return
  }
  if (item.type === 'articles') {
    handleArticleTap(item.articleData ?? { id: item.id })
  }
}
</script>

<style scoped lang="scss">
.home-banner {
  padding: 0 30rpx 20rpx;

  &__swiper {
    height: 288rpx;
    overflow: hidden;
    border-radius: 20rpx;
  }

  &__image {
    display: block;
    width: 100%;
    height: 288rpx;
    border-radius: 20rpx;
  }
}
</style>
