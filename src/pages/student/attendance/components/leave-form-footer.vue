<template>
  <view class="leave-form-footer">
    <button
      class="leave-form-footer__submit motion-pressable"
      :loading="submitting"
      :disabled="submitting"
      @tap="emit('submit')">
      {{ t('attendance.confirmSubmit') }}
    </button>
  </view>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'

defineProps<{
  submitting: boolean
}>()

const emit = defineEmits<{
  submit: []
}>()

const { t } = useI18n()
</script>

<style scoped lang="scss">
.leave-form-footer {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 10;
  padding: 32rpx;
  padding-bottom: calc(32rpx + env(safe-area-inset-bottom));
  background: #fff;
  box-shadow: 0 -4rpx 20rpx rgba(0, 0, 0, 0.03);
  box-sizing: border-box;

  &__submit {
    height: 88rpx;
    font-size: 32rpx;
    font-weight: 500;
    line-height: 88rpx;
    color: #fff;
    background: #2a3f54;
    border-radius: 999rpx;

    &[disabled] {
      opacity: 0.6;
    }
  }
}
</style>
