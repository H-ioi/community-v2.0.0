<template>
  <view class="home-vote-two">
    <view class="home-vote-two__left motion-pressable" @tap="emitVote(leftOption.id)">
      <text class="home-vote-two__percent">{{ leftPercentLabel }}%</text>
      <text class="home-vote-two__label">{{ leftLabel }}</text>
      <text class="home-vote-two__bar home-vote-two__bar--left" :style="leftBarStyle" />
      <text class="home-vote-two__triangle home-vote-two__triangle--left" />
    </view>
    <view class="home-vote-two__right motion-pressable" @tap="emitVote(rightOption.id)">
      <text class="home-vote-two__triangle home-vote-two__triangle--right" />
      <text class="home-vote-two__bar home-vote-two__bar--right" :style="rightBarStyle" />
      <text class="home-vote-two__percent home-vote-two__percent--right">
        {{ rightPercentLabel }}%
      </text>
      <text class="home-vote-two__label home-vote-two__label--right">{{ rightLabel }}</text>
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

const leftOption = computed(() => props.options[0])
const rightOption = computed(() => props.options[1])

const leftLabel = computed(() =>
  locale.value === 'zh-CN' ? leftOption.value.cn_title : leftOption.value.en_title
)
const rightLabel = computed(() =>
  locale.value === 'zh-CN' ? rightOption.value.cn_title : rightOption.value.en_title
)

const barPercents = computed(() => {
  const leftCount = leftOption.value.total_vote_count
  const rightCount = rightOption.value.total_vote_count
  const sum = leftCount + rightCount
  if (sum === 0) {
    return { leftShow: 0, rightShow: 0, leftBar: 50, rightBar: 50 }
  }
  // 一侧零票时展示百分比为 0/100，但条宽保留最小占比以免完全消失
  if (leftCount === 0 && rightCount !== 0) {
    return { leftShow: 0, rightShow: 100, leftBar: 20, rightBar: 80 }
  }
  if (rightCount === 0 && leftCount !== 0) {
    return { leftShow: 100, rightShow: 0, leftBar: 80, rightBar: 20 }
  }
  const leftShow = Math.round((leftCount / sum) * 100)
  return { leftShow, rightShow: 100 - leftShow, leftBar: leftShow, rightBar: 100 - leftShow }
})

const leftPercentLabel = computed(() => barPercents.value.leftShow)
const rightPercentLabel = computed(() => barPercents.value.rightShow)
const leftBarStyle = computed(() => ({ width: `${Math.max(barPercents.value.leftBar - 3, 0)}%` }))
const rightBarStyle = computed(() => ({ width: `${Math.max(barPercents.value.rightBar - 3, 0)}%` }))

function emitVote(optionId: string) {
  emit('vote', { topicid: props.topicId, optionid: optionId })
}
</script>

<style scoped lang="scss">
.home-vote-two {
  position: relative;
  width: 100%;
  height: 120rpx;
  margin: 20rpx 0;
  white-space: nowrap;

  &__left,
  &__right {
    position: relative;
    display: inline-block;
    width: 50%;
    height: 120rpx;
    vertical-align: top;
  }

  &__bar {
    display: inline-block;
    height: 120rpx;
    margin: 0;
    padding: 0;
    vertical-align: top;

    &--left {
      background-color: #57b6ff;
      border-top-left-radius: 14rpx;
      border-bottom-left-radius: 14rpx;
    }

    &--right {
      background-color: #fe8181;
      border-top-right-radius: 14rpx;
      border-bottom-right-radius: 14rpx;
    }
  }

  &__triangle {
    display: inline-block;
    width: 0;
    height: 0;
    margin: 0;
    padding: 0;
    vertical-align: top;

    &--left {
      border-top: 120rpx solid #57b6ff;
      border-right: 20rpx solid transparent;
    }

    &--right {
      border-bottom: 120rpx solid #fe8181;
      border-left: 20rpx solid transparent;
    }
  }

  &__percent,
  &__label {
    position: absolute;
    z-index: 1;
    color: #fff;
    font-weight: 500;
  }

  &__percent {
    top: 20rpx;
    left: 50rpx;
    font-size: 34rpx;
    line-height: 48rpx;

    &--right {
      right: 50rpx;
      left: auto;
    }
  }

  &__label {
    top: 60rpx;
    left: 50rpx;
    font-size: 24rpx;
    font-weight: 400;
    line-height: 33rpx;

    &--right {
      right: 50rpx;
      left: auto;
    }
  }
}
</style>
