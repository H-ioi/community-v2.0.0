<template>
  <view class="school-bus-orderdetail-page">
    <page-nav-bar title-key="nav.schoolBusOrderDetailTitle" variant="dark" />

    <auth-gate>
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('schoolBus.loadError')"
        :description="error"
        @retry="loadDetail" />

      <view v-else-if="order" class="school-bus-orderdetail-page__body">
        <scroll-view class="school-bus-orderdetail-page__scroll" scroll-y :show-scrollbar="false">
          <view class="school-bus-orderdetail-page__card">
            <view class="school-bus-orderdetail-page__header">
              <view class="school-bus-orderdetail-page__datetime">
                <app-icon icon="shijian" color="#9CA3AF" size="32rpx" />
                <text class="school-bus-orderdetail-page__date">{{ order.createTime || '-' }}</text>
              </view>
              <view
                class="school-bus-orderdetail-page__badge"
                :style="{
                  backgroundColor: statusBadge.bg,
                  color: statusBadge.text
                }">
                <view
                  class="school-bus-orderdetail-page__badge-dot"
                  :style="{ backgroundColor: statusBadge.dot }" />
                <text>{{ approvalLabel }}</text>
              </view>
            </view>

            <view class="school-bus-orderdetail-page__title-row">
              <text class="school-bus-orderdetail-page__line-name">{{ primaryLineName }}</text>
              <view v-if="amountValue != null" class="school-bus-orderdetail-page__amount">
                <text class="school-bus-orderdetail-page__amount-num">{{ amountValue }}</text>
                <text class="school-bus-orderdetail-page__amount-unit">RMB</text>
              </view>
            </view>

            <view
              v-for="(line, index) in orderLines"
              :key="`${line.lineId ?? index}-${index}`"
              class="school-bus-orderdetail-page__schedule"
              :class="{ 'school-bus-orderdetail-page__schedule--split': index > 0 }">
              <view v-if="index === 0" class="school-bus-orderdetail-page__shared">
                <view class="school-bus-orderdetail-page__row">
                  <text class="school-bus-orderdetail-page__label">
                    {{ t('schoolBus.stationLabel') }}
                  </text>
                  <text class="school-bus-orderdetail-page__value">
                    {{ pickName(line.stationEnName, line.stationCnName) }}
                  </text>
                </view>
                <view class="school-bus-orderdetail-page__row">
                  <text class="school-bus-orderdetail-page__label">
                    {{ t('schoolBus.frequencyLabel') }}
                  </text>
                  <text class="school-bus-orderdetail-page__value">
                    {{ lineTypeLabel(line.studentLineType) }}
                  </text>
                </view>
              </view>

              <view class="school-bus-orderdetail-page__row school-bus-orderdetail-page__row--week">
                <text class="school-bus-orderdetail-page__label">
                  {{ t('schoolBus.travelWeek') }}
                </text>
                <view
                  v-if="weekDayChips(line.ridingWeekDay).length"
                  class="school-bus-orderdetail-page__chips">
                  <text
                    v-for="(day, dayIndex) in weekDayChips(line.ridingWeekDay)"
                    :key="`${day}-${dayIndex}`"
                    class="school-bus-orderdetail-page__chip">
                    {{ day }}
                  </text>
                </view>
                <text v-else class="school-bus-orderdetail-page__value">-</text>
              </view>

              <view
                v-if="line.goTime || line.backTime"
                class="school-bus-orderdetail-page__row school-bus-orderdetail-page__row--times">
                <text class="school-bus-orderdetail-page__label">
                  {{ t('schoolBus.timeLabel') }}
                </text>
                <view class="school-bus-orderdetail-page__times">
                  <view v-if="line.goTime" class="school-bus-orderdetail-page__time-item">
                    <text class="school-bus-orderdetail-page__time-label">
                      {{ t('schoolBus.boardingTimeLabel') }}:
                    </text>
                    <text class="school-bus-orderdetail-page__time-value">
                      {{ formatTime(line.goTime) }}
                    </text>
                  </view>
                  <view v-if="line.backTime" class="school-bus-orderdetail-page__time-item">
                    <text class="school-bus-orderdetail-page__time-label">
                      {{ t('schoolBus.alightingTimeLabel') }}:
                    </text>
                    <text class="school-bus-orderdetail-page__time-value">
                      {{ formatTime(line.backTime) }}
                    </text>
                  </view>
                </view>
              </view>

              <view
                v-if="frequencyHint(line.studentLineType)"
                class="school-bus-orderdetail-page__hint">
                {{ frequencyHint(line.studentLineType) }}
              </view>
            </view>

            <text
              v-if="order.approvalStatus === 2 && denyReason"
              class="school-bus-orderdetail-page__deny">
              {{ t('schoolBus.denyReason') }}：{{ denyReason }}
            </text>
          </view>

          <view class="school-bus-orderdetail-page__card">
            <text class="school-bus-orderdetail-page__section-title">
              {{ t('schoolBus.pickupMethod') }}
            </text>
            <view class="school-bus-orderdetail-page__section-body">
              <view class="school-bus-orderdetail-page__row school-bus-orderdetail-page__row--last">
                <text class="school-bus-orderdetail-page__label">
                  {{ t('schoolBus.pickupMethod') }}
                </text>
                <text class="school-bus-orderdetail-page__value">{{ pickupMethodLabel }}</text>
              </view>
            </view>
          </view>

          <view v-if="parentInfos.length > 0" class="school-bus-orderdetail-page__card">
            <text class="school-bus-orderdetail-page__section-title">
              {{ t('schoolBus.pickupGuardian') }}
            </text>
            <view
              v-for="(parent, index) in parentInfos"
              :key="`parent-${index}`"
              class="school-bus-orderdetail-page__parent"
              :class="{ 'school-bus-orderdetail-page__parent--split': index > 0 }">
              <view class="school-bus-orderdetail-page__row">
                <text class="school-bus-orderdetail-page__label">
                  {{ t('schoolBus.relationship') }}
                </text>
                <text class="school-bus-orderdetail-page__value">
                  {{ parent.pickupRelationships || '-' }}
                </text>
              </view>
              <view class="school-bus-orderdetail-page__row">
                <text class="school-bus-orderdetail-page__label">
                  {{ t('schoolBus.contactNumber') }}
                </text>
                <text class="school-bus-orderdetail-page__value">
                  {{ parent.pickupPhone || '-' }}
                </text>
              </view>
              <image
                v-if="parent.pickupImageUrl"
                class="school-bus-orderdetail-page__parent-photo"
                :src="parent.pickupImageUrl"
                mode="widthFix" />
            </view>
          </view>

          <view v-if="order.signImageUrl" class="school-bus-orderdetail-page__card">
            <text class="school-bus-orderdetail-page__section-title">
              {{ t('schoolBus.signatureTitle') }}
            </text>
            <view class="school-bus-orderdetail-page__section-body">
              <view class="school-bus-orderdetail-page__signature-wrap">
                <image
                  class="school-bus-orderdetail-page__signature"
                  :src="order.signImageUrl"
                  mode="aspectFit" />
              </view>
            </view>
          </view>

          <view class="school-bus-orderdetail-page__spacer" />
        </scroll-view>

        <view v-if="canEdit" class="school-bus-orderdetail-page__footer">
          <view class="school-bus-orderdetail-page__edit-btn motion-pressable" @tap="goEdit">
            {{ t('schoolBus.editApplication') }}
          </view>
        </view>
      </view>

      <empty-state v-else :title="t('schoolBus.noOrder')" />
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { schoolBusApi } from '@/api'
import AppIcon from '@/components/common/app-icon.vue'
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import type {
  SchoolBusOrderDetail,
  SchoolBusOrderLineItem,
  SchoolBusStationPrice
} from '@/types/modules/school-bus'
import { authNavigate } from '@/utils/auth-router'
import { onLoad } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { parseRidingWeekDayChips } from './format-riding-week-day'

const STATUS_BADGE_STYLE: Record<number, { bg: string; text: string; dot: string }> = {
  0: { bg: '#FEF3C7', text: '#B45309', dot: '#F59E0B' },
  1: { bg: '#D1FAE5', text: '#047857', dot: '#10B981' },
  2: { bg: '#FEE2E2', text: '#B91C1C', dot: '#EF4444' }
}

const { t, locale } = useI18n()

const loading = ref(false)
const error = ref('')
const orderId = ref('')
const sectionId = ref('')
const order = ref<SchoolBusOrderDetail | null>(null)

const orderLines = computed(() => enrichOrderLines(order.value))
const parentInfos = computed(() => order.value?.parentInfos || [])
const denyReason = computed(() => order.value?.denyReason || '')

const statusBadge = computed(
  () => STATUS_BADGE_STYLE[Number(order.value?.approvalStatus)] || STATUS_BADGE_STYLE[0]
)

const approvalLabel = computed(() => {
  const status = order.value?.approvalStatus
  if (status === 0) return t('schoolBus.pendingApproval')
  if (status === 1) return t('schoolBus.approved')
  if (status === 2) return t('schoolBus.rejected')
  return '-'
})

const amountValue = computed(() => {
  const amount = order.value?.amountDue
  if (amount == null || amount === '') return null
  return amount
})

const primaryLineName = computed(() => {
  const first = orderLines.value[0]
  if (!first) return '-'
  return pickName(first.lineEnName, first.lineCnName)
})

const pickupMethodLabel = computed(() => {
  const method = order.value?.pickupMethod
  if (method === 1 || method === '1') return t('schoolBus.selfPickup')
  if (method === 2 || method === '2') return t('schoolBus.guardianPickup')
  return '-'
})

const canEdit = computed(() => (order.value ? canEditOrder(order.value) : false))

function pickName(en?: string, cn?: string): string {
  if (locale.value === 'zh-CN') {
    return cn || en || ''
  }
  return en || cn || ''
}

function formatTime(time: string): string {
  return time.length >= 5 ? time.slice(0, 5) : time
}

function lineTypeLabel(type?: number): string {
  if (type === 0) return t('schoolBus.everyday')
  if (type === 1) return t('schoolBus.weekly')
  if (type === 2) return t('schoolBus.singleDay')
  return '-'
}

function frequencyHint(type?: number): string {
  if (type === 1) return t('schoolBus.weeklyDesc')
  if (type === 0) return t('schoolBus.everydayDesc')
  if (type === 2) return t('schoolBus.singleDayDesc')
  return ''
}

function weekDayChips(ridingWeekDay?: string): string[] {
  return parseRidingWeekDayChips(ridingWeekDay, t, String(locale.value))
}

function canEditOrder(detail: SchoolBusOrderDetail): boolean {
  if (detail.approvalStatus !== 0) {
    return false
  }
  const intentEndDate = detail.sectionDTO?.intentEndDate
  if (!intentEndDate) {
    return true
  }
  const intentEndMs = new Date(intentEndDate).getTime() + 24 * 60 * 60 * 1000
  return Date.now() < intentEndMs
}

function resolveSectionId(detail: SchoolBusOrderDetail): string | number | undefined {
  return sectionId.value || detail.sectionId || detail.sectionDTO?.id
}

function goEdit() {
  if (!order.value) {
    return
  }
  const nextSectionId = resolveSectionId(order.value)
  authNavigate({
    url: '/pages/student/schoolBus/edit',
    requireAuth: true,
    query: {
      orderId: order.value.id,
      sectionId: nextSectionId
    }
  })
}

function enrichOrderLines(detail: SchoolBusOrderDetail | null): SchoolBusOrderLineItem[] {
  if (!detail?.orderLines?.length) {
    return []
  }
  return detail.orderLines.map((item) => {
    let weekDayStr = item.weekDayStr || ''
    let goTime = item.goTime || ''
    let backTime = item.backTime || ''
    const weekDayList = item.busLineDTO?.weekDays || []
    for (const week of weekDayList) {
      if (week.id === item.weekdaysId || week.weekDays === item.ridingWeekDay) {
        weekDayStr = week.weekDays || weekDayStr
        const stationPrices = week.stationPrices || []
        for (const price of stationPrices as Array<
          SchoolBusStationPrice & { id?: string | number }
        >) {
          if (price.id === item.stationPriceId) {
            goTime = price.goTime || goTime
            backTime = price.backTime || backTime
          }
        }
      }
    }
    return { ...item, weekDayStr, goTime, backTime }
  })
}

async function loadDetail() {
  if (!orderId.value) {
    error.value = t('schoolBus.noOrder')
    return
  }

  loading.value = true
  error.value = ''
  try {
    const response = await schoolBusApi.orderDetail.get(orderId.value)
    if (response.code !== 0 || !response.data) {
      throw new Error(response.message || t('schoolBus.loadError'))
    }
    order.value = response.data
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('schoolBus.loadError')
    order.value = null
  } finally {
    loading.value = false
  }
}

onLoad((options) => {
  orderId.value = String(options?.orderId || options?.id || '')
  sectionId.value = String(options?.sectionId || '')
  void loadDetail()
})
</script>

<style scoped lang="scss">
.school-bus-orderdetail-page {
  min-height: 100vh;
  background: #f4f7f9;

  &__body {
    display: flex;
    flex-direction: column;
    height: calc(100vh - var(--page-nav-bar-height, 88px));
  }

  &__scroll {
    flex: 1;
    min-height: 0;
    padding: 32rpx;
    box-sizing: border-box;
  }

  &__card {
    padding: 40rpx;
    margin-bottom: 32rpx;
    background: #fff;
    border-radius: 32rpx;
    box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04);
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 32rpx;
  }

  &__datetime {
    display: flex;
    gap: 8rpx;
    align-items: center;
  }

  &__date {
    font-size: 28rpx;
    color: #9ca3af;
  }

  &__badge {
    display: flex;
    gap: 8rpx;
    align-items: center;
    padding: 8rpx 24rpx;
    font-size: 24rpx;
    font-weight: 700;
    border-radius: 999rpx;
  }

  &__badge-dot {
    width: 12rpx;
    height: 12rpx;
    border-radius: 50%;
  }

  &__title-row {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    padding-bottom: 32rpx;
    margin-bottom: 32rpx;
    border-bottom: 1rpx solid #f3f4f6;
  }

  &__line-name {
    flex: 1;
    margin-right: 24rpx;
    font-size: 48rpx;
    font-weight: 800;
    color: #2c3e50;
  }

  &__amount {
    display: flex;
    flex-shrink: 0;
    align-items: baseline;
  }

  &__amount-num {
    font-size: 48rpx;
    font-weight: 800;
    color: #2c3e50;
  }

  &__amount-unit {
    margin-left: 8rpx;
    font-size: 28rpx;
    font-weight: 700;
    color: #6b7280;
  }

  &__schedule {
    &--split {
      padding-top: 32rpx;
      margin-top: 32rpx;
      border-top: 1rpx dashed #e5e7eb;
    }
  }

  &__shared {
    display: flex;
    flex-direction: column;
    gap: 24rpx;
    margin-bottom: 24rpx;
  }

  &__section-title {
    position: relative;
    margin-bottom: 0;
    padding-left: 32rpx;
    font-size: 32rpx;
    font-weight: 700;
    color: #1f2937;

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

  &__row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 24rpx;
    margin-bottom: 24rpx;
    font-size: 28rpx;

    &--week {
      align-items: flex-start;
    }

    &--times {
      align-items: flex-start;
    }

    &--last {
      margin-bottom: 0;
    }
  }

  &__label {
    flex-shrink: 0;
    color: #9ca3af;
  }

  &__value {
    flex: 1;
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
    max-width: 60%;
  }

  &__chip {
    padding: 4rpx 16rpx;
    font-size: 20rpx;
    font-weight: 700;
    color: #6b7280;
    background: #f3f4f6;
    border-radius: 8rpx;
  }

  &__times {
    display: flex;
    flex-direction: column;
    gap: 8rpx;
    align-items: flex-end;
  }

  &__time-item {
    display: flex;
    gap: 8rpx;
    align-items: center;
  }

  &__time-label {
    font-size: 24rpx;
    color: #9ca3af;
  }

  &__time-value {
    font-size: 28rpx;
    font-weight: 500;
    color: #1f2937;
  }

  &__hint {
    padding: 24rpx;
    margin-top: 8rpx;
    font-size: 24rpx;
    font-weight: 500;
    line-height: 1.4;
    color: #f97316;
    background: #fff7ed;
    border-radius: 16rpx;
  }

  &__deny {
    margin-top: 24rpx;
    font-size: 26rpx;
    color: #ef4444;
  }

  &__parent {
    &--split {
      padding-top: 24rpx;
      margin-top: 24rpx;
      border-top: 1rpx solid #f3f4f6;
    }
  }

  &__parent-photo {
    width: 240rpx;
    margin-top: 12rpx;
    border-radius: 8rpx;
  }

  &__signature-wrap {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 320rpx;
    overflow: hidden;
    background: #f9fafb;
    border: 2rpx dashed #e5e7eb;
    border-radius: 24rpx;
  }

  &__signature-watermark {
    position: absolute;
    font-size: 40rpx;
    font-weight: 700;
    color: rgba(0, 0, 0, 0.05);
    pointer-events: none;
  }

  &__signature {
    position: relative;
    z-index: 1;
    width: 100%;
    height: 100%;
    padding: 32rpx;
    box-sizing: border-box;
    opacity: 0.85;
  }

  &__spacer {
    height: 40rpx;
  }

  &__footer {
    padding: 20rpx 40rpx calc(20rpx + env(safe-area-inset-bottom));
    background: #fff;
    box-shadow: 0 -4rpx 14rpx rgba(0, 0, 0, 0.06);
  }

  &__edit-btn {
    height: 88rpx;
    font-size: 32rpx;
    line-height: 88rpx;
    color: #fff;
    text-align: center;
    background: #34495e;
    border-radius: 16rpx;
  }
}
</style>
