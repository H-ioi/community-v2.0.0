<template>
  <view class="science-city-visit-page">
    <page-nav-bar title-key="appointment.scienceCityTitle" variant="light" />

    <auth-gate>
      <page-skeleton v-if="initializing" />

      <error-state
        v-else-if="initError"
        :title="t('appointment.loadError')"
        :description="initError"
        @retry="initPage" />

      <view v-else class="science-city-visit-page__body">
        <scroll-view class="science-city-visit-page__scroll" scroll-y :show-scrollbar="false">
          <text class="science-city-visit-page__section-title">
            {{ t('appointment.intervieweeSection') }}
          </text>
          <view class="science-city-visit-page__card">
            <view class="science-city-visit-page__field">
              <text class="science-city-visit-page__label">
                {{ t('appointment.intervieweePhone') }}
              </text>
              <input
                v-model="interviewee.phone"
                class="science-city-visit-page__input"
                type="number"
                maxlength="11"
                :placeholder="t('appointment.pleaseFill')"
                placeholder-class="science-city-visit-page__placeholder" />
              <button
                class="science-city-visit-page__search-btn motion-pressable"
                size="mini"
                :loading="searching"
                :disabled="searching"
                @tap="searchInterviewee">
                {{ t('appointment.search') }}
              </button>
            </view>
            <view class="science-city-visit-page__field">
              <text class="science-city-visit-page__label">
                {{ t('appointment.intervieweeName') }}
              </text>
              <text class="science-city-visit-page__value">{{ interviewee.name || '--' }}</text>
            </view>
          </view>

          <text class="science-city-visit-page__section-title">
            {{ t('appointment.visitingSection') }}
          </text>
          <view class="science-city-visit-page__card">
            <view class="science-city-visit-page__field">
              <text class="science-city-visit-page__label">{{ t('appointment.mainVisitor') }}</text>
              <input
                v-model="form.v_name"
                class="science-city-visit-page__input"
                maxlength="40"
                :placeholder="t('appointment.pleaseFill')"
                placeholder-class="science-city-visit-page__placeholder" />
            </view>
            <view class="science-city-visit-page__field">
              <text class="science-city-visit-page__label">
                {{ t('appointment.intervieweePhone') }}
              </text>
              <input
                v-model="form.v_phone"
                class="science-city-visit-page__input"
                type="number"
                maxlength="11"
                :placeholder="t('appointment.pleaseFill')"
                placeholder-class="science-city-visit-page__placeholder" />
            </view>
            <view class="science-city-visit-page__field">
              <text class="science-city-visit-page__label">
                {{ t('appointment.certificateNumber') }}
              </text>
              <input
                v-model="form.v_certificateNumber"
                class="science-city-visit-page__input"
                maxlength="40"
                :placeholder="t('appointment.pleaseFill')"
                placeholder-class="science-city-visit-page__placeholder" />
            </view>
            <view class="science-city-visit-page__field">
              <text class="science-city-visit-page__label">{{ t('appointment.company') }}</text>
              <input
                v-model="form.v_dw"
                class="science-city-visit-page__input"
                maxlength="40"
                :placeholder="t('appointment.pleaseFill')"
                placeholder-class="science-city-visit-page__placeholder" />
            </view>
            <view class="science-city-visit-page__field">
              <text class="science-city-visit-page__label">{{ t('appointment.plateNumber') }}</text>
              <input
                v-model="form.v_plateNumber"
                class="science-city-visit-page__input"
                maxlength="10"
                :placeholder="t('appointment.pleaseFill')"
                placeholder-class="science-city-visit-page__placeholder" />
            </view>
            <view class="science-city-visit-page__field">
              <text class="science-city-visit-page__label">
                {{ t('appointment.visitingDate') }}
              </text>
              <picker
                mode="date"
                :value="form.visiting_date || today"
                :start="today"
                @change="handleDateChange">
                <view class="science-city-visit-page__picker">
                  <text
                    class="science-city-visit-page__picker-value"
                    :class="{
                      'science-city-visit-page__picker-value--placeholder': !form.visiting_date
                    }">
                    {{ form.visiting_date || t('appointment.pleaseSelectDate') }}
                  </text>
                  <app-icon
                    icon="right-copy"
                    color="#B8BDC7"
                    size="32rpx"
                    class="science-city-visit-page__arrow" />
                </view>
              </picker>
            </view>
            <view class="science-city-visit-page__field">
              <text class="science-city-visit-page__label">
                {{ t('appointment.visitingTime') }}
              </text>
              <picker
                mode="time"
                :value="form.v_timeStr || '09:00'"
                @change="handleVisitTimeChange">
                <view class="science-city-visit-page__picker">
                  <text
                    class="science-city-visit-page__picker-value"
                    :class="{
                      'science-city-visit-page__picker-value--placeholder': !form.v_timeStr
                    }">
                    {{ form.v_timeStr || t('appointment.pleaseSelectTime') }}
                  </text>
                  <app-icon
                    icon="right-copy"
                    color="#B8BDC7"
                    size="32rpx"
                    class="science-city-visit-page__arrow" />
                </view>
              </picker>
            </view>
            <view class="science-city-visit-page__field">
              <text class="science-city-visit-page__label">
                {{ t('appointment.departureTime') }}
              </text>
              <picker
                mode="time"
                :value="form.v_lvTimeStr || '18:00'"
                @change="handleDepartureTimeChange">
                <view class="science-city-visit-page__picker">
                  <text
                    class="science-city-visit-page__picker-value"
                    :class="{
                      'science-city-visit-page__picker-value--placeholder': !form.v_lvTimeStr
                    }">
                    {{ form.v_lvTimeStr || t('appointment.pleaseSelectTime') }}
                  </text>
                  <app-icon
                    icon="right-copy"
                    color="#B8BDC7"
                    size="32rpx"
                    class="science-city-visit-page__arrow" />
                </view>
              </picker>
            </view>
            <view class="science-city-visit-page__field science-city-visit-page__field--stepper">
              <text class="science-city-visit-page__label">
                {{ t('appointment.visitorCount') }}
              </text>
              <view class="science-city-visit-page__stepper">
                <view
                  class="science-city-visit-page__stepper-btn motion-pressable"
                  :class="{
                    'science-city-visit-page__stepper-btn--disabled': form.v_personSum <= 1
                  }"
                  @tap="decreaseVisitorCount">
                  −
                </view>
                <text class="science-city-visit-page__stepper-value">{{ form.v_personSum }}</text>
                <view
                  class="science-city-visit-page__stepper-btn motion-pressable"
                  :class="{
                    'science-city-visit-page__stepper-btn--disabled': form.v_personSum >= 5
                  }"
                  @tap="increaseVisitorCount">
                  +
                </view>
              </view>
            </view>
          </view>

          <template v-if="form.followVisitors.length > 0">
            <text class="science-city-visit-page__section-title">
              {{ t('appointment.followVisitorSection') }}
            </text>
            <view
              v-for="(followVisitor, index) in form.followVisitors"
              :key="`follow-${index}`"
              class="science-city-visit-page__card science-city-visit-page__card--follow">
              <text class="science-city-visit-page__follow-title">
                {{ t('appointment.followVisitorLabel', { index: index + 1 }) }}
              </text>
              <view class="science-city-visit-page__field">
                <text class="science-city-visit-page__label">
                  {{ t('appointment.intervieweeName') }}
                </text>
                <input
                  v-model="followVisitor.v_name"
                  class="science-city-visit-page__input"
                  maxlength="40"
                  :placeholder="t('appointment.pleaseFill')"
                  placeholder-class="science-city-visit-page__placeholder" />
              </view>
              <view class="science-city-visit-page__field">
                <text class="science-city-visit-page__label">
                  {{ t('appointment.intervieweePhone') }}
                </text>
                <input
                  v-model="followVisitor.v_phone"
                  class="science-city-visit-page__input"
                  type="number"
                  maxlength="11"
                  :placeholder="t('appointment.pleaseFill')"
                  placeholder-class="science-city-visit-page__placeholder" />
              </view>
              <view class="science-city-visit-page__field">
                <text class="science-city-visit-page__label">
                  {{ t('appointment.certificateNumber') }}
                </text>
                <input
                  v-model="followVisitor.v_certificateNumber"
                  class="science-city-visit-page__input"
                  maxlength="40"
                  :placeholder="t('appointment.pleaseFill')"
                  placeholder-class="science-city-visit-page__placeholder" />
              </view>
              <view class="science-city-visit-page__field">
                <text class="science-city-visit-page__label">
                  {{ t('appointment.plateNumber') }}
                </text>
                <input
                  v-model="followVisitor.v_plateNumber"
                  class="science-city-visit-page__input"
                  maxlength="10"
                  :placeholder="t('appointment.pleaseFill')"
                  placeholder-class="science-city-visit-page__placeholder" />
              </view>
            </view>
          </template>

          <view class="science-city-visit-page__spacer" />
        </scroll-view>

        <view class="science-city-visit-page__footer">
          <button
            class="science-city-visit-page__submit motion-pressable"
            :loading="submitting"
            :disabled="submitting"
            @tap="handleSubmit">
            {{ t('appointment.submitAppointment') }}
          </button>
        </view>
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { appointmentApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useAuth } from '@/composables/use-auth'
import type { ScienceCityFollowVisitor } from '@/types/modules/appointment'
import { authNavigateBack } from '@/utils/auth-router'
import { onShow } from '@dcloudio/uni-app'
import { reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const MAX_VISITOR_COUNT = 5
const DEFAULT_VISIT_REASON = '参观'
const PHONE_PATTERN = /^\d{11}$/

function createFollowVisitor(): ScienceCityFollowVisitor {
  return {
    v_name: '',
    v_phone: '',
    v_certificateNumber: '',
    v_plateNumber: ''
  }
}

function formatToday() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

function timeToMinutes(value: string) {
  const [hourText, minuteText] = value.split(':')
  const hour = Number(hourText)
  const minute = Number(minuteText)
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) {
    return -1
  }
  return hour * 100 + minute
}

const { t } = useI18n()
const { profile, restoreSession } = useAuth()

const initializing = ref(true)
const initError = ref('')
const searching = ref(false)
const submitting = ref(false)
const today = formatToday()

const interviewee = reactive({
  phone: '',
  name: ''
})

const form = reactive({
  isv_id: '' as string | number,
  v_name: '',
  v_phone: '',
  v_certificateNumber: '',
  v_dw: '',
  v_personSum: 1,
  v_reason: DEFAULT_VISIT_REASON,
  visiting_date: '',
  v_timeStr: '',
  v_lvTimeStr: '',
  v_plateNumber: '',
  followVisitors: [] as ScienceCityFollowVisitor[]
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('appointment.scienceCityTitle') })
  void initPage()
})

async function initPage() {
  initializing.value = true
  initError.value = ''
  try {
    await restoreSession()
    if (!profile.value?.id) {
      initError.value = t('appointment.parentRequired')
    }
  } catch {
    initError.value = t('appointment.loadError')
  } finally {
    initializing.value = false
  }
}

function handleDateChange(event: { detail: { value: string } }) {
  form.visiting_date = event.detail.value
}

function handleVisitTimeChange(event: { detail: { value: string } }) {
  form.v_timeStr = event.detail.value
}

function handleDepartureTimeChange(event: { detail: { value: string } }) {
  form.v_lvTimeStr = event.detail.value
}

function increaseVisitorCount() {
  if (form.v_personSum >= MAX_VISITOR_COUNT) {
    return
  }
  form.v_personSum += 1
  form.followVisitors.push(createFollowVisitor())
}

function decreaseVisitorCount() {
  if (form.v_personSum <= 1) {
    return
  }
  form.v_personSum -= 1
  form.followVisitors.pop()
}

async function searchInterviewee() {
  const phone = interviewee.phone.trim()
  if (!phone) {
    uni.showToast({ title: t('appointment.mainVisitorPhoneRequired'), icon: 'none' })
    return
  }
  if (!PHONE_PATTERN.test(phone)) {
    uni.showToast({ title: t('appointment.intervieweePhoneError'), icon: 'none' })
    return
  }

  searching.value = true
  try {
    const response = await appointmentApi.getPersonByPhone.post(phone)
    if (response.code !== 0 || !response.data) {
      uni.showToast({
        title: response.message || t('appointment.intervieweePhoneError'),
        icon: 'none'
      })
      interviewee.name = ''
      form.isv_id = ''
      return
    }
    interviewee.name = response.data.name
    form.isv_id = response.data.id
  } finally {
    searching.value = false
  }
}

function validateForm(): string | null {
  if (!form.isv_id) {
    return t('appointment.intervieweeRequired')
  }
  if (!form.v_name.trim()) {
    return t('appointment.mainVisitorRequired')
  }
  if (form.v_name.trim().length > 40) {
    return t('appointment.mainVisitorMax')
  }
  if (!form.v_phone.trim()) {
    return t('appointment.mainVisitorPhoneRequired')
  }
  if (!PHONE_PATTERN.test(form.v_phone.trim())) {
    return t('appointment.mainVisitorPhoneError')
  }
  if (!form.v_certificateNumber.trim()) {
    return t('appointment.mainVisitorCertificateRequired')
  }
  if (form.v_certificateNumber.trim().length > 40) {
    return t('appointment.mainVisitorCertificateMax')
  }
  if (!form.v_dw.trim()) {
    return t('appointment.mainVisitorCompanyRequired')
  }
  if (form.v_dw.trim().length > 40) {
    return t('appointment.mainVisitorCompanyMax')
  }
  if (form.v_plateNumber.trim().length > 10) {
    return t('appointment.mainVisitorPlateMax')
  }
  if (!form.visiting_date) {
    return t('appointment.visitingDateRequired')
  }
  if (!form.v_timeStr) {
    return t('appointment.visitingTimeRequired')
  }
  if (!form.v_lvTimeStr) {
    return t('appointment.departureTimeRequired')
  }
  if (timeToMinutes(form.v_lvTimeStr) < timeToMinutes(form.v_timeStr)) {
    return t('appointment.departureBeforeVisit')
  }

  for (let index = 0; index < form.followVisitors.length; index += 1) {
    const followVisitor = form.followVisitors[index]
    const prefix = t('appointment.followVisitorErrorPrefix', { index: index + 1 })
    if (!followVisitor.v_name.trim()) {
      return `${prefix} ${t('appointment.followNameRequired')}`
    }
    if (followVisitor.v_name.trim().length > 40) {
      return `${prefix} ${t('appointment.followNameMax')}`
    }
    if (!followVisitor.v_phone.trim()) {
      return `${prefix} ${t('appointment.followPhoneRequired')}`
    }
    if (!PHONE_PATTERN.test(followVisitor.v_phone.trim())) {
      return `${prefix} ${t('appointment.followPhoneError')}`
    }
    if (!followVisitor.v_certificateNumber.trim()) {
      return `${prefix} ${t('appointment.followCertificateRequired')}`
    }
    if (followVisitor.v_certificateNumber.trim().length > 40) {
      return `${prefix} ${t('appointment.followCertificateMax')}`
    }
    if (followVisitor.v_plateNumber.trim().length > 10) {
      return `${prefix} ${t('appointment.followPlateMax')}`
    }
  }

  return null
}

async function handleSubmit() {
  const validationError = validateForm()
  if (validationError) {
    uni.showToast({ title: validationError, icon: 'none' })
    return
  }

  const parentId = profile.value?.id
  if (!parentId) {
    uni.showToast({ title: t('appointment.parentRequired'), icon: 'none' })
    return
  }

  const payload = {
    isv_id: form.isv_id,
    v_name: form.v_name.trim(),
    v_phone: form.v_phone.trim(),
    v_certificateNumber: form.v_certificateNumber.trim(),
    v_dw: form.v_dw.trim(),
    v_personSum: form.v_personSum,
    v_reason: form.v_reason,
    v_timeStr: `${form.visiting_date} ${form.v_timeStr}:00`,
    v_lvTimeStr: `${form.visiting_date} ${form.v_lvTimeStr}:00`,
    v_plateNumber: form.v_plateNumber.trim(),
    faceFile: '',
    followVisitors: form.followVisitors.map((item) => ({
      v_name: item.v_name.trim(),
      v_phone: item.v_phone.trim(),
      v_certificateNumber: item.v_certificateNumber.trim(),
      v_plateNumber: item.v_plateNumber.trim()
    })),
    visitorType: 0
  }

  submitting.value = true
  try {
    const appointmentResponse = await appointmentApi.createVisitorAppointment.post(payload)
    if (appointmentResponse.code !== 0 || !appointmentResponse.data) {
      uni.showToast({
        title: appointmentResponse.message || t('appointment.submitFailed'),
        icon: 'none'
      })
      return
    }

    const saveResponse = await appointmentApi.save.post({
      parentid: parentId,
      cardid: appointmentResponse.data,
      phone: payload.v_phone,
      certificate_number: payload.v_certificateNumber
    })
    if (saveResponse.code !== 0 || !saveResponse.data) {
      uni.showToast({
        title: saveResponse.message || t('appointment.submitFailed'),
        icon: 'none'
      })
      return
    }

    uni.showToast({
      title: t('appointment.reservationCompleted'),
      icon: 'none',
      duration: 2000,
      complete: () => {
        authNavigateBack()
      }
    })
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped lang="scss">
.science-city-visit-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #f6f6f6;

  &__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }

  &__scroll {
    flex: 1;
    height: 0;
    padding: 0 30rpx;
    box-sizing: border-box;
  }

  &__section-title {
    display: block;
    margin: 30rpx 0 16rpx;
    font-size: 28rpx;
    line-height: 40rpx;
    color: #666;
  }

  &__card {
    padding: 0 24rpx;
    background: #fff;
    border-radius: 12rpx;
    box-sizing: border-box;

    &--follow {
      margin-bottom: 20rpx;
      padding-top: 20rpx;
    }
  }

  &__follow-title {
    display: block;
    padding: 8rpx 0 12rpx;
    font-size: 28rpx;
    font-weight: 600;
    color: #333;
  }

  &__field {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 100rpx;
    border-bottom: 1rpx solid #ececec;
    box-sizing: border-box;

    &:last-child {
      border-bottom: none;
    }

    &--stepper {
      padding: 12rpx 0;
    }
  }

  &__label {
    flex-shrink: 0;
    max-width: 220rpx;
    margin-right: 16rpx;
    font-size: 28rpx;
    color: #333;
  }

  &__value {
    flex: 1;
    font-size: 28rpx;
    color: #666;
    text-align: right;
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

  &__search-btn {
    flex-shrink: 0;
    margin-left: 16rpx;
    padding: 0 20rpx;
    font-size: 24rpx;
    line-height: 56rpx;
    color: #fff;
    background: #2a3f54;
    border: none;
    border-radius: 8rpx;

    &::after {
      border: none;
    }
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

  &__stepper {
    display: flex;
    align-items: center;
    margin-left: auto;
  }

  &__stepper-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 56rpx;
    height: 56rpx;
    font-size: 32rpx;
    color: #2a3f54;
    background: #f0f2f5;
    border-radius: 8rpx;

    &--disabled {
      color: #ccc;
    }
  }

  &__stepper-value {
    min-width: 48rpx;
    margin: 0 16rpx;
    font-size: 30rpx;
    color: #333;
    text-align: center;
  }

  &__spacer {
    height: 160rpx;
  }

  &__footer {
    flex-shrink: 0;
    padding: 16rpx 30rpx calc(16rpx + env(safe-area-inset-bottom));
    background: #f6f6f6;
    box-sizing: border-box;
  }

  &__submit {
    height: 100rpx;
    font-size: 36rpx;
    line-height: 100rpx;
    color: #fff;
    background: #2a3f54;
    border: none;
    border-radius: 50rpx;

    &::after {
      border: none;
    }
  }
}
</style>
