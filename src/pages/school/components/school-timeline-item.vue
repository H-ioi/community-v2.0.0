<template>
  <view class="school-timeline-item">
    <view class="school-timeline-item__icon" :style="{ background: typeColor }">
      {{ typeName }}
    </view>
    <view class="school-timeline-item__body">
      <text class="school-timeline-item__time">{{ displayTime }}</text>
      <rich-text class="school-timeline-item__content" :nodes="htmlContent" />
      <view v-if="item.images.length > 0" class="school-timeline-item__images">
        <image
          v-for="(image, index) in item.images"
          :key="`${item.id}-${index}`"
          class="school-timeline-item__image"
          :src="image.url"
          mode="aspectFill"
          @tap="previewImage(index)" />
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import type { SchoolMomentItem } from '@/types/modules/school'
import { sanitizeHtml } from '@/utils/sanitize-html'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps<{
  item: SchoolMomentItem
}>()

const { t } = useI18n()

const MOMENT_TYPE_COLORS: Record<number, string> = {
  1: '#A68FAB',
  2: '#EEB346',
  3: '#82B88F',
  4: '#EBB18C',
  5: '#D3AC85',
  6: '#F0B779'
}

const MOMENT_TYPE_KEYS: Record<number, string> = {
  1: 'school.momentClinic',
  2: 'school.momentBoarding',
  3: 'school.momentCatering',
  4: 'school.momentBrief',
  5: 'school.momentShop',
  6: 'school.momentActivity'
}

const typeColor = computed(() => MOMENT_TYPE_COLORS[props.item.type] || '#A68FAB')
const typeName = computed(() => {
  const key = MOMENT_TYPE_KEYS[props.item.type]
  return key ? t(key) : ''
})
const displayTime = computed(() => props.item.createdAt.replace('T', ' ').slice(0, 16))
const htmlContent = computed(() => sanitizeHtml(props.item.content).replace(/\n/g, '<br/>'))

function previewImage(index: number) {
  const urls = props.item.images.map((image) => image.url)
  uni.previewImage({
    current: urls[index],
    urls
  })
}
</script>

<style scoped lang="scss">
.school-timeline-item {
  display: flex;
  align-items: flex-start;
  margin-bottom: 20rpx;

  &__icon {
    flex-shrink: 0;
    width: 120rpx;
    height: 120rpx;
    margin-right: 30rpx;
    font-size: 24rpx;
    line-height: 120rpx;
    color: #fff;
    text-align: center;
    white-space: nowrap;
    border-radius: 20rpx;
  }

  &__body {
    flex: 1;
    min-width: 0;
  }

  &__time {
    font-size: 38rpx;
    color: #333;
  }

  &__content {
    display: block;
    width: 100%;
    margin: 6rpx 0;
    font-size: 28rpx;
    line-height: 1.5;
    color: #333;
    white-space: pre-wrap;
  }

  &__images {
    display: flex;
    flex-wrap: wrap;
    gap: 10rpx;
    margin-top: 10rpx;
  }

  &__image {
    width: 140rpx;
    height: 140rpx;
    border-radius: 20rpx;
  }
}
</style>
