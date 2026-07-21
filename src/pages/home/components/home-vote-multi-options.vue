<template>
  <view class="home-vote-multi">
    <view
      v-for="item in rows"
      :key="item.id"
      class="home-vote-multi__row motion-pressable"
      @tap="emit('vote', { topicid: topicId, optionid: item.id })">
      <view
        class="home-vote-multi__label"
        :class="{ 'home-vote-multi__label--muted': item.percent === 0 }">
        {{ item.label }}
      </view>
      <view class="home-vote-multi__count">{{ item.num }}</view>
      <view class="home-vote-multi__bar" :style="{ width: `${item.percent}%` }" />
    </view>
  </view>
</template>

<script setup lang="ts">
import type { VoteOption } from '@/types/modules/content'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps<{
  topicId: string
  options: VoteOption[]
}>()

const emit = defineEmits<{
  vote: [payload: { topicid: string; optionid: string }]
}>()

const { locale } = useI18n()

const rows = computed(() => {
  const mapped = props.options.map((option) => ({
    id: option.id,
    label: locale.value === 'zh-CN' ? option.cn_title : option.en_title,
    num: option.total_vote_count
  }))
  let maxValue = 0
  mapped.forEach((item) => {
    if (item.num > maxValue) {
      maxValue = item.num
    }
  })
  // 最高票 ×1.5 作为满宽基准，避免最高项条撑满 100%
  maxValue *= 1.5
  return mapped.map((item) => ({
    ...item,
    percent: item.num === 0 || maxValue === 0 ? 0 : Math.floor((item.num / maxValue) * 100)
  }))
})
</script>

<style scoped lang="scss">
.home-vote-multi {
  width: 100%;
  margin: 20rpx 0;
  padding: 0;
  background-color: #fff;
  border-radius: 20rpx;
  box-sizing: border-box;

  &__row {
    position: relative;
    margin: 10rpx 0;
    padding: 5rpx;
    border: 1rpx solid #90b6dc;
    border-radius: 10rpx;
    overflow: hidden;
  }

  &__bar {
    height: 58rpx;
    padding: 10rpx;
    background-color: #90b6dc;
    border-radius: 10rpx;
    box-sizing: border-box;
  }

  &__label,
  &__count {
    position: absolute;
    z-index: 1;
    padding-top: 10rpx;
    font-size: 28rpx;
  }

  &__label {
    left: 50rpx;
    color: #2a3f54;

    &--muted {
      color: #999;
    }
  }

  &__count {
    right: 50rpx;
    color: #676767;
  }
}
</style>
