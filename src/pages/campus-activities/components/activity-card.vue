<template>
  <view class="activity-card motion-pressable" @tap="emit('select', item)">
    <view class="activity-card__cover">
      <image class="activity-card__image" :src="coverUrl" mode="aspectFill" />
      <view
        v-if="statusText"
        class="activity-card__badge"
        :class="`activity-card__badge--${statusType}`">
        {{ statusText }}
      </view>
    </view>
    <view class="activity-card__info">
      <text class="activity-card__title">{{ displayTitle }}</text>
      <text v-if="displayDate" class="activity-card__meta">{{ displayDate }}</text>
      <text v-if="displayLocation" class="activity-card__meta activity-card__meta--location">
        {{ displayLocation }}
      </text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ACTIVITY_DEFAULT_COVER } from '@/utils/modules/activity-display'
import type { ActivityListItem, ActivityStatusBadge } from '@/types/modules/activity'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps<{
  item: ActivityListItem
}>()

const emit = defineEmits<{
  select: [item: ActivityListItem]
}>()

const { t, locale } = useI18n()

const coverUrl = computed(() => props.item.imageUrl || ACTIVITY_DEFAULT_COVER)

const displayTitle = computed(() => {
  const cnName = props.item.activityCnName || ''
  const enName = props.item.activityEnName || cnName
  return locale.value === 'zh-CN' ? cnName || enName : enName || cnName
})

const displayLocation = computed(() => {
  const cnAddress = props.item.addressCn || ''
  const enAddress = props.item.addressEn || cnAddress
  return locale.value === 'zh-CN' ? cnAddress || enAddress : enAddress || cnAddress
})

const displayDate = computed(() => {
  const rawValue = props.item.activityStartTime
  if (!rawValue) {
    return ''
  }
  return String(rawValue).split(' ')[0].replace(/-/g, '.')
})

const statusType = computed<ActivityStatusBadge>(() => {
  const numericStatus = Number(props.item.status)
  // 列表 status：1 报名中、2 已发布/进行中、3 已结束
  if (numericStatus === 3) {
    return 'ended'
  }
  if (numericStatus === 2) {
    return 'ongoing'
  }
  if (numericStatus === 1) {
    return 'registering'
  }
  return ''
})

const statusText = computed(() => {
  const miniCn = props.item.miniProgramStatusCn || props.item.mini_program_status_cn || ''
  const miniEn = props.item.miniProgramStatusEn || props.item.mini_program_status_en || ''
  const miniText = locale.value === 'zh-CN' ? miniCn || miniEn : miniEn || miniCn
  // 优先展示后端定制的小程序状态文案，无则回退本地枚举翻译
  if (miniText) {
    return miniText
  }
  if (statusType.value === 'ended') {
    return t('activity.stateEnded')
  }
  if (statusType.value === 'ongoing') {
    return t('activity.statePublished')
  }
  if (statusType.value === 'registering') {
    return t('activity.stateRegistering')
  }
  return ''
})
</script>

<style scoped lang="scss">
.activity-card {
  display: flex;
  align-items: flex-start;
  box-sizing: border-box;
  padding: 20rpx;
  margin: 0 30rpx 24rpx;
  background: #fff;
  border-radius: 24rpx;

  &__cover {
    position: relative;
    flex-shrink: 0;
    width: 232rpx;
    height: 148rpx;
    overflow: hidden;
    border-radius: 16rpx;
  }

  &__image {
    display: block;
    width: 100%;
    height: 100%;
  }

  &__badge {
    position: absolute;
    top: 10rpx;
    left: 0;
    z-index: 1;
    padding: 4rpx 10rpx;
    font-size: 20rpx;
    line-height: 28rpx;
    color: #fff;
    border-radius: 8rpx;

    &--ended {
      background: rgb(118 127 143 / 90%);
    }

    &--ongoing {
      background: rgb(31 41 55 / 85%);
    }

    &--registering {
      background: rgb(216 162 111 / 92%);
    }
  }

  &__info {
    flex: 1;
    min-width: 0;
    margin-left: 20rpx;
    padding-top: 2rpx;
  }

  &__title {
    display: -webkit-box;
    overflow: hidden;
    font-size: 30rpx;
    font-weight: 500;
    line-height: 42rpx;
    color: rgb(0 0 0 / 85%);
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  &__meta {
    display: block;
    margin-top: 12rpx;
    font-size: 24rpx;
    line-height: 34rpx;
    color: #999;

    &--location {
      margin-top: 4rpx;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
}
</style>
