<template>
  <view v-if="formType === 'add' && !canApply && orderExist" class="school-bus-reg-form__blocked">
    <image class="school-bus-reg-form__blocked-image" :src="emptyListImageUrl" mode="widthFix" />
    <text class="school-bus-reg-form__blocked-title">
      {{ t('schoolBus.orderExistHint') }}
    </text>
    <view class="school-bus-reg-form__blocked-btn motion-pressable" @tap="emit('toHistory')">
      {{ viewApplicationHistoryLabel }}
    </view>
  </view>
  <view v-else-if="formType === 'add' && !canApply" class="school-bus-reg-form__card">
    <text class="school-bus-reg-form__hint">{{ applyBlockedHint }}</text>
  </view>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'

defineProps<{
  formType: 'add' | 'edit'
  canApply: boolean
  orderExist: boolean
  emptyListImageUrl: string
  viewApplicationHistoryLabel: string
  applyBlockedHint: string
}>()

const emit = defineEmits<{
  toHistory: []
}>()

const { t } = useI18n()
</script>

<style scoped lang="scss">
.school-bus-reg-form {
  &__card {
    padding: 40rpx;
    margin-bottom: 32rpx;
    background: #fff;
    border-radius: 32rpx;
    box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04);
  }

  &__hint {
    font-size: 28rpx;
    color: #666;
    line-height: 1.5;
  }

  &__blocked {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 80rpx 32rpx;
    text-align: center;
  }

  &__blocked-image {
    width: 320rpx;
    margin-bottom: 28rpx;
    opacity: 0.92;
  }

  &__blocked-title {
    font-size: 30rpx;
    font-weight: 500;
    color: #374151;
    line-height: 1.5;
  }

  &__blocked-btn {
    min-width: 280rpx;
    height: 72rpx;
    margin-top: 32rpx;
    padding: 0 32rpx;
    font-size: 28rpx;
    line-height: 72rpx;
    color: #fff;
    text-align: center;
    background: #2a3f54;
    border-radius: 10rpx;
    box-sizing: border-box;
  }
}
</style>
