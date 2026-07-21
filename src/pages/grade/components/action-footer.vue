<template>
  <view class="action-footer">
    <button
      v-if="secondaryText"
      class="action-footer__button action-footer__button--secondary motion-pressable"
      :disabled="disabled || loading"
      @click="$emit('secondary')">
      {{ secondaryText }}
    </button>
    <button
      class="action-footer__button action-footer__button--primary motion-pressable"
      :disabled="disabled"
      :loading="loading"
      @click="$emit('primary')">
      {{ primaryText }}
    </button>
  </view>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    primaryText: string
    secondaryText?: string
    loading?: boolean
    disabled?: boolean
  }>(),
  {
    secondaryText: '',
    loading: false,
    disabled: false
  }
)

defineEmits<{
  primary: []
  secondary: []
}>()
</script>

<style scoped lang="scss">
.action-footer {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 20;
  display: flex;
  gap: 16rpx;
  padding: 20rpx 24rpx calc(20rpx + env(safe-area-inset-bottom));
  background: #fff;
  box-shadow: 0 -4rpx 16rpx rgba(15, 23, 42, 0.08);

  &__button {
    flex: 1;
    margin: 0;
    font-size: 30rpx;
    border-radius: 999rpx;

    &--primary {
      color: #fff;
      background: #1677ff;
    }

    &--secondary {
      color: #1677ff;
      background: #eef5ff;
    }
  }
}
</style>
