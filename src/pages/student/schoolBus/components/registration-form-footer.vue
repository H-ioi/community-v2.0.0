<template>
  <view class="school-bus-reg-form__footer">
    <view class="school-bus-reg-form__footer-inner">
      <view class="school-bus-reg-form__total-wrap">
        <text class="school-bus-reg-form__total-label">{{ estimatedTotalLabel }}</text>
        <view class="school-bus-reg-form__total-row">
          <text class="school-bus-reg-form__total-prefix">{{ t('schoolBus.total') }}:</text>
          <text class="school-bus-reg-form__total-amount">
            {{ hasFilledLine && amountDue != null ? `${amountDue}${t('schoolBus.rmb')}` : '--' }}
          </text>
        </view>
      </view>
      <button
        class="school-bus-reg-form__submit"
        :class="{ 'school-bus-reg-form__submit--active': canSubmit }"
        :disabled="!canSubmit || submitting"
        :loading="submitting"
        @tap="emit('submit')">
        {{ formType === 'edit' ? t('schoolBus.saveChanges') : t('schoolBus.submitConfirm') }}
      </button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'

defineProps<{
  estimatedTotalLabel: string
  amountDue: number | null
  hasFilledLine: boolean
  canSubmit: boolean
  submitting: boolean
  formType: 'add' | 'edit'
}>()

const emit = defineEmits<{
  submit: []
}>()

const { t } = useI18n()
</script>

<style scoped lang="scss">
.school-bus-reg-form {
  &__footer {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 999;
    background: #fff;
    border-top: 1rpx solid #f9fafb;
  }

  &__footer-inner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 32rpx;
    padding: 32rpx 32rpx calc(32rpx + env(safe-area-inset-bottom));
  }

  &__total-wrap {
    display: flex;
    flex-direction: column;
    gap: 4rpx;
  }

  &__total-label {
    font-size: 24rpx;
    color: #9ca3af;
    line-height: 32rpx;
  }

  &__total-row {
    display: flex;
    align-items: baseline;
    gap: 8rpx;
  }

  &__total-prefix {
    font-size: 36rpx;
    font-weight: 700;
    color: #1f2937;
    line-height: 48rpx;
  }

  &__total-amount {
    font-size: 40rpx;
    font-weight: 800;
    color: #d3ac85;
    line-height: 56rpx;
  }

  &__submit {
    flex: 1;
    max-width: 360rpx;
    margin: 0;
    padding: 0 32rpx;
    font-weight: 700;
    line-height: 96rpx;
    color: #9ca3af;
    background: #f3f4f6;

    height: 88rpx;
    font-size: 32rpx;
    line-height: 88rpx;
    text-align: center;
    border-radius: 10rpx;

    &--active {
      color: #fff;
      background: #2a3f54;
      box-shadow: 0 8rpx 24rpx rgba(16, 185, 129, 0.25);
    }

    &::after {
      border: none;
    }
  }
}
</style>
