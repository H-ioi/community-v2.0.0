<template>
  <view class="profile-multi-choice">
    <text class="profile-multi-choice__label">{{ label }}</text>
    <view
      v-for="option in options"
      :key="String(option.id)"
      class="profile-multi-choice__row"
      @tap="toggle(option.id)">
      <view
        class="profile-multi-choice__box"
        :class="{ 'profile-multi-choice__box--checked': isSelected(option.id) }">
        <text class="profile-multi-choice__checkmark">✓</text>
      </view>
      <text class="profile-multi-choice__text">{{ option.label }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
export interface ProfileChoiceOption {
  id: number
  label: string
}

const props = defineProps<{
  label: string
  options: ProfileChoiceOption[]
  modelValue: number[]
}>()

const emit = defineEmits<{
  'update:modelValue': [value: number[]]
}>()

function isSelected(id: number) {
  return props.modelValue.includes(id)
}

function toggle(id: number) {
  const next = isSelected(id)
    ? props.modelValue.filter((item) => item !== id)
    : [...props.modelValue, id]
  emit('update:modelValue', next)
}
</script>

<style scoped lang="scss">
.profile-multi-choice {
  &__label {
    display: block;
    margin-bottom: 12rpx;
    font-size: 28rpx;
    color: #374151;
  }

  &__row {
    display: flex;
    align-items: flex-start;
    margin-bottom: 16rpx;
  }

  &__box {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 36rpx;
    height: 36rpx;
    margin-top: 4rpx;
    margin-right: 16rpx;
    background: #fff;
    border: 2rpx solid #d1d5db;
    border-radius: 8rpx;

    &--checked {
      background: #e9f4ff;
      border-color: #2a3f54;
    }
  }

  &__checkmark {
    font-size: 22rpx;
    line-height: 1;
    color: transparent;
  }

  &__box--checked &__checkmark {
    color: #2a3f54;
  }

  &__text {
    flex: 1;
    font-size: 28rpx;
    line-height: 1.5;
    color: #111827;
  }
}
</style>
