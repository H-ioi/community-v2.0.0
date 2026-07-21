<template>
  <view class="page-skeleton">
    <view v-for="index in rows" :key="index" class="page-skeleton__row">
      <view class="page-skeleton__block page-skeleton__block--title motion-shimmer" />
      <view class="page-skeleton__block page-skeleton__block--line motion-shimmer" />
      <view
        class="page-skeleton__block page-skeleton__block--line page-skeleton__block--short motion-shimmer" />
    </view>
  </view>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    rows?: number
  }>(),
  {
    rows: 3
  }
)
</script>

<style scoped lang="scss">
.page-skeleton {
  padding: 24rpx;

  &__row {
    margin-bottom: 32rpx;
  }

  &__block {
    background: #e5e7eb;
    border-radius: 8rpx;

    &--title {
      width: 40%;
      height: 36rpx;
      margin-bottom: 20rpx;
    }

    &--line {
      width: 100%;
      height: 28rpx;
      margin-bottom: 16rpx;
    }

    &--short {
      width: 70%;
    }
  }
}
</style>
