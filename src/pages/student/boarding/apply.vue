<template>
  <view class="boarding-apply-page">
    <page-nav-bar title-key="nav.boardingApplyTitle" variant="light" />

    <auth-gate>
      <page-skeleton v-if="initializing" />

      <error-state
        v-else-if="initError"
        :title="t('boarding.loadError')"
        :description="initError"
        @retry="initPage" />

      <view v-else class="boarding-apply-page__body">
        <scroll-view class="boarding-apply-page__scroll" scroll-y :show-scrollbar="false">
          <view class="boarding-apply-page__tip">
            <text class="boarding-apply-page__tip-text">{{ t('boarding.submitTip') }}</text>
          </view>

          <view class="boarding-apply-page__card">
            <view class="boarding-apply-page__field">
              <text class="boarding-apply-page__label">{{ t('boarding.travelType') }}</text>
              <picker
                mode="selector"
                :range="pickupTypeLabels"
                :value="pickupTypeIndex"
                @change="handlePickupTypeChange">
                <view class="boarding-apply-page__picker">
                  <text
                    class="boarding-apply-page__picker-value"
                    :class="{
                      'boarding-apply-page__picker-value--placeholder': pickupTypeIndex < 0
                    }">
                    {{ pickupTypeDisplay || t('boarding.pleaseSelect') }}
                  </text>
                  <app-icon
                    icon="right-copy"
                    color="#B8BDC7"
                    size="32rpx"
                    class="boarding-apply-page__arrow" />
                </view>
              </picker>
            </view>

            <view class="boarding-apply-page__field">
              <text class="boarding-apply-page__label">{{ t('boarding.travelDate') }}</text>
              <picker
                mode="date"
                :value="form.arrive_date || today"
                :start="today"
                @change="handleDateChange">
                <view class="boarding-apply-page__picker">
                  <text
                    class="boarding-apply-page__picker-value"
                    :class="{
                      'boarding-apply-page__picker-value--placeholder': !form.arrive_date
                    }">
                    {{ form.arrive_date || t('boarding.pleaseSelectDate') }}
                  </text>
                  <app-icon
                    icon="right-copy"
                    color="#B8BDC7"
                    size="32rpx"
                    class="boarding-apply-page__arrow" />
                </view>
              </picker>
            </view>

            <view class="boarding-apply-page__field">
              <text class="boarding-apply-page__label">{{ t('boarding.travelTime') }}</text>
              <picker mode="time" :value="form.arrive_time || '12:00'" @change="handleTimeChange">
                <view class="boarding-apply-page__picker">
                  <text
                    class="boarding-apply-page__picker-value"
                    :class="{
                      'boarding-apply-page__picker-value--placeholder': !form.arrive_time
                    }">
                    {{ form.arrive_time || t('boarding.pleaseSelectTime') }}
                  </text>
                  <app-icon
                    icon="right-copy"
                    color="#B8BDC7"
                    size="32rpx"
                    class="boarding-apply-page__arrow" />
                </view>
              </picker>
            </view>

            <view class="boarding-apply-page__field">
              <text class="boarding-apply-page__label">{{ t('boarding.transportMode') }}</text>
              <picker
                mode="selector"
                :range="trafficTypeLabels"
                :value="trafficTypeIndex"
                @change="handleTrafficTypeChange">
                <view class="boarding-apply-page__picker">
                  <text
                    class="boarding-apply-page__picker-value"
                    :class="{
                      'boarding-apply-page__picker-value--placeholder': trafficTypeIndex < 0
                    }">
                    {{ trafficTypeDisplay || t('boarding.pleaseSelect') }}
                  </text>
                  <app-icon
                    icon="right-copy"
                    color="#B8BDC7"
                    size="32rpx"
                    class="boarding-apply-page__arrow" />
                </view>
              </picker>
            </view>

            <view class="boarding-apply-page__field">
              <text class="boarding-apply-page__label">{{ t('boarding.flightTrainNo') }}</text>
              <input
                v-model="form.traffic_no"
                class="boarding-apply-page__input"
                :placeholder="t('boarding.pleaseFill')"
                placeholder-class="boarding-apply-page__placeholder" />
            </view>

            <view class="boarding-apply-page__field">
              <text class="boarding-apply-page__label">{{ t('boarding.arrivalStation') }}</text>
              <input
                v-model="form.pickup_location"
                class="boarding-apply-page__input"
                :placeholder="t('boarding.pleaseFill')"
                placeholder-class="boarding-apply-page__placeholder" />
            </view>

            <view class="boarding-apply-page__field">
              <text class="boarding-apply-page__label">{{ t('boarding.contactPhone') }}</text>
              <input
                v-model="form.contact_phone"
                class="boarding-apply-page__input"
                type="number"
                maxlength="11"
                :placeholder="t('boarding.pleaseFill')"
                placeholder-class="boarding-apply-page__placeholder" />
            </view>

            <view class="boarding-apply-page__field">
              <text class="boarding-apply-page__label">{{ t('boarding.companion') }}</text>
              <input
                v-model="form.companions"
                class="boarding-apply-page__input"
                :placeholder="t('boarding.pleaseFill')"
                placeholder-class="boarding-apply-page__placeholder" />
            </view>

            <view class="boarding-apply-page__remark">
              <text class="boarding-apply-page__label">{{ t('boarding.remark') }}</text>
              <textarea
                v-model="form.remark"
                class="boarding-apply-page__textarea"
                maxlength="300"
                :placeholder="t('boarding.remarkPlaceholder')"
                placeholder-class="boarding-apply-page__placeholder" />
            </view>
          </view>

          <view class="boarding-apply-page__spacer" />
        </scroll-view>

        <view class="boarding-apply-page__footer">
          <button
            class="boarding-apply-page__submit boarding-apply-page__submit--active motion-pressable"
            :loading="submitting"
            :disabled="submitting"
            @tap="handleSubmit">
            {{ t('boarding.confirmSubmit') }}
          </button>
        </view>
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { boardingApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useStudentContext } from '@/composables/use-student-context'
import type { BoardingPickupSubmitPayload } from '@/types/modules/boarding'
import { authNavigateBack } from '@/utils/auth-router'
import { onLoad } from '@dcloudio/uni-app'
import { computed, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const PICKUP_TYPES = [
  { value: 1, labelKey: 'boarding.pickupLeave' },
  { value: 2, labelKey: 'boarding.pickupReturn' }
] as const

const TRAFFIC_TYPES = [
  { value: 1, labelKey: 'boarding.typePlane' },
  { value: 2, labelKey: 'boarding.typeHsr' },
  { value: 3, labelKey: 'boarding.typeTrain' }
] as const

const PHONE_PATTERN = /^\d{11}$/

const { t } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const initializing = ref(true)
const initError = ref('')
const submitting = ref(false)
const pickupTypeIndex = ref(-1)
const trafficTypeIndex = ref(-1)

const form = reactive({
  pickup_type: 0,
  arrive_date: '',
  arrive_time: '',
  traffic_type: 0,
  traffic_no: '',
  pickup_location: '',
  contact_phone: '',
  companions: '',
  remark: ''
})

const today = computed(() => {
  const now = new Date()
  const month = `${now.getMonth() + 1}`.padStart(2, '0')
  const day = `${now.getDate()}`.padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
})

const pickupTypeLabels = computed(() => PICKUP_TYPES.map((item) => t(item.labelKey)))
const trafficTypeLabels = computed(() => TRAFFIC_TYPES.map((item) => t(item.labelKey)))

const pickupTypeDisplay = computed(() =>
  pickupTypeIndex.value >= 0 ? pickupTypeLabels.value[pickupTypeIndex.value] : ''
)

const trafficTypeDisplay = computed(() =>
  trafficTypeIndex.value >= 0 ? trafficTypeLabels.value[trafficTypeIndex.value] : ''
)

function getAdmissionNo() {
  const student = currentStudent.value
  return student?.admission_no || student?.admissonNo || ''
}

function isAtLeast24HoursInAdvance(): boolean {
  const { arrive_date, arrive_time } = form
  if (!arrive_date || !arrive_time) {
    return true
  }
  const arriveTs = Date.parse(`${String(arrive_date).replace(/-/g, '/')} ${arrive_time}:00`)
  if (Number.isNaN(arriveTs)) {
    return true
  }
  return arriveTs - Date.now() >= 24 * 60 * 60 * 1000
}

function validateForm(): string {
  if (!form.pickup_type) {
    return t('boarding.pickupTypeRequired')
  }
  if (!form.arrive_date) {
    return t('boarding.arriveDateRequired')
  }
  if (!form.arrive_time) {
    return t('boarding.arriveTimeRequired')
  }
  if (!form.traffic_type) {
    return t('boarding.trafficTypeRequired')
  }
  if (!form.pickup_location.trim()) {
    return t('boarding.pickupLocationRequired')
  }
  const phone = form.contact_phone.trim()
  if (!phone) {
    return t('boarding.phoneRequired')
  }
  if (!PHONE_PATTERN.test(phone)) {
    return t('boarding.phoneInvalid')
  }
  return ''
}

async function initPage() {
  initializing.value = true
  initError.value = ''

  if (!currentStudent.value) {
    await fetchStudents().catch(() => undefined)
  }

  if (!getAdmissionNo()) {
    initError.value = t('boarding.loadError')
  }

  initializing.value = false
}

function handlePickupTypeChange(event: { detail: { value: string | number } }) {
  const index = Number(event.detail.value)
  pickupTypeIndex.value = index
  form.pickup_type = PICKUP_TYPES[index]?.value ?? 0
}

function handleTrafficTypeChange(event: { detail: { value: string | number } }) {
  const index = Number(event.detail.value)
  trafficTypeIndex.value = index
  form.traffic_type = TRAFFIC_TYPES[index]?.value ?? 0
}

function handleDateChange(event: { detail: { value: string } }) {
  form.arrive_date = event.detail.value
}

function handleTimeChange(event: { detail: { value: string } }) {
  form.arrive_time = event.detail.value
}

async function handleSubmit() {
  if (submitting.value) {
    return
  }

  const formError = validateForm()
  if (formError) {
    uni.showToast({ title: formError, icon: 'none' })
    return
  }
  if (!isAtLeast24HoursInAdvance()) {
    uni.showToast({ title: t('boarding.submit24hRequired'), icon: 'none' })
    return
  }

  const admissionNo = getAdmissionNo()
  if (!admissionNo) {
    uni.showToast({ title: t('boarding.loadError'), icon: 'none' })
    return
  }

  submitting.value = true
  try {
    const payload: BoardingPickupSubmitPayload = {
      admission_no: admissionNo,
      pickup_type: form.pickup_type,
      arrive_date: form.arrive_date,
      arrive_time: form.arrive_time,
      traffic_type: form.traffic_type,
      pickup_location: form.pickup_location.trim(),
      contact_phone: form.contact_phone.trim()
    }
    if (form.traffic_no.trim()) {
      payload.traffic_no = form.traffic_no.trim()
    }
    if (form.companions.trim()) {
      payload.companions = form.companions.trim()
    }
    if (form.remark.trim()) {
      payload.remark = form.remark.trim()
    }

    const response = await boardingApi.submit.post(payload)
    if (response.code !== 0 || !response.data) {
      throw new Error(response.message || t('boarding.submitError'))
    }

    uni.showToast({
      title: t('boarding.submitSuccess'),
      icon: 'none',
      complete: () => {
        authNavigateBack()
      }
    })
  } catch (submitError) {
    uni.showToast({
      title: submitError instanceof Error ? submitError.message : t('boarding.submitError'),
      icon: 'none'
    })
  } finally {
    submitting.value = false
  }
}

onLoad(() => {
  void initPage()
})
</script>

<style scoped lang="scss">
.boarding-apply-page {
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

  &__tip {
    display: flex;
    align-items: center;
    min-height: 88rpx;
    padding: 16rpx 20rpx;
    background: #e8f5e9;
    box-sizing: border-box;
  }

  &__tip-text {
    font-size: 28rpx;
    line-height: 1.5;
    color: #73c37a;
  }

  &__card {
    margin: 20rpx;
    padding: 0 30rpx 30rpx;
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

  &__picker {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: flex-end;
    min-width: 0;
  }

  &__picker-value {
    flex: 1;
    min-width: 0;
    margin-right: 8rpx;
    font-size: 28rpx;
    color: #333;
    text-align: right;

    &--placeholder {
      color: #999;
    }
  }

  &__arrow {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
  }

  &__input {
    flex: 1;
    min-width: 0;
    font-size: 28rpx;
    color: #333;
    text-align: right;
  }

  &__placeholder {
    color: #999;
  }

  &__remark {
    padding-top: 30rpx;
  }

  &__textarea {
    width: 100%;
    height: 204rpx;
    margin-top: 20rpx;
    padding: 20rpx;
    font-size: 28rpx;
    color: #333;
    border: 1rpx solid #ececec;
    border-radius: 10rpx;
    box-sizing: border-box;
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

  &__submit {
    height: 100rpx;
    font-size: 36rpx;
    line-height: 100rpx;
    color: rgba(255, 255, 255, 0.55);
    background: rgba(42, 63, 84, 0.83);
    border: none;
    border-radius: 50rpx;

    &--active {
      color: #fff;
      background: #2a3f54;
    }

    &::after {
      border: none;
    }
  }
}
</style>
