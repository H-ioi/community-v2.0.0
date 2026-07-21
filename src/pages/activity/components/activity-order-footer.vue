<template>
  <view class="activity-order-footer">
    <view class="activity-order-footer__total">
      <text class="activity-order-footer__label">{{ t('activity.total') }}:</text>
      <view class="activity-order-footer__amount">
        <text v-if="totalPrice !== 0" class="activity-order-footer__currency">¥</text>
        <text>{{ totalPriceLabel }}</text>
      </view>
    </view>
    <view
      class="activity-order-footer__btn motion-pressable"
      :class="{ 'activity-order-footer__btn--disabled': disabled || submitting }"
      @tap="emit('submit')">
      {{ buttonText }}
    </view>
  </view>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'

defineProps<{
  totalPrice: number
  totalPriceLabel: string
  buttonText: string
  disabled: boolean
  submitting: boolean
}>()

const emit = defineEmits<{
  submit: []
}>()

const { t } = useI18n()
</script>

<style scoped lang="scss">
.activity-order-footer {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 20;
  display: flex;
  flex-shrink: 0;
  gap: 24rpx;
  align-items: center;
  padding: 18rpx 24rpx calc(env(safe-area-inset-bottom) + 18rpx);
  background: #fff;
  box-shadow: 0 -4rpx 14rpx rgb(0 0 0 / 6%);

  &__total {
    display: flex;
    flex: 1;
    align-items: center;
    font-size: 30rpx;
    color: #333;
  }

  &__label {
    font-size: 32rpx;
    font-weight: 400;
  }

  &__amount {
    display: flex;
    gap: 4rpx;
    align-items: flex-end;
    margin-left: 6rpx;
    font-size: 40rpx;
    font-weight: 600;
    color: #d4ab85;
  }

  &__currency {
    font-size: 32rpx;
    font-weight: 400;
  }

  &__btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 340rpx;
    height: 76rpx;
    font-size: 30rpx;
    font-weight: 500;
    color: #fff;
    background: #355272;
    border-radius: 38rpx;

    &--disabled {
      color: #fff;
      pointer-events: none;
      background: #c8c8c8;
    }
  }
}
</style>
