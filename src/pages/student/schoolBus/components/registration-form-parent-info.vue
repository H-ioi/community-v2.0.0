<template>
  <view class="school-bus-reg-form__card">
    <view class="school-bus-reg-form__card-head">
      <text class="school-bus-reg-form__section-title">
        {{ t('schoolBus.pickupGuardian') }}
      </text>
      <text class="school-bus-reg-form__add motion-pressable" @tap="emit('add')">
        + {{ t('schoolBus.add') }}
      </text>
    </view>
    <view class="school-bus-reg-form__section-body">
      <parent-form
        v-for="(item, index) in parents"
        :key="`parent-${index}`"
        embedded
        :item="item"
        :index="index"
        @update="(field, value) => emit('update', index, field, value)"
        @remove="emit('remove', index)" />
    </view>
  </view>
</template>

<script setup lang="ts">
import type { SchoolBusOrderParentInfo } from '@/types/modules/school-bus'
import { useI18n } from 'vue-i18n'
import ParentForm from './parent-form.vue'

defineProps<{
  parents: SchoolBusOrderParentInfo[]
}>()

const emit = defineEmits<{
  add: []
  update: [index: number, field: keyof SchoolBusOrderParentInfo, value: string]
  remove: [index: number]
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

  &__card-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 0;
  }

  &__section-title {
    position: relative;
    display: block;
    margin: 0;
    padding-left: 32rpx;
    font-size: 32rpx;
    font-weight: 700;
    color: #1f2937;
    line-height: 48rpx;

    &::before {
      position: absolute;
      top: 8rpx;
      bottom: 8rpx;
      left: 0;
      width: 8rpx;
      content: '';
      background: #d3ac85;
      border-radius: 4rpx;
    }
  }

  &__section-body {
    padding-top: 32rpx;
  }

  &__add {
    font-size: 28rpx;
    font-weight: 500;
    color: #d3ac85;
  }
}
</style>
