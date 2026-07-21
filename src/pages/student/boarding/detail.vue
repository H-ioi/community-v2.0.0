<template>
  <view class="boarding-detail-page">
    <page-nav-bar title-key="nav.boardingDetailTitle" variant="light" />

    <auth-gate>
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('boarding.loadError')"
        :description="error"
        @retry="loadDetail" />

      <view v-else-if="detail" class="boarding-detail-page__body">
        <scroll-view class="boarding-detail-page__scroll" scroll-y :show-scrollbar="false">
          <view class="boarding-detail-page__card">
            <view class="boarding-detail-page__field">
              <text class="boarding-detail-page__label">{{ t('boarding.travelType') }}</text>
              <text class="boarding-detail-page__value">{{ pickupTypeLabel || '-' }}</text>
            </view>
            <view class="boarding-detail-page__field">
              <text class="boarding-detail-page__label">{{ t('boarding.travelDate') }}</text>
              <text class="boarding-detail-page__value">{{ arriveDate || '-' }}</text>
            </view>
            <view class="boarding-detail-page__field">
              <text class="boarding-detail-page__label">{{ t('boarding.travelTime') }}</text>
              <text class="boarding-detail-page__value">{{ arriveTime || '-' }}</text>
            </view>
            <view class="boarding-detail-page__field">
              <text class="boarding-detail-page__label">{{ t('boarding.transportMode') }}</text>
              <text class="boarding-detail-page__value">{{ trafficTypeLabel || '-' }}</text>
            </view>
            <view class="boarding-detail-page__field">
              <text class="boarding-detail-page__label">{{ t('boarding.flightTrainNo') }}</text>
              <text class="boarding-detail-page__value">{{ trafficNo || '-' }}</text>
            </view>
            <view class="boarding-detail-page__field">
              <text class="boarding-detail-page__label">{{ t('boarding.arrivalStation') }}</text>
              <text class="boarding-detail-page__value">{{ pickupLocation || '-' }}</text>
            </view>
            <view class="boarding-detail-page__field">
              <text class="boarding-detail-page__label">{{ t('boarding.contactPhone') }}</text>
              <text class="boarding-detail-page__value">{{ contactPhone || '-' }}</text>
            </view>
            <view class="boarding-detail-page__field">
              <text class="boarding-detail-page__label">{{ t('boarding.companion') }}</text>
              <text class="boarding-detail-page__value">{{ companions || '-' }}</text>
            </view>

            <view class="boarding-detail-page__remark">
              <text class="boarding-detail-page__label">{{ t('boarding.remark') }}</text>
              <view
                class="boarding-detail-page__remark-box"
                :class="{ 'boarding-detail-page__remark-box--empty': !remarkText }">
                {{ remarkText || t('boarding.remarkPlaceholder') }}
              </view>
            </view>
          </view>

          <view class="boarding-detail-page__spacer" />
        </scroll-view>

        <view v-if="canCancel" class="boarding-detail-page__footer">
          <button
            class="boarding-detail-page__cancel motion-pressable"
            :loading="cancelling"
            :disabled="cancelling"
            @tap="handleCancel">
            {{ t('boarding.cancelPickup') }}
          </button>
        </view>
      </view>

      <empty-state v-else :title="t('boarding.noData')" />
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { boardingApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useStudentContext } from '@/composables/use-student-context'
import type { BoardingPickupDetail } from '@/types/modules/boarding'
import { authNavigateBack } from '@/utils/auth-router'
import { onLoad } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const PICKUP_TYPE_KEY_MAP: Record<number, string> = {
  1: 'boarding.pickupLeave',
  2: 'boarding.pickupReturn'
}

const TRAFFIC_TYPE_KEY_MAP: Record<number, string> = {
  1: 'boarding.typePlane',
  2: 'boarding.typeHsr',
  3: 'boarding.typeTrain'
}

const { t, tm } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const locationMap = computed(() => {
  const map = tm('boarding.locationMap') as unknown
  return map && typeof map === 'object' && !Array.isArray(map)
    ? (map as Record<string, string>)
    : {}
})

const loading = ref(false)
const error = ref('')
const cancelling = ref(false)
const recordId = ref('')
const recordStatus = ref(0)
const detail = ref<BoardingPickupDetail | null>(null)

function pickField(detailValue: BoardingPickupDetail | null, ...keys: string[]): string {
  if (!detailValue) {
    return ''
  }
  const record = detailValue as unknown as Record<string, unknown>
  for (const key of keys) {
    const value = record[key]
    if (value !== undefined && value !== null && value !== '') {
      return String(value)
    }
  }
  return ''
}

function formatDate(value: string): string {
  if (!value) {
    return ''
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10)
  }
  const date = new Date(value.replace(/-/g, '/'))
  if (Number.isNaN(date.getTime())) {
    return value
  }
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function formatTime(value: string): string {
  if (!value) {
    return ''
  }
  if (/^\d{1,2}:\d{2}/.test(value)) {
    return value.slice(0, 5)
  }
  const date = new Date(value.replace(/-/g, '/'))
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

const pickupTypeLabel = computed(() => {
  const type = Number(pickField(detail.value, 'pickupType', 'pickup_type'))
  const key = PICKUP_TYPE_KEY_MAP[type]
  return key ? t(key) : ''
})

const trafficTypeLabel = computed(() => {
  const type = Number(pickField(detail.value, 'trafficType', 'traffic_type'))
  const key = TRAFFIC_TYPE_KEY_MAP[type]
  return key ? t(key) : ''
})

const arriveDate = computed(() => formatDate(pickField(detail.value, 'arriveDate', 'arrive_date')))
const arriveTime = computed(() => formatTime(pickField(detail.value, 'arriveTime', 'arrive_time')))
const trafficNo = computed(() => pickField(detail.value, 'trafficNo', 'traffic_no'))
const pickupLocation = computed(() => {
  const rawLocation = String(
    pickField(detail.value, 'pickupLocation', 'pickup_location') || ''
  ).trim()
  if (!rawLocation) {
    return ''
  }
  const mapped = locationMap.value[rawLocation]
  return mapped || rawLocation
})
const contactPhone = computed(() => pickField(detail.value, 'contactPhone', 'contact_phone'))
const companions = computed(() => pickField(detail.value, 'companions'))
const remarkText = computed(() => pickField(detail.value, 'remark'))

const canCancel = computed(() => {
  const status = Number(pickField(detail.value, 'status') || String(recordStatus.value))
  return status === 1 || status === 2
})

function getAdmissionNo() {
  const student = currentStudent.value
  return student?.admission_no || student?.admissonNo || ''
}

async function loadDetail() {
  if (!recordId.value) {
    error.value = t('boarding.loadError')
    return
  }

  loading.value = true
  error.value = ''

  if (!currentStudent.value) {
    await fetchStudents().catch(() => undefined)
  }

  const admissionNo = getAdmissionNo()
  if (!admissionNo) {
    loading.value = false
    error.value = t('boarding.loadError')
    return
  }

  try {
    const response = await boardingApi.detail.get(recordId.value, admissionNo)
    if (response.code !== 0 || !response.data) {
      throw new Error(response.message || t('boarding.loadError'))
    }
    detail.value = response.data
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('boarding.loadError')
    detail.value = null
  } finally {
    loading.value = false
  }
}

function handleCancel() {
  if (!detail.value || cancelling.value) {
    return
  }

  const admissionNo = getAdmissionNo()
  if (!admissionNo) {
    return
  }

  uni.showModal({
    title: '',
    content: `${t('boarding.cancelPickup')}?`,
    success: async (result) => {
      if (!result.confirm || !detail.value) {
        return
      }
      cancelling.value = true
      try {
        const response = await boardingApi.cancel.post(detail.value.id, admissionNo)
        if (response.code === 0 && response.data) {
          uni.showToast({
            title: t('boarding.cancelSuccess'),
            icon: 'none',
            complete: () => {
              authNavigateBack()
            }
          })
          return
        }
        uni.showToast({ title: response.message || t('boarding.loadError'), icon: 'none' })
      } finally {
        cancelling.value = false
      }
    }
  })
}

onLoad((query) => {
  if (query?.id) {
    recordId.value = String(query.id)
  }
  if (query?.status) {
    recordStatus.value = Number(query.status)
  }
  void loadDetail()
})
</script>

<style scoped lang="scss">
.boarding-detail-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  min-height: 100vh;
  overflow: hidden;
  background: #f6f7fb;
  box-sizing: border-box;

  &__body {
    display: flex;
    flex-direction: column;
    height: calc(100vh - var(--page-nav-bar-height, 88rpx));
    min-height: 0;
    box-sizing: border-box;
  }

  &__scroll {
    flex: 1;
    min-height: 0;
    width: 100%;
  }

  &__card {
    margin: 20rpx;
    padding: 0 30rpx;
    background: #fff;
    border-radius: 20rpx;
    box-sizing: border-box;
  }

  &__field {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 100rpx;
    border-bottom: 1rpx solid #ececec;
    box-sizing: border-box;
  }

  &__label {
    flex-shrink: 0;
    margin-right: 20rpx;
    font-size: 28rpx;
    color: #333;
  }

  &__value {
    flex: 1;
    min-width: 0;
    font-size: 28rpx;
    color: #333;
    text-align: right;
  }

  &__remark {
    padding: 30rpx 0 36rpx;
  }

  &__remark-box {
    min-height: 204rpx;
    margin-top: 20rpx;
    padding: 20rpx;
    font-size: 28rpx;
    line-height: 1.5;
    color: #333;
    word-break: break-all;
    border: 1rpx solid #ececec;
    border-radius: 10rpx;
    box-sizing: border-box;

    &--empty {
      color: #999;
    }
  }

  &__spacer {
    height: calc(160rpx + env(safe-area-inset-bottom));
  }

  &__footer {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 10;
    flex-shrink: 0;
    padding: 16rpx 20rpx calc(16rpx + env(safe-area-inset-bottom));
    background: #f6f7fb;
    box-sizing: border-box;
  }

  &__cancel {
    height: 100rpx;
    font-size: 36rpx;
    line-height: 100rpx;
    color: #1f3d56;
    background: #fff;
    border: 1rpx solid #1f3d56;
    border-radius: 50rpx;

    &::after {
      border: none;
    }
  }
}
</style>
