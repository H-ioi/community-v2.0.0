<template>
  <view v-for="(line, lineIndex) in lines" :key="line.id" class="school-bus-reg-form__card">
    <view class="school-bus-reg-form__card-head">
      <text class="school-bus-reg-form__section-title">{{ t('schoolBus.routes') }}</text>
      <text
        v-if="lineIndex === 1"
        class="school-bus-reg-form__del motion-pressable"
        @tap="emit('removeSecondLine')">
        {{ t('schoolBus.delete') }}
      </text>
    </view>

    <view class="school-bus-reg-form__section-body">
      <view class="school-bus-reg-form__picker" @tap="emit('openLinePicker', lineIndex)">
        <text class="school-bus-reg-form__picker-label">
          {{ t('schoolBus.routeLabel') }}
        </text>
        <text
          class="school-bus-reg-form__picker-value"
          :class="{ 'school-bus-reg-form__picker-value--placeholder': !line.lineName }">
          {{ line.lineName || t('schoolBus.pleaseSelect') }}
        </text>
        <view class="school-bus-reg-form__arrow">
          <app-icon icon="right-copy" color="#B8BDC7" size="32rpx" />
        </view>
      </view>

      <view class="school-bus-reg-form__picker" @tap="emit('openFrequencyPicker', lineIndex)">
        <text class="school-bus-reg-form__picker-label">
          {{ t('schoolBus.frequencyLabel') }}
        </text>
        <text
          class="school-bus-reg-form__picker-value"
          :class="{ 'school-bus-reg-form__picker-value--placeholder': !line.lineTypeName }">
          {{ line.lineTypeName || t('schoolBus.pleaseSelect') }}
        </text>
        <view class="school-bus-reg-form__arrow">
          <app-icon icon="right-copy" color="#B8BDC7" size="32rpx" />
        </view>
      </view>

      <view class="school-bus-reg-form__picker" @tap="emit('openWeekPicker', lineIndex)">
        <text class="school-bus-reg-form__picker-label">
          {{ t('schoolBus.travelWeek') }}
        </text>
        <text
          class="school-bus-reg-form__picker-value"
          :class="{
            'school-bus-reg-form__picker-value--placeholder': !formatWeekDisplay(lineIndex)
          }">
          {{ formatWeekDisplay(lineIndex) || t('schoolBus.pleaseSelect') }}
        </text>
        <view v-if="line.lineType === '2'" class="school-bus-reg-form__arrow">
          <app-icon icon="right-copy" color="#B8BDC7" size="32rpx" />
        </view>
      </view>

      <view class="school-bus-reg-form__picker" @tap="emit('openStationPicker', lineIndex)">
        <text class="school-bus-reg-form__picker-label">
          {{ t('schoolBus.stationLabel') }}
        </text>
        <text
          class="school-bus-reg-form__picker-value"
          :class="{ 'school-bus-reg-form__picker-value--placeholder': !line.stationName }">
          {{ line.stationName || t('schoolBus.pleaseSelect') }}
        </text>
        <view class="school-bus-reg-form__arrow">
          <app-icon icon="right-copy" color="#B8BDC7" size="32rpx" />
        </view>
      </view>

      <view v-if="frequencyHint(line.lineType)" class="school-bus-reg-form__freq-hint">
        {{ frequencyHint(line.lineType) }}
      </view>
    </view>
  </view>

  <view class="school-bus-reg-form__card">
    <text class="school-bus-reg-form__section-title">
      {{ t('schoolBus.pickupMethod') }}
    </text>
    <view class="school-bus-reg-form__section-body">
      <view class="school-bus-reg-form__picker" @tap="emit('openPickupMethodPicker')">
        <text class="school-bus-reg-form__picker-label">
          {{ t('schoolBus.pickupMethod') }}
        </text>
        <text
          class="school-bus-reg-form__picker-value"
          :class="{
            'school-bus-reg-form__picker-value--placeholder': pickupMethodIndex < 0
          }">
          {{ pickupMethodDisplay || t('schoolBus.selectPickupMethod') }}
        </text>
        <view class="school-bus-reg-form__arrow">
          <app-icon icon="right-copy" color="#B8BDC7" size="32rpx" />
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import AppIcon from '@/components/common/app-icon.vue'
import type { SchoolBusFormLineDraft } from '../order-line-merge'
import { useI18n } from 'vue-i18n'

defineProps<{
  lines: SchoolBusFormLineDraft[]
  pickupMethodDisplay: string
  pickupMethodIndex: number
  formatWeekDisplay: (lineIndex: number) => string
  frequencyHint: (lineType: string | null) => string
}>()

const emit = defineEmits<{
  openLinePicker: [lineIndex: number]
  openFrequencyPicker: [lineIndex: number]
  openWeekPicker: [lineIndex: number]
  openStationPicker: [lineIndex: number]
  removeSecondLine: []
  openPickupMethodPicker: []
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

  &__del {
    font-size: 26rpx;
    color: #ff4d4f;
  }

  &__picker {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 40rpx;
    margin-bottom: 32rpx;

    &:last-child {
      margin-bottom: 0;
    }
  }

  &__picker-label {
    flex-shrink: 0;
    margin-right: 16rpx;
    font-size: 28rpx;
    color: #9ca3af;
    line-height: 40rpx;
  }

  &__picker-value {
    flex: 1;
    font-size: 28rpx;
    font-weight: 500;
    color: #1f2937;
    line-height: 40rpx;
    text-align: right;

    &--placeholder {
      font-weight: 400;
      color: #9ca3af;
    }
  }

  &__arrow {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    margin-left: 8rpx;
  }

  &__freq-hint {
    margin-top: 32rpx;
    padding: 24rpx;
    font-size: 24rpx;
    font-weight: 400;
    color: #f97316;
    line-height: 34rpx;
    background: #fff7ed;
    border-radius: 16rpx;
    box-sizing: border-box;
  }
}
</style>
