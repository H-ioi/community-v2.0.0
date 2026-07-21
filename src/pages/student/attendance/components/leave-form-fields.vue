<template>
  <view class="leave-form-fields">
    <view class="leave-form-fields__row">
      <text class="leave-form-fields__row-label">{{ t('attendance.typeOfLeave') }}</text>
      <picker
        mode="selector"
        :range="leaveTypeLabels"
        :value="leaveTypeIndex"
        @change="emit('leave-type-change', $event)">
        <view class="leave-form-fields__row-control">
          <text
            class="leave-form-fields__row-value"
            :class="{ 'leave-form-fields__row-value--placeholder': leaveTypeIndex < 0 }">
            {{ leaveTypeDisplay || t('attendance.selectLeaveType') }}
          </text>
          <app-icon
            icon="right-copy"
            color="#B8BDC7"
            size="32rpx"
            class="leave-form-fields__chevron" />
        </view>
      </picker>
    </view>

    <view class="leave-form-fields__row">
      <text class="leave-form-fields__row-label">{{ t('attendance.isFixedLeave') }}</text>
      <picker
        mode="selector"
        :range="fixedLeaveLabels"
        :value="fixedLeaveIndex"
        @change="emit('fixed-leave-change', $event)">
        <view class="leave-form-fields__row-control">
          <text
            class="leave-form-fields__row-value"
            :class="{ 'leave-form-fields__row-value--placeholder': fixedLeaveIndex < 0 }">
            {{ fixedLeaveDisplay || t('attendance.selectFixedLeave') }}
          </text>
          <app-icon
            icon="right-copy"
            color="#B8BDC7"
            size="32rpx"
            class="leave-form-fields__chevron" />
        </view>
      </picker>
    </view>

    <view class="leave-form-fields__row">
      <text class="leave-form-fields__row-label">{{ t('attendance.startTime') }}</text>
      <view class="leave-form-fields__row-control leave-form-fields__row-control--datetime">
        <picker mode="date" :value="beginDate || today" @change="emit('begin-date-change', $event)">
          <text
            class="leave-form-fields__row-value"
            :class="{ 'leave-form-fields__row-value--placeholder': !beginDate }">
            {{ beginDate || t('attendance.startTime') }}
          </text>
        </picker>
        <picker
          v-if="!isFixedLeave"
          mode="time"
          :value="beginClock || '08:00'"
          @change="emit('begin-time-change', $event)">
          <text class="leave-form-fields__row-value">{{ beginClock || '08:00' }}</text>
        </picker>
        <app-icon
          icon="right-copy"
          color="#B8BDC7"
          size="32rpx"
          class="leave-form-fields__chevron" />
      </view>
    </view>

    <view class="leave-form-fields__row">
      <text class="leave-form-fields__row-label">{{ t('attendance.endTime') }}</text>
      <view class="leave-form-fields__row-control leave-form-fields__row-control--datetime">
        <picker mode="date" :value="endDate || today" @change="emit('end-date-change', $event)">
          <text
            class="leave-form-fields__row-value"
            :class="{ 'leave-form-fields__row-value--placeholder': !endDate }">
            {{ endDate || t('attendance.endTime') }}
          </text>
        </picker>
        <picker
          v-if="!isFixedLeave"
          mode="time"
          :value="endClock || '18:00'"
          @change="emit('end-time-change', $event)">
          <text class="leave-form-fields__row-value">{{ endClock || '18:00' }}</text>
        </picker>
        <app-icon
          icon="right-copy"
          color="#B8BDC7"
          size="32rpx"
          class="leave-form-fields__chevron" />
      </view>
    </view>

    <view v-if="isFixedLeave" class="leave-form-fields__row leave-form-fields__row--stack">
      <text class="leave-form-fields__row-label">{{ t('attendance.weekDays') }}</text>
      <checkbox-group
        class="leave-form-fields__week-group"
        @change="emit('week-days-change', $event)">
        <label
          v-for="item in weekDayOptions"
          :key="item.value"
          class="leave-form-fields__checkbox-item">
          <checkbox
            :value="item.value"
            :checked="selectedWeekDays.includes(item.value)"
            color="#2a3f54" />
          <text class="leave-form-fields__checkbox-text">{{ item.label }}</text>
        </label>
      </checkbox-group>
    </view>

    <view v-if="isFixedLeave" class="leave-form-fields__row">
      <text class="leave-form-fields__row-label">{{ t('attendance.timePeriod') }}</text>
      <view class="leave-form-fields__row-control leave-form-fields__row-control--datetime">
        <picker
          mode="time"
          :value="dateLimitBegin || '08:00'"
          @change="emit('date-limit-begin-change', $event)">
          <text class="leave-form-fields__row-value">{{ dateLimitBegin || '08:00' }}</text>
        </picker>
        <text class="leave-form-fields__row-separator">-</text>
        <picker
          mode="time"
          :value="dateLimitEnd || '18:00'"
          @change="emit('date-limit-end-change', $event)">
          <text class="leave-form-fields__row-value">{{ dateLimitEnd || '18:00' }}</text>
        </picker>
        <app-icon
          icon="right-copy"
          color="#B8BDC7"
          size="32rpx"
          class="leave-form-fields__chevron" />
      </view>
    </view>

    <view class="leave-form-fields__row leave-form-fields__row--scope">
      <text class="leave-form-fields__row-label">{{ t('attendance.attendanceScope') }}</text>
      <checkbox-group class="leave-form-fields__scope-group" @change="emit('scope-change', $event)">
        <label
          v-for="item in scopeOptions"
          :key="item.value"
          class="leave-form-fields__checkbox-item">
          <checkbox
            :value="item.value"
            :checked="selectedScope.includes(item.value)"
            color="#2a3f54" />
          <text class="leave-form-fields__checkbox-text">{{ item.label }}</text>
        </label>
      </checkbox-group>
    </view>

    <view class="leave-form-fields__section">
      <text class="leave-form-fields__section-label">{{ t('attendance.leaveReason') }}</text>
      <view class="leave-form-fields__textarea-wrap">
        <textarea
          :value="reason"
          class="leave-form-fields__textarea"
          maxlength="300"
          :placeholder="t('attendance.reasonsForLeave')"
          placeholder-class="leave-form-fields__placeholder"
          @input="handleReasonInput" />
      </view>
    </view>

    <view class="leave-form-fields__row">
      <text class="leave-form-fields__row-label">{{ t('attendance.needPass') }}</text>
      <picker
        mode="selector"
        :range="needPassLabels"
        :value="needPassIndex"
        @change="emit('need-pass-change', $event)">
        <view class="leave-form-fields__row-control">
          <text
            class="leave-form-fields__row-value"
            :class="{ 'leave-form-fields__row-value--placeholder': needPassIndex < 0 }">
            {{ needPassDisplay || t('attendance.selectNeedPass') }}
          </text>
          <app-icon
            icon="right-copy"
            color="#B8BDC7"
            size="32rpx"
            class="leave-form-fields__chevron" />
        </view>
      </picker>
    </view>
  </view>
</template>

<script setup lang="ts">
import type { AttendanceLeaveScope } from '@/types/modules/attendance'
import { useI18n } from 'vue-i18n'

defineProps<{
  leaveTypeLabels: string[]
  leaveTypeIndex: number
  leaveTypeDisplay: string
  fixedLeaveLabels: string[]
  fixedLeaveIndex: number
  fixedLeaveDisplay: string
  needPassLabels: string[]
  needPassIndex: number
  needPassDisplay: string
  scopeOptions: Array<{ value: AttendanceLeaveScope; label: string }>
  weekDayOptions: Array<{ value: string; label: string }>
  selectedScope: AttendanceLeaveScope[]
  selectedWeekDays: string[]
  isFixedLeave: boolean
  beginDate: string
  beginClock: string
  endDate: string
  endClock: string
  dateLimitBegin: string
  dateLimitEnd: string
  reason: string
  today: string
}>()

const emit = defineEmits<{
  'leave-type-change': [event: { detail: { value: string } }]
  'fixed-leave-change': [event: { detail: { value: string } }]
  'need-pass-change': [event: { detail: { value: string } }]
  'scope-change': [event: { detail: { value: AttendanceLeaveScope[] } }]
  'week-days-change': [event: { detail: { value: string[] } }]
  'begin-date-change': [event: { detail: { value: string } }]
  'begin-time-change': [event: { detail: { value: string } }]
  'end-date-change': [event: { detail: { value: string } }]
  'end-time-change': [event: { detail: { value: string } }]
  'date-limit-begin-change': [event: { detail: { value: string } }]
  'date-limit-end-change': [event: { detail: { value: string } }]
  'reason-input': [event: { detail: { value: string } }]
}>()

function handleReasonInput(event: unknown) {
  const detail = (event as { detail?: { value?: string } }).detail
  emit('reason-input', { detail: { value: String(detail?.value ?? '') } })
}

const { t } = useI18n()
</script>

<style scoped lang="scss">
.leave-form-fields {
  &__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 96rpx;
    padding: 24rpx 32rpx;
    border-bottom: 1rpx solid #eee;

    &--stack {
      align-items: flex-start;
      gap: 20rpx;
    }

    &--scope {
      align-items: center;
    }
  }

  &__row-label {
    flex-shrink: 0;
    font-size: 30rpx;
    line-height: 42rpx;
    color: #333;
  }

  &__row-control {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: flex-end;
    min-width: 0;
    margin-left: 24rpx;
    gap: 8rpx;

    &--datetime {
      flex-wrap: wrap;
    }
  }

  &__row-value {
    font-size: 28rpx;
    line-height: 40rpx;
    color: #333;
    text-align: right;

    &--placeholder {
      color: #999;
    }
  }

  &__row-separator {
    font-size: 28rpx;
    color: #999;
  }

  &__chevron {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    margin-left: 4rpx;
  }

  &__scope-group,
  &__week-group {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 24rpx;
    max-width: 70%;
  }

  &__checkbox-item {
    display: flex;
    align-items: center;
    gap: 8rpx;
  }

  &__checkbox-text {
    font-size: 28rpx;
    line-height: 40rpx;
    color: #333;
  }

  &__section {
    padding: 24rpx 32rpx;
    border-bottom: 1rpx solid #eee;
  }

  &__section-label {
    display: block;
    margin-bottom: 24rpx;
    font-size: 30rpx;
    line-height: 42rpx;
    color: #333;
  }

  &__textarea-wrap {
    background: #f8f9fa;
    border-radius: 16rpx;
  }

  &__textarea {
    width: 100%;
    min-height: 192rpx;
    padding: 24rpx;
    font-size: 28rpx;
    line-height: 40rpx;
    color: #333;
    background: transparent;
    box-sizing: border-box;
  }

  &__placeholder {
    color: #999;
    font-size: 28rpx;
  }
}
</style>
