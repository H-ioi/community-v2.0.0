<template>
  <view class="home-feed-event motion-pressable" @tap="emit('tap', item)">
    <image
      class="home-feed-event__image"
      :src="item.mainImage || defaultMainImage"
      mode="widthFix" />
    <view class="home-feed-event__title-bg">
      <text class="home-feed-event__title">{{ title }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import type { HomeArticleDisplay } from '@/types/modules/home'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps<{
  item: HomeArticleDisplay
  defaultMainImage: string
}>()

const emit = defineEmits<{
  tap: [item: HomeArticleDisplay]
}>()

const { locale } = useI18n()

const title = computed(() => (locale.value === 'zh-CN' ? props.item.cnTitle : props.item.enTitle))
</script>

<style scoped lang="scss">
.home-feed-event {
  position: relative;
  margin-bottom: 20rpx;
  overflow: hidden;
  border-radius: 12rpx;

  &__image {
    display: block;
    width: 100%;
  }

  &__title-bg {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    padding: 20rpx;
    background: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.65) 100%);
  }

  &__title {
    display: -webkit-box;
    overflow: hidden;
    font-size: 28rpx;
    font-weight: 600;
    line-height: 40rpx;
    color: #fff;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }
}
</style>
