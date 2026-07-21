<template>
  <view class="home-feed-article motion-pressable" @tap="emit('tap', item)">
    <view class="home-feed-article__cover">
      <image
        class="home-feed-article__image"
        :src="item.mainImage || defaultMainImage"
        mode="aspectFill" />
    </view>
    <view class="home-feed-article__info">
      <view class="home-feed-article__title">{{ title }}</view>
      <view>
        <view class="home-feed-article__date">{{ item.createdAt.substr(0, 10) }}</view>
        <view class="home-feed-article__from">{{ schoolName }}</view>
      </view>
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
const schoolName = computed(() =>
  locale.value === 'zh-CN' ? props.item.schoolNames : props.item.schoolEnNames
)
</script>

<style scoped lang="scss">
.home-feed-article {
  display: flex;
  align-items: stretch;
  padding: 25rpx 20rpx;
  margin-bottom: 30rpx;
  border-radius: 14rpx;
  background: #f7f7f7;

  &__cover {
    width: 168rpx;
    height: 168rpx;
    margin-right: 20rpx;
    overflow: hidden;
    border-radius: 6rpx;
  }

  &__image {
    width: 168rpx;
    height: 168rpx;
    border-radius: 6rpx;
  }

  &__info {
    display: flex;
    flex: 1;
    flex-direction: column;
    justify-content: space-between;
    height: 168rpx;
    text-align: left;
  }

  &__title {
    display: -webkit-box;
    overflow: hidden;
    font-size: 28rpx;
    line-height: 36rpx;
    color: #000;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  &__date {
    margin-top: 10rpx;
    font-size: 24rpx;
    color: #999;
  }

  &__from {
    display: inline-block;
    max-width: 80%;
    padding: 2rpx 10rpx;
    margin-top: 10rpx;
    overflow: hidden;
    font-size: 20rpx;
    color: #666;
    text-overflow: ellipsis;
    white-space: nowrap;
    background: #e8e8e8;
    border-radius: 4rpx;
  }
}
</style>
