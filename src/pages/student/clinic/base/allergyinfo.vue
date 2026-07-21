<template>
  <view class="clinic-allergy-page">
    <page-nav-bar title-key="nav.clinicAllergyTitle" variant="light" />

    <auth-gate>
      <page-skeleton v-if="initializing" />

      <error-state
        v-else-if="initError"
        :title="t('clinic.loadError')"
        :description="initError"
        @retry="initPage" />

      <view v-else class="clinic-allergy-page__body">
        <text class="clinic-allergy-page__tip">{{ t('clinic.requiredTip') }}</text>

        <scroll-view class="clinic-allergy-page__scroll" scroll-y :show-scrollbar="false">
          <view class="clinic-allergy-page__card">
            <view class="clinic-allergy-page__row">
              <text class="clinic-allergy-page__label">{{ t('clinic.fieldHeight') }}</text>
              <view class="clinic-allergy-page__value clinic-allergy-page__value--input">
                <input
                  v-model="form.height"
                  class="clinic-allergy-page__input"
                  type="digit"
                  :placeholder="t('clinic.pleaseInput')"
                  placeholder-class="clinic-allergy-page__placeholder" />
                <text class="clinic-allergy-page__unit">cm</text>
              </view>
            </view>

            <view class="clinic-allergy-page__row">
              <text class="clinic-allergy-page__label">{{ t('clinic.fieldWeight') }}</text>
              <view class="clinic-allergy-page__value clinic-allergy-page__value--input">
                <input
                  v-model="form.weight"
                  class="clinic-allergy-page__input"
                  type="digit"
                  :placeholder="t('clinic.pleaseInput')"
                  placeholder-class="clinic-allergy-page__placeholder" />
                <text class="clinic-allergy-page__unit">kg</text>
              </view>
            </view>

            <picker
              class="clinic-allergy-page__picker"
              mode="selector"
              :range="visionOptions"
              :value="leftVisionIndex"
              @change="handleLeftVisionChange">
              <view class="clinic-allergy-page__row clinic-allergy-page__row--tap">
                <text class="clinic-allergy-page__label">{{ t('clinic.fieldLeftVision') }}</text>
                <view class="clinic-allergy-page__value clinic-allergy-page__value--arrow">
                  <text :class="{ 'clinic-allergy-page__placeholder': !form.leftVision }">
                    {{ form.leftVision || t('clinic.pleaseSelect') }}
                  </text>
                  <app-icon
                    icon="right-copy"
                    color="#B8BDC7"
                    size="32rpx"
                    class="clinic-allergy-page__arrow" />
                </view>
              </view>
            </picker>

            <picker
              class="clinic-allergy-page__picker"
              mode="selector"
              :range="visionOptions"
              :value="rightVisionIndex"
              @change="handleRightVisionChange">
              <view class="clinic-allergy-page__row clinic-allergy-page__row--tap">
                <text class="clinic-allergy-page__label">{{ t('clinic.fieldRightVision') }}</text>
                <view class="clinic-allergy-page__value clinic-allergy-page__value--arrow">
                  <text :class="{ 'clinic-allergy-page__placeholder': !form.rightVision }">
                    {{ form.rightVision || t('clinic.pleaseSelect') }}
                  </text>
                  <app-icon
                    icon="right-copy"
                    color="#B8BDC7"
                    size="32rpx"
                    class="clinic-allergy-page__arrow" />
                </view>
              </view>
            </picker>

            <view class="clinic-allergy-page__row clinic-allergy-page__row--toggle">
              <text class="clinic-allergy-page__label">{{ t('clinic.fieldLeftHearing') }}</text>
              <view class="clinic-allergy-page__toggle-group">
                <view
                  class="clinic-allergy-page__toggle"
                  :class="{ 'clinic-allergy-page__toggle--on': form.leftHearingNormal === true }"
                  @tap.stop="setHearing('left', true)">
                  {{ t('clinic.normal') }}
                </view>
                <view
                  class="clinic-allergy-page__toggle"
                  :class="{ 'clinic-allergy-page__toggle--on': form.leftHearingNormal === false }"
                  @tap.stop="setHearing('left', false)">
                  {{ t('clinic.abnormal') }}
                </view>
              </view>
            </view>

            <view
              class="clinic-allergy-page__row clinic-allergy-page__row--toggle clinic-allergy-page__row--last">
              <text class="clinic-allergy-page__label">{{ t('clinic.fieldRightHearing') }}</text>
              <view class="clinic-allergy-page__toggle-group">
                <view
                  class="clinic-allergy-page__toggle"
                  :class="{ 'clinic-allergy-page__toggle--on': form.rightHearingNormal === true }"
                  @tap.stop="setHearing('right', true)">
                  {{ t('clinic.normal') }}
                </view>
                <view
                  class="clinic-allergy-page__toggle"
                  :class="{ 'clinic-allergy-page__toggle--on': form.rightHearingNormal === false }"
                  @tap.stop="setHearing('right', false)">
                  {{ t('clinic.abnormal') }}
                </view>
              </view>
            </view>
          </view>

          <view class="clinic-allergy-page__card clinic-allergy-page__card--last">
            <text class="clinic-allergy-page__section-title">{{ t('clinic.sectionAllergy') }}</text>

            <view
              v-for="(item, index) in allergyFields"
              :key="item.key"
              class="clinic-allergy-page__allergy-block"
              :class="{
                'clinic-allergy-page__allergy-block--last': index === allergyFields.length - 1
              }">
              <view class="clinic-allergy-page__row clinic-allergy-page__row--toggle">
                <text class="clinic-allergy-page__label clinic-allergy-page__label--multi">
                  {{ item.label }}
                </text>
                <view class="clinic-allergy-page__toggle-group">
                  <view
                    class="clinic-allergy-page__toggle"
                    :class="{ 'clinic-allergy-page__toggle--on': allergyFlags[item.key] === 1 }"
                    @tap.stop="setAllergyFlag(item.key, 1)">
                    {{ t('clinic.has') }}
                  </view>
                  <view
                    class="clinic-allergy-page__toggle"
                    :class="{ 'clinic-allergy-page__toggle--on': allergyFlags[item.key] === 0 }"
                    @tap.stop="setAllergyFlag(item.key, 0)">
                    {{ t('clinic.notHas') }}
                  </view>
                </view>
              </view>
              <view
                v-if="allergyFlags[item.key] === 1"
                class="clinic-allergy-page__field-wrap"
                :class="{
                  'clinic-allergy-page__field-wrap--last': index === allergyFields.length - 1
                }">
                <textarea
                  v-model="allergyTexts[item.key]"
                  class="clinic-allergy-page__textarea"
                  maxlength="300"
                  :placeholder="t('clinic.allergyPlaceholder')"
                  placeholder-class="clinic-allergy-page__placeholder"
                  @input="markUserEdited" />
              </view>
            </view>
          </view>

          <view class="clinic-allergy-page__spacer" />
        </scroll-view>

        <view class="clinic-allergy-page__footer">
          <button
            class="clinic-allergy-page__submit"
            :class="{ 'clinic-allergy-page__submit--disabled': !submitButtonActive }"
            :disabled="submitting"
            :loading="submitting"
            @tap="handleSubmit">
            {{ hasSavedBasic ? t('clinic.updateInfo') : t('clinic.confirmSubmit') }}
          </button>
        </view>
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { clinicApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useStudentContext } from '@/composables/use-student-context'
import type { ClinicBasicMedicalInfo } from '@/types/modules/clinic'
import { onShow } from '@dcloudio/uni-app'
import { computed, nextTick, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'

type AllergyKey = 'drugAllergy' | 'foodAllergy' | 'contactAllergy' | 'otherAllergy'

const VISION_OPTIONS = Array.from({ length: 14 }, (_, index) => ((40 + index) / 10).toFixed(1))
const ALLERGY_DISPLAY_KEYS: AllergyKey[] = ['drugAllergy', 'foodAllergy', 'contactAllergy']
const ALLERGY_KEYS: AllergyKey[] = [...ALLERGY_DISPLAY_KEYS, 'otherAllergy']

const { t } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const initializing = ref(false)
const initError = ref('')
const submitting = ref(false)
const hasSavedBasic = ref(false)
/** 接口回填快照，对齐旧 allergyinfo isDirty */
const initialSnapshot = ref('')
const userEdited = ref(false)

const form = reactive({
  height: '',
  weight: '',
  leftVision: '',
  rightVision: '',
  leftHearingNormal: null as boolean | null,
  rightHearingNormal: null as boolean | null
})

const allergyFlags = reactive<Record<AllergyKey, number | null>>({
  drugAllergy: null,
  foodAllergy: null,
  contactAllergy: null,
  otherAllergy: null
})

const allergyTexts = reactive<Record<AllergyKey, string>>({
  drugAllergy: '',
  foodAllergy: '',
  contactAllergy: '',
  otherAllergy: ''
})

const allergyFields = computed(() => [
  { key: 'drugAllergy' as const, label: t('clinic.drugAllergy') },
  { key: 'foodAllergy' as const, label: t('clinic.foodAllergy') },
  { key: 'contactAllergy' as const, label: t('clinic.contactAllergy') }
])

const visionOptions = VISION_OPTIONS

const leftVisionIndex = computed(() => Math.max(0, VISION_OPTIONS.indexOf(form.leftVision)))
const rightVisionIndex = computed(() => Math.max(0, VISION_OPTIONS.indexOf(form.rightVision)))

const canSubmit = computed(() => validateForm(false))

const isDirty = computed(() => {
  if (userEdited.value) {
    return true
  }
  if (!initialSnapshot.value) {
    return false
  }
  return snapshotFormState() !== initialSnapshot.value
})

const submitButtonActive = computed(() => isDirty.value && canSubmit.value)

function snapshotFormState(): string {
  const allergyInfoNorm: Record<string, number> = {}
  const allergyTextNorm: Record<string, string> = {}
  for (const key of ALLERGY_KEYS) {
    allergyInfoNorm[key] = allergyFlags[key] === 1 ? 1 : 0
    allergyTextNorm[key] = String(allergyTexts[key] ?? '').trim()
  }
  return JSON.stringify({
    form: {
      height: String(form.height ?? '').trim(),
      weight: String(form.weight ?? '').trim(),
      leftVision: String(form.leftVision ?? '').trim(),
      rightVision: String(form.rightVision ?? '').trim(),
      leftHearingNormal:
        form.leftHearingNormal === true ? true : form.leftHearingNormal === false ? false : null,
      rightHearingNormal:
        form.rightHearingNormal === true ? true : form.rightHearingNormal === false ? false : null
    },
    allergyInfo: allergyInfoNorm,
    allergyText: allergyTextNorm
  })
}

function markUserEdited() {
  if (initialSnapshot.value) {
    userEdited.value = true
  }
}

async function scheduleBaselineCapture() {
  const editedDuringLoad = userEdited.value
  initialSnapshot.value = ''
  userEdited.value = false
  await nextTick()
  await nextTick()
  initialSnapshot.value = snapshotFormState()
  if (editedDuringLoad) {
    userEdited.value = true
  }
}

function getAdmissionNo(): string {
  const student = currentStudent.value
  return student?.admission_no || student?.admissonNo || ''
}

function parseHearing(value: unknown): boolean | null {
  if (value === null || value === undefined || value === '') {
    return null
  }
  if (value === true || value === 1 || value === '1' || value === '正常') {
    return true
  }
  if (value === false || value === 0 || value === '0' || value === '不正常') {
    return false
  }
  return null
}

function hearingToApiString(normal: boolean | null): string {
  if (normal === true) {
    return '正常'
  }
  if (normal === false) {
    return '不正常'
  }
  return ''
}

function allergyYes(value: unknown): number {
  if (value == null || value === '') {
    return 0
  }
  if (typeof value === 'string') {
    return value.trim() ? 1 : 0
  }
  return value ? 1 : 0
}

function applyBasicInfo(data: ClinicBasicMedicalInfo | null) {
  form.height = data?.height?.trim() || ''
  form.weight = data?.weight?.trim() || ''
  form.leftVision = data?.leftVision?.trim() || ''
  form.rightVision = data?.rightVision?.trim() || ''
  form.leftHearingNormal = parseHearing(data?.leftEar)
  form.rightHearingNormal = parseHearing(data?.rightEar)

  allergyFlags.drugAllergy = allergyYes(data?.drugAllergy)
  allergyFlags.foodAllergy = allergyYes(data?.foodAllergy)
  allergyFlags.contactAllergy = allergyYes(data?.contactAllergy)
  allergyFlags.otherAllergy = allergyYes(data?.otherAllergy)

  allergyTexts.drugAllergy = typeof data?.drugAllergy === 'string' ? data.drugAllergy : ''
  allergyTexts.foodAllergy = typeof data?.foodAllergy === 'string' ? data.foodAllergy : ''
  allergyTexts.contactAllergy = typeof data?.contactAllergy === 'string' ? data.contactAllergy : ''
  allergyTexts.otherAllergy = typeof data?.otherAllergy === 'string' ? data.otherAllergy : ''

  hasSavedBasic.value = Boolean(
    form.height ||
    form.weight ||
    form.leftVision ||
    form.rightVision ||
    form.leftHearingNormal !== null ||
    form.rightHearingNormal !== null ||
    data?.drugAllergy ||
    data?.foodAllergy ||
    data?.contactAllergy ||
    data?.otherAllergy
  )
}

function setHearing(side: 'left' | 'right', value: boolean) {
  if (side === 'left') {
    form.leftHearingNormal = value
  } else {
    form.rightHearingNormal = value
  }
  markUserEdited()
}

function handleLeftVisionChange(event: { detail: { value: string } }) {
  const index = Number(event.detail.value)
  form.leftVision = VISION_OPTIONS[index] || ''
  markUserEdited()
}

function handleRightVisionChange(event: { detail: { value: string } }) {
  const index = Number(event.detail.value)
  form.rightVision = VISION_OPTIONS[index] || ''
  markUserEdited()
}

function setAllergyFlag(key: AllergyKey, value: number) {
  allergyFlags[key] = value
  if (value === 0) {
    allergyTexts[key] = ''
  }
  markUserEdited()
}

function validateForm(showToast: boolean): boolean {
  if (!form.height.trim() || !form.weight.trim() || !form.leftVision || !form.rightVision) {
    if (showToast) {
      uni.showToast({ title: t('clinic.pleaseEnter'), icon: 'none' })
    }
    return false
  }
  if (form.leftHearingNormal === null || form.rightHearingNormal === null) {
    if (showToast) {
      uni.showToast({ title: t('clinic.pleaseSelect'), icon: 'none' })
    }
    return false
  }

  for (const item of allergyFields.value) {
    const flag = allergyFlags[item.key]
    if (flag !== 0 && flag !== 1) {
      if (showToast) {
        uni.showToast({ title: t('clinic.pleaseSelect'), icon: 'none' })
      }
      return false
    }
    if (flag === 1 && !allergyTexts[item.key].trim()) {
      if (showToast) {
        uni.showToast({ title: t('clinic.pleaseEnter'), icon: 'none' })
      }
      return false
    }
  }
  return true
}

async function initPage() {
  initializing.value = true
  initError.value = ''

  if (!currentStudent.value) {
    await fetchStudents().catch(() => undefined)
  }

  const admissionNo = getAdmissionNo()
  if (!admissionNo) {
    initializing.value = false
    initError.value = t('clinic.loadError')
    return
  }

  try {
    const response = await clinicApi.basicInfo.detail.post(admissionNo)
    if (response.code !== 0) {
      throw new Error(response.message || t('clinic.loadError'))
    }
    applyBasicInfo(response.data)
    await scheduleBaselineCapture()
  } catch (loadError) {
    initError.value = loadError instanceof Error ? loadError.message : t('clinic.loadError')
  } finally {
    initializing.value = false
  }
}

async function handleSubmit() {
  if (!isDirty.value) {
    uni.showToast({ title: t('clinic.pleaseEditFirst'), icon: 'none' })
    return
  }
  if (!validateForm(true)) {
    return
  }

  const admissionNo = getAdmissionNo()
  if (!admissionNo) {
    return
  }

  const yesText = (flag: number | null, key: AllergyKey): string | null => {
    if (flag !== 1) {
      return null
    }
    const text = allergyTexts[key].trim()
    return text || null
  }

  submitting.value = true
  uni.showLoading({ title: '', mask: true })
  try {
    const payload: ClinicBasicMedicalInfo = {
      admissionNo,
      height: form.height.trim(),
      weight: form.weight.trim(),
      leftVision: form.leftVision,
      rightVision: form.rightVision,
      leftEar: hearingToApiString(form.leftHearingNormal),
      rightEar: hearingToApiString(form.rightHearingNormal),
      drugAllergy: yesText(allergyFlags.drugAllergy, 'drugAllergy'),
      foodAllergy: yesText(allergyFlags.foodAllergy, 'foodAllergy'),
      contactAllergy: yesText(allergyFlags.contactAllergy, 'contactAllergy'),
      otherAllergy: yesText(allergyFlags.otherAllergy, 'otherAllergy')
    }

    const response = await clinicApi.basicInfo.submit.post(payload)
    if (response.code !== 0) {
      throw new Error(response.message || t('clinic.loadError'))
    }

    uni.showToast({ title: t('clinic.submitSuccess'), icon: 'none' })
    setTimeout(() => uni.navigateBack(), 500)
  } catch (submitError) {
    uni.showToast({
      title: submitError instanceof Error ? submitError.message : t('clinic.loadError'),
      icon: 'none'
    })
  } finally {
    submitting.value = false
    uni.hideLoading()
  }
}

onShow(() => {
  void initPage()
})
</script>

<style scoped lang="scss">
.clinic-allergy-page {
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

  &__tip {
    flex-shrink: 0;
    padding: 16rpx 32rpx 8rpx;
    font-size: 22rpx;
    line-height: 32rpx;
    color: #e02020;
  }

  &__scroll {
    flex: 1;
    min-height: 0;
    width: 100%;
    padding: 8rpx 24rpx;
    box-sizing: border-box;
  }

  &__picker {
    width: 100%;
  }

  &__card {
    width: 100%;
    padding: 8rpx 24rpx 0;
    margin-bottom: 24rpx;
    background: #fff;
    border-radius: 24rpx;
    box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.04);
    box-sizing: border-box;

    &--last {
      padding-bottom: 24rpx;
      margin-bottom: 24rpx;
    }
  }

  &__section-title {
    display: block;
    padding: 20rpx 0 8rpx;
    font-size: 30rpx;
    font-weight: 600;
    color: #1f1f1f;
  }

  &__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    min-height: 96rpx;
    padding: 24rpx 0;
    border-bottom: 1rpx solid #f0f0f0;
    box-sizing: border-box;

    &--last {
      border-bottom: none;
    }

    &--tap {
      align-items: center;
    }

    &--toggle {
      align-items: center;
      border-bottom: none;
    }
  }

  &__label {
    flex: 1;
    min-width: 0;
    padding-right: 24rpx;
    font-size: 28rpx;
    line-height: 40rpx;
    color: #1f1f1f;

    &--multi {
      padding-top: 4rpx;
    }
  }

  &__value {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: flex-end;
    max-width: 44%;
    min-width: 0;
    font-size: 28rpx;
    line-height: 40rpx;
    color: #333;
    text-align: right;

    &--input {
      max-width: 48%;
    }

    &--arrow {
      gap: 8rpx;
    }
  }

  &__input {
    flex: 1;
    min-width: 0;
    width: 0;
    font-size: 28rpx;
    color: #333;
    text-align: right;
  }

  &__unit {
    flex-shrink: 0;
    margin-left: 8rpx;
    font-size: 28rpx;
    color: #000;
  }

  &__arrow {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
  }

  &__toggle-group {
    display: flex;
    flex-shrink: 0;
    gap: 16rpx;
  }

  &__toggle {
    padding: 12rpx 34rpx;
    font-size: 28rpx;
    line-height: 44rpx;
    color: #666;
    text-align: center;
    background: #f5f0e8;
    border-radius: 12rpx;
    box-sizing: border-box;

    &--on {
      color: #fff;
      background: #d4ab84;
    }
  }

  &__allergy-block {
    margin-bottom: 24rpx;

    &--last {
      margin-bottom: 0;
    }
  }

  &__field-wrap {
    margin-top: 8rpx;
    padding: 16rpx 20rpx;
    overflow: hidden;
    background: #fff;
    border: 1rpx solid #e6e6e6;
    border-radius: 10rpx;
    box-sizing: border-box;

    &--last {
      margin-bottom: 0;
    }
  }

  &__textarea {
    width: 100%;
    min-height: 120rpx;
    font-size: 28rpx;
    line-height: 40rpx;
    color: #333;
  }

  &__placeholder {
    color: #999;
  }

  &__spacer {
    height: calc(220rpx + env(safe-area-inset-bottom));
  }

  &__footer {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 10;
    flex-shrink: 0;
    padding: 16rpx 32rpx calc(16rpx + env(safe-area-inset-bottom));
    background: #f6f7fb;
    box-sizing: border-box;
  }

  &__submit {
    height: 96rpx;
    font-size: 32rpx;
    font-weight: 500;
    line-height: 96rpx;
    color: #fff;
    background: #2c3e50;
    border-radius: 48rpx;

    &--disabled {
      background: #4c6781;
    }
  }
}
</style>
