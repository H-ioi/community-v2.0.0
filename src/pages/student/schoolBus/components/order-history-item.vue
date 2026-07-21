<template>
  <view class="school-bus-order-item">
    <view class="school-bus-order-item__card motion-pressable" @tap="goDetail">
      <view class="school-bus-order-item__header">
        <view class="school-bus-order-item__datetime">
          <app-icon icon="shijian" color="#9CA3AF" size="32rpx" />
          <text class="school-bus-order-item__date">{{ order.createTime || '-' }}</text>
        </view>
        <view
          class="school-bus-order-item__badge"
          :style="{
            backgroundColor: statusBadge.bg,
            color: statusBadge.text
          }">
          <view
            class="school-bus-order-item__badge-dot"
            :style="{ backgroundColor: statusBadge.dot }" />
          <text>{{ approvalLabel }}</text>
        </view>
      </view>

      <view
        v-for="(line, index) in displayLines"
        :key="`${line.lineId ?? index}-${index}`"
        class="school-bus-order-item__body"
        :class="{ 'school-bus-order-item__body--split': index > 0 }">
        <view class="school-bus-order-item__title-row">
          <text class="school-bus-order-item__line-name">
            {{ pickName(line.lineEnName, line.lineCnName) }}
          </text>
          <view v-if="index === 0 && amountValue != null" class="school-bus-order-item__amount">
            <text class="school-bus-order-item__amount-num">{{ amountValue }}</text>
            <text class="school-bus-order-item__amount-unit">RMB</text>
          </view>
        </view>

        <view class="school-bus-order-item__details">
          <view class="school-bus-order-item__row">
            <text class="school-bus-order-item__label">{{ t('schoolBus.stationLabel') }}</text>
            <text class="school-bus-order-item__value">
              {{ pickName(line.stationEnName, line.stationCnName) }}
            </text>
          </view>
          <view class="school-bus-order-item__row">
            <text class="school-bus-order-item__label">{{ t('schoolBus.frequencyLabel') }}</text>
            <text class="school-bus-order-item__value">
              {{ lineTypeLabel(line.studentLineType) }}
            </text>
          </view>
          <view class="school-bus-order-item__row school-bus-order-item__row--week">
            <text class="school-bus-order-item__label">{{ t('schoolBus.travelWeek') }}</text>
            <view
              v-if="weekDayChips(line.ridingWeekDay).length"
              class="school-bus-order-item__chips">
              <text
                v-for="(day, dayIndex) in weekDayChips(line.ridingWeekDay)"
                :key="`${day}-${dayIndex}`"
                class="school-bus-order-item__chip">
                {{ day }}
              </text>
            </view>
            <text v-else class="school-bus-order-item__value">-</text>
          </view>
        </view>

        <text
          v-if="order.approvalStatus === 2 && index + 1 === displayLines.length && order.denyReason"
          class="school-bus-order-item__deny">
          {{ t('schoolBus.denyReason') }}：{{ order.denyReason }}
        </text>
      </view>

      <view class="school-bus-order-item__footer" @tap.stop="goDetail">
        <text class="school-bus-order-item__footer-link">
          {{ t('schoolBus.historyViewDetail') }}
        </text>
        <app-icon icon="right-copy" color="#34495E" size="24rpx" />
      </view>
    </view>

    <text v-if="showEditTip && intentEndDate" class="school-bus-order-item__tip">
      * {{ t('schoolBus.historyEditTipBeforeDeadline', { date: intentEndDate }) }}
    </text>
  </view>
</template>

<script setup lang="ts">
import AppIcon from '@/components/common/app-icon.vue'
import { type SchoolBusOrderDetail } from '@/types/modules/school-bus'
import { authNavigate } from '@/utils/auth-router'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { parseRidingWeekDayChips } from '../format-riding-week-day'
import { mergeOrderLinesForDisplay } from '../order-line-merge'

const STATUS_BADGE_STYLE: Record<number, { bg: string; text: string; dot: string }> = {
  0: { bg: '#FEF3C7', text: '#B45309', dot: '#F59E0B' },
  1: { bg: '#D1FAE5', text: '#047857', dot: '#10B981' },
  2: { bg: '#FEE2E2', text: '#B91C1C', dot: '#EF4444' }
}

const props = defineProps<{
  order: SchoolBusOrderDetail
}>()

const { t, locale } = useI18n()

const displayLines = computed(() => mergeOrderLinesForDisplay(props.order.orderLines || []))

const statusBadge = computed(
  () => STATUS_BADGE_STYLE[Number(props.order.approvalStatus)] || STATUS_BADGE_STYLE[0]
)

const approvalLabel = computed(() => {
  const status = Number(props.order.approvalStatus)
  if (status === 0) {
    return t('schoolBus.pendingApproval')
  }
  if (status === 1) {
    return t('schoolBus.approved')
  }
  if (status === 2) {
    return t('schoolBus.rejected')
  }
  return ''
})

const amountValue = computed(() => {
  if (props.order.amountDue == null || props.order.amountDue === '') {
    return null
  }
  return props.order.amountDue
})

const intentEndDate = computed(() => props.order.sectionDTO?.intentEndDate || '')

const showEditTip = computed(() => isEditableOrder(props.order))

const canEdit = computed(() => isEditableOrder(props.order))

function isEditableOrder(order: SchoolBusOrderDetail): boolean {
  if (Number(order.approvalStatus) !== 0) {
    return false
  }
  const endDate = order.sectionDTO?.intentEndDate
  if (!endDate) {
    return false
  }
  const intentEndMs = new Date(endDate).getTime() + 24 * 60 * 60 * 1000
  return Date.now() < intentEndMs
}

function weekDayChips(ridingWeekDay?: string): string[] {
  return parseRidingWeekDayChips(ridingWeekDay, t, String(locale.value))
}

function pickName(en?: string, cn?: string): string {
  if (locale.value === 'zh-CN') {
    return cn || en || ''
  }
  return en || cn || ''
}

function lineTypeLabel(type?: number): string {
  if (Number(type) === 0) {
    return t('schoolBus.everyday')
  }
  if (Number(type) === 1) {
    return t('schoolBus.weekly')
  }
  if (Number(type) === 2) {
    return t('schoolBus.singleDay')
  }
  return '-'
}

function goDetail() {
  const target = canEdit.value ? 'edit' : 'orderdetail'
  authNavigate({
    url: `/pages/student/schoolBus/${target}`,
    requireAuth: true,
    query: { orderId: props.order.id }
  })
}
</script>

<style scoped lang="scss">
.school-bus-order-item {
  margin-bottom: 32rpx;

  &__card {
    overflow: hidden;
    background: #fff;
    border: 1rpx solid #f3f4f6;
    border-radius: 24rpx;
    box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04);
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 32rpx 40rpx;
    background: rgba(249, 250, 251, 0.8);
    border-bottom: 1rpx solid #f9fafb;
  }

  &__datetime {
    display: flex;
    gap: 12rpx;
    align-items: center;
  }

  &__date {
    font-size: 28rpx;
    font-weight: 500;
    color: #6b7280;
  }

  &__badge {
    display: flex;
    gap: 8rpx;
    align-items: center;
    padding: 8rpx 20rpx;
    font-size: 24rpx;
    font-weight: 700;
    border-radius: 999rpx;
  }

  &__badge-dot {
    width: 12rpx;
    height: 12rpx;
    border-radius: 50%;
  }

  &__body {
    padding: 32rpx 40rpx;

    &--split {
      border-top: 1rpx solid #f3f4f6;
    }
  }

  &__title-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-bottom: 24rpx;
  }

  &__line-name {
    flex: 1;
    margin-right: 24rpx;
    font-size: 40rpx;
    font-weight: 700;
    color: #1f2937;
  }

  &__amount {
    display: flex;
    flex-shrink: 0;
    align-items: baseline;
  }

  &__amount-num {
    font-size: 36rpx;
    font-weight: 700;
    color: #34495e;
  }

  &__amount-unit {
    margin-left: 4rpx;
    font-size: 24rpx;
    font-weight: 500;
    color: #6b7280;
  }

  &__details {
    display: flex;
    flex-direction: column;
    gap: 24rpx;
  }

  &__row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 24rpx;

    &--week {
      align-items: flex-start;
    }
  }

  &__label {
    flex-shrink: 0;
    font-size: 28rpx;
    color: #6b7280;
  }

  &__value {
    flex: 1;
    font-size: 28rpx;
    font-weight: 500;
    color: #1f2937;
    text-align: right;
  }

  &__chips {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    gap: 8rpx;
    justify-content: flex-end;
    max-width: 70%;
  }

  &__chip {
    padding: 4rpx 16rpx;
    font-size: 22rpx;
    font-weight: 500;
    color: #4b5563;
    background: #f3f4f6;
    border-radius: 8rpx;
  }

  &__deny {
    display: block;
    margin-top: 16rpx;
    font-size: 24rpx;
    line-height: 32rpx;
    color: #ef0000;
  }

  &__footer {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 4rpx;
    padding: 24rpx 40rpx;
    background: rgba(249, 250, 251, 0.3);
    border-top: 1rpx solid #f9fafb;
  }

  &__footer-link {
    font-size: 24rpx;
    font-weight: 600;
    color: #34495e;
  }

  &__tip {
    display: block;
    margin-top: 16rpx;
    padding: 0 8rpx;
    font-size: 24rpx;
    line-height: 34rpx;
    color: #50a0ef;
  }
}
</style>
