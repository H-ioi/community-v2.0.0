<template>
  <view v-if="visible" class="medication-picker-sheet__mask" @tap="emit('close')">
    <view class="medication-picker-sheet__sheet" @tap.stop>
      <view class="medication-picker-sheet__head">
        <text>{{ t('clinic.pleaseSelect') }}</text>
        <text @tap="emit('close')">×</text>
      </view>
      <picker-view
        class="medication-picker-sheet__picker-view"
        :value="[pickerIndex]"
        @change="emit('change', $event)">
        <picker-view-column>
          <view
            v-for="(option, index) in options"
            :key="`${option.value}-${index}`"
            class="medication-picker-sheet__picker-item">
            {{ option.text }}
          </view>
        </picker-view-column>
      </picker-view>
      <button class="medication-picker-sheet__confirm" @tap="emit('confirm')">
        {{ t('clinic.confirm') }}
      </button>
    </view>
  </view>
</template>

<script setup lang="ts">
import type { ClinicPickerColumn } from '@/types/modules/clinic'
import { useI18n } from 'vue-i18n'

defineProps<{
  visible: boolean
  options: ClinicPickerColumn[]
  pickerIndex: number
}>()

const emit = defineEmits<{
  close: []
  change: [event: { detail: { value: number[] } }]
  confirm: []
}>()

const { t } = useI18n()
</script>

<style scoped lang="scss">
.medication-picker-sheet {
  &__mask {
    position: fixed;
    inset: 0;
    z-index: 1000;
    display: flex;
    align-items: flex-end;
    background: rgba(0, 0, 0, 0.45);
  }

  &__sheet {
    width: 100%;
    padding-bottom: calc(24rpx + env(safe-area-inset-bottom));
    background: #fff;
    border-radius: 24rpx 24rpx 0 0;
  }

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 24rpx 32rpx;
    font-size: 32rpx;
    border-bottom: 1rpx solid #f3f4f6;
  }

  &__picker-view {
    height: 420rpx;
  }

  &__picker-item {
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 30rpx;
    color: #111;
  }

  &__confirm {
    width: calc(100% - 64rpx);
    height: 88rpx;
    margin: 16rpx 32rpx 0;
    font-size: 32rpx;
    line-height: 88rpx;
    color: #fff;
    background: #1a365d;
    border: none;
    border-radius: 16rpx;

    &::after {
      border: none;
    }
  }
}
</style>
