<template>
  <view class="activity-order-ticket-hero">
    <view class="activity-order-ticket-hero__title">{{ title }}</view>
    <view class="activity-order-ticket-hero__divider" />
    <view class="activity-order-ticket-hero__meta">{{ dateRange }}</view>
    <view
      v-if="location"
      class="activity-order-ticket-hero__meta activity-order-ticket-hero__meta--location">
      {{ location }}
    </view>

    <view class="activity-order-ticket-hero__bottom">
      <view class="activity-order-ticket-hero__price">
        <text v-if="unitPrice !== 0" class="activity-order-ticket-hero__price-icon">¥</text>
        <text>{{ unitPriceLabel }}</text>
      </view>
      <view class="activity-order-ticket-hero__stepper">
        <view
          class="activity-order-ticket-hero__stepper-btn"
          :class="{
            'activity-order-ticket-hero__stepper-btn--disabled': fieldsDisabled || person <= 1
          }"
          @tap="emit('decrease')">
          -
        </view>
        <text class="activity-order-ticket-hero__stepper-value">{{ person }}</text>
        <view
          class="activity-order-ticket-hero__stepper-btn"
          :class="{ 'activity-order-ticket-hero__stepper-btn--disabled': fieldsDisabled }"
          @tap="emit('increase')">
          +
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
defineProps<{
  title: string
  dateRange: string
  location: string
  unitPrice: number
  unitPriceLabel: string
  person: number
  fieldsDisabled: boolean
}>()

const emit = defineEmits<{
  decrease: []
  increase: []
}>()
</script>

<style scoped lang="scss">
.activity-order-ticket-hero {
  flex-shrink: 0;
  padding: 6rpx 40rpx 34rpx;
  color: #fff;
  background: #30445b;

  &__title {
    font-size: 36rpx;
    font-weight: 500;
    line-height: 54rpx;
  }

  &__divider {
    width: 100%;
    height: 1rpx;
    margin: 20rpx 0 18rpx;
    background: rgb(255 255 255 / 12%);
  }

  &__meta {
    display: block;
    font-size: 26rpx;
    line-height: 38rpx;
    color: rgb(255 255 255 / 72%);

    &--location {
      margin-top: 10rpx;
    }
  }

  &__bottom {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 24rpx;
  }

  &__price {
    display: flex;
    gap: 4rpx;
    align-items: flex-end;
    font-size: 32rpx;
    font-weight: 600;
    line-height: 1;
    color: #e4b27d;
  }

  &__price-icon {
    font-size: 28rpx;
    font-weight: 400;
  }

  &__stepper {
    display: flex;
    gap: 16rpx;
    align-items: center;
  }

  &__stepper-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40rpx;
    height: 40rpx;
    font-size: 28rpx;
    line-height: 1;
    color: #fff;
    background: rgb(255 255 255 / 16%);
    border-radius: 8rpx;

    &--disabled {
      opacity: 0.42;
    }
  }

  &__stepper-value {
    min-width: 20rpx;
    font-size: 30rpx;
    color: #fff;
    text-align: center;
  }
}
</style>
