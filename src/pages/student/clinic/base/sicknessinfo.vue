<template>
  <view class="clinic-sickness-page">
    <page-nav-bar title-key="nav.clinicSicknessInfoTitle" variant="light" />

    <auth-gate>
      <page-skeleton v-if="initializing" />

      <error-state
        v-else-if="initError"
        :title="t('clinic.loadError')"
        :description="initError"
        @retry="initPage" />

      <view v-else class="clinic-sickness-page__body">
        <text class="clinic-sickness-page__tip">{{ t('clinic.diseaseRequiredTip') }}</text>

        <scroll-view class="clinic-sickness-page__scroll" scroll-y :show-scrollbar="false">
          <view class="clinic-sickness-page__card">
            <text class="clinic-sickness-page__title">{{ t('clinic.childDiseases') }}</text>

            <view
              v-for="item in diseaseList"
              :key="String(item.id)"
              class="clinic-sickness-page__disease">
              <view
                class="clinic-sickness-page__tag motion-pressable"
                :class="{ 'clinic-sickness-page__tag--active': isDiseaseSelected(item.id) }"
                @tap="toggleDisease(item.id)">
                {{ diseaseLabel(item) }}
              </view>

              <view v-if="isDiseaseSelected(item.id)" class="clinic-sickness-page__detail">
                <view
                  v-if="isOtherDisease(item)"
                  class="clinic-sickness-page__field clinic-sickness-page__field--name">
                  <text
                    class="clinic-sickness-page__field-label clinic-sickness-page__field-label--required">
                    {{ t('clinic.diseaseName') }}
                  </text>
                  <view class="clinic-sickness-page__field-wrap">
                    <input
                      class="clinic-sickness-page__input"
                      :value="getDiseaseForm(item.id).diseaseNameOther"
                      :placeholder="t('clinic.pleaseEnter')"
                      placeholder-class="clinic-sickness-page__placeholder"
                      @input="onDiseaseInput(item.id, 'diseaseNameOther', $event)" />
                  </view>
                </view>

                <view
                  class="clinic-sickness-page__row motion-pressable"
                  @tap="openConditionPicker(item.id)">
                  <text class="clinic-sickness-page__row-label">
                    {{ t('clinic.diseaseCurrentCondition') }}
                  </text>
                  <view class="clinic-sickness-page__row-value">
                    <text
                      :class="{ 'clinic-sickness-page__placeholder': !getConditionText(item.id) }">
                      {{ getConditionText(item.id) || t('clinic.pleaseSelect') }}
                    </text>
                    <app-icon
                      icon="right-copy"
                      color="#B8BDC7"
                      size="32rpx"
                      class="clinic-sickness-page__arrow" />
                  </view>
                </view>

                <view
                  class="clinic-sickness-page__row motion-pressable"
                  @tap="openMedicationConfirm(item.id)">
                  <text class="clinic-sickness-page__row-label">
                    {{ t('clinic.schoolMedication') }}
                  </text>
                  <view class="clinic-sickness-page__row-value">
                    <text
                      :class="{
                        'clinic-sickness-page__placeholder': getMedicationText(item.id) === ''
                      }">
                      {{ getMedicationText(item.id) || t('clinic.pleaseSelect') }}
                    </text>
                    <app-icon
                      icon="right-copy"
                      color="#B8BDC7"
                      size="32rpx"
                      class="clinic-sickness-page__arrow" />
                  </view>
                </view>

                <template v-if="getDiseaseForm(item.id).needRegularMedicationSchool === 1">
                  <view class="clinic-sickness-page__field">
                    <text
                      class="clinic-sickness-page__field-label clinic-sickness-page__field-label--required">
                      {{ t('clinic.medicationUsage') }}
                    </text>
                    <view class="clinic-sickness-page__field-wrap">
                      <textarea
                        class="clinic-sickness-page__textarea"
                        :value="getDiseaseForm(item.id).medicationUsage"
                        auto-height
                        maxlength="500"
                        :placeholder="t('clinic.pleaseDescribe')"
                        placeholder-class="clinic-sickness-page__placeholder"
                        @input="onDiseaseInput(item.id, 'medicationUsage', $event)" />
                    </view>
                  </view>

                  <view class="clinic-sickness-page__field">
                    <text class="clinic-sickness-page__field-label">
                      {{ t('clinic.attackTimeDetail') }}
                    </text>
                    <view class="clinic-sickness-page__field-wrap">
                      <textarea
                        class="clinic-sickness-page__textarea"
                        :value="getDiseaseForm(item.id).attackTimeDetail"
                        auto-height
                        maxlength="500"
                        :placeholder="t('clinic.pleaseDescribe')"
                        placeholder-class="clinic-sickness-page__placeholder"
                        @input="onDiseaseInput(item.id, 'attackTimeDetail', $event)" />
                    </view>
                  </view>

                  <view class="clinic-sickness-page__field">
                    <text class="clinic-sickness-page__field-label">
                      {{ t('clinic.measures') }}
                    </text>
                    <view class="clinic-sickness-page__field-wrap">
                      <textarea
                        class="clinic-sickness-page__textarea"
                        :value="getDiseaseForm(item.id).measures"
                        auto-height
                        maxlength="500"
                        :placeholder="t('clinic.pleaseDescribe')"
                        placeholder-class="clinic-sickness-page__placeholder"
                        @input="onDiseaseInput(item.id, 'measures', $event)" />
                    </view>
                  </view>

                  <view class="clinic-sickness-page__field clinic-sickness-page__field--last">
                    <text class="clinic-sickness-page__field-label">
                      {{ t('clinic.diagnosisTreatment') }}
                    </text>
                    <view class="clinic-sickness-page__field-wrap">
                      <textarea
                        class="clinic-sickness-page__textarea"
                        :value="getDiseaseForm(item.id).diagnosisAndTreatment"
                        auto-height
                        maxlength="500"
                        :placeholder="t('clinic.pleaseDescribe')"
                        placeholder-class="clinic-sickness-page__placeholder"
                        @input="onDiseaseInput(item.id, 'diagnosisAndTreatment', $event)" />
                    </view>
                  </view>
                </template>
              </view>
            </view>
          </view>

          <view class="clinic-sickness-page__spacer" />
        </scroll-view>

        <view v-if="!pickerShow" class="clinic-sickness-page__footer">
          <button
            class="clinic-sickness-page__submit"
            :disabled="submitting"
            :loading="submitting"
            @tap="handleSubmit">
            {{ t('clinic.confirmSubmit') }}
          </button>
        </view>
      </view>
    </auth-gate>

    <view v-if="pickerShow" class="clinic-sickness-page__overlay" @tap="pickerShow = false">
      <view class="clinic-sickness-page__sheet" @tap.stop>
        <view class="clinic-sickness-page__sheet-head">
          <text class="clinic-sickness-page__sheet-title">
            {{ t('clinic.diseaseCurrentCondition') }}
          </text>
          <text class="clinic-sickness-page__sheet-close" @tap="pickerShow = false">×</text>
        </view>
        <view
          v-for="option in conditionOptions"
          :key="option.value"
          class="clinic-sickness-page__sheet-option motion-pressable"
          @tap="confirmCondition(option.value)">
          {{ option.label }}
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { clinicApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useStudentContext } from '@/composables/use-student-context'
import {
  CLINIC_DISEASE_TYPE,
  type ClinicDiseaseItem,
  type ClinicDiseaseSetting,
  type ClinicDiseaseSubmit
} from '@/types/modules/clinic'
import { onShow } from '@dcloudio/uni-app'
import { computed, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'

interface DiseaseFormState {
  conditionStatus: number | null
  needRegularMedicationSchool: number | null
  diseaseNameOther: string
  medicationUsage: string
  attackTimeDetail: string
  measures: string
  diagnosisAndTreatment: string
}

const { t, locale } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const initializing = ref(false)
const initError = ref('')
const submitting = ref(false)
const diseaseList = ref<ClinicDiseaseSetting[]>([])
const selectedDiseaseIds = ref<string[]>([])
const diseaseForms = reactive<Record<string, DiseaseFormState>>({})
const existingDiseases = ref<ClinicDiseaseItem[]>([])
const pickerShow = ref(false)
const pickerDiseaseId = ref('')

const conditionOptions = computed(() => [
  { value: 3, label: t('clinic.conditionOften') },
  { value: 2, label: t('clinic.conditionOccasional') },
  { value: 1, label: t('clinic.conditionRecovered') }
])

function getAdmissionNo(): string {
  const student = currentStudent.value
  return student?.admission_no || student?.admissonNo || ''
}

function diseaseLabel(item: ClinicDiseaseSetting): string {
  if (locale.value === 'zh-CN') {
    return item.cnName || item.enName || ''
  }
  return item.enName || item.cnName || ''
}

function isOtherDisease(item: ClinicDiseaseSetting): boolean {
  const cn = String(item.cnName || '').trim()
  const en = String(item.enName || '')
    .trim()
    .toLowerCase()
  return cn === '其他' || en === 'other'
}

function buildDiseaseForm(source: Partial<ClinicDiseaseItem> = {}): DiseaseFormState {
  return {
    conditionStatus: normalizeConditionStatus(source.conditionStatus),
    needRegularMedicationSchool: normalizeMedicationFlag(source.needRegularMedicationSchool),
    diseaseNameOther: source.diseaseNameOther || '',
    medicationUsage: source.medicationUsage || '',
    attackTimeDetail: source.attackTimeDetail || '',
    measures: source.measures || '',
    diagnosisAndTreatment: source.diagnosisAndTreatment || ''
  }
}

function normalizeMedicationFlag(value: unknown): number | null {
  if (value === 1 || value === '1' || value === true) {
    return 1
  }
  if (value === 0 || value === '0' || value === false) {
    return 0
  }
  return null
}

function normalizeConditionStatus(value: unknown): number | null {
  if (value === 1 || value === '1') {
    return 1
  }
  if (value === 2 || value === '2') {
    return 2
  }
  if (value === 3 || value === '3') {
    return 3
  }
  return null
}

function ensureDiseaseForm(
  id: number | string,
  source: Partial<ClinicDiseaseItem> = {}
): DiseaseFormState {
  const key = String(id)
  if (!diseaseForms[key]) {
    diseaseForms[key] = buildDiseaseForm(source)
  }
  return diseaseForms[key]
}

function getDiseaseForm(id?: number | string): DiseaseFormState {
  return ensureDiseaseForm(id ?? '')
}

function isDiseaseSelected(id?: number | string): boolean {
  if (id == null) {
    return false
  }
  return selectedDiseaseIds.value.includes(String(id))
}

function toggleDisease(id?: number | string) {
  if (id == null) {
    return
  }
  const key = String(id)
  const index = selectedDiseaseIds.value.indexOf(key)
  if (index >= 0) {
    selectedDiseaseIds.value.splice(index, 1)
    return
  }
  ensureDiseaseForm(id)
  selectedDiseaseIds.value.push(key)
}

function getConditionText(id?: number | string): string {
  if (id == null) {
    return ''
  }
  const status = getDiseaseForm(id).conditionStatus
  const found = conditionOptions.value.find((item) => item.value === status)
  return found ? found.label : ''
}

function getMedicationText(id?: number | string): string {
  if (id == null) {
    return ''
  }
  const flag = getDiseaseForm(id).needRegularMedicationSchool
  if (flag === 1) {
    return t('clinic.yes')
  }
  if (flag === 0) {
    return t('clinic.no')
  }
  return ''
}

function openConditionPicker(id?: number | string) {
  if (id == null) {
    return
  }
  pickerDiseaseId.value = String(id)
  pickerShow.value = true
}

function confirmCondition(value: number) {
  ensureDiseaseForm(pickerDiseaseId.value).conditionStatus = value
  pickerShow.value = false
}

function openMedicationConfirm(id?: number | string) {
  if (id == null) {
    return
  }
  const form = ensureDiseaseForm(id)
  uni.showModal({
    title: t('clinic.schoolMedication'),
    confirmText: t('clinic.yes'),
    cancelText: t('clinic.no'),
    success: (res) => {
      if (res.confirm) {
        form.needRegularMedicationSchool = 1
        return
      }
      if (res.cancel) {
        form.needRegularMedicationSchool = 0
        form.medicationUsage = ''
        form.attackTimeDetail = ''
        form.measures = ''
        form.diagnosisAndTreatment = ''
      }
    }
  })
}

function getInputValue(event: unknown): string {
  if (!event || typeof event !== 'object') {
    return ''
  }
  const detail = (event as { detail?: { value?: unknown } }).detail
  if (detail && typeof detail === 'object' && detail.value != null) {
    return String(detail.value)
  }
  return ''
}

function onDiseaseInput(
  id: number | string | undefined,
  field: keyof DiseaseFormState,
  event: unknown
) {
  if (id == null) {
    return
  }
  const form = ensureDiseaseForm(id)
  if (field === 'conditionStatus' || field === 'needRegularMedicationSchool') {
    return
  }
  form[field] = getInputValue(event)
}

function applyDiseaseDetail(data: ClinicDiseaseSubmit | null) {
  const diseases = data?.diseases && Array.isArray(data.diseases) ? data.diseases : []
  existingDiseases.value = diseases
  selectedDiseaseIds.value = []
  Object.keys(diseaseForms).forEach((key) => {
    delete diseaseForms[key]
  })
  diseases.forEach((item: ClinicDiseaseItem) => {
    if (item.diseaseId == null) {
      return
    }
    const key = String(item.diseaseId)
    selectedDiseaseIds.value.push(key)
    ensureDiseaseForm(key, item)
  })
}

function validateForm(): boolean {
  for (const diseaseId of selectedDiseaseIds.value) {
    const form = getDiseaseForm(diseaseId)
    const diseaseItem = diseaseList.value.find((item) => String(item.id) === diseaseId)
    if (diseaseItem && isOtherDisease(diseaseItem) && !form.diseaseNameOther.trim()) {
      uni.showToast({
        title: t('clinic.pleaseEnterField', { field: t('clinic.diseaseName') }),
        icon: 'none'
      })
      return false
    }
    if (form.conditionStatus === null || form.needRegularMedicationSchool === null) {
      uni.showToast({ title: t('clinic.pleaseSelect'), icon: 'none' })
      return false
    }
    if (form.needRegularMedicationSchool === 1 && !form.medicationUsage.trim()) {
      uni.showToast({ title: t('clinic.pleaseEnter'), icon: 'none' })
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
    const [settingsRes, detailRes] = await Promise.all([
      clinicApi.diseaseSetting.list.post({ type: CLINIC_DISEASE_TYPE, status: 1 }),
      clinicApi.disease.detail.post(admissionNo)
    ])

    if (settingsRes.code !== 0) {
      throw new Error(settingsRes.message || t('clinic.loadError'))
    }
    if (detailRes.code !== 0) {
      throw new Error(detailRes.message || t('clinic.loadError'))
    }

    diseaseList.value = settingsRes.data || []
    applyDiseaseDetail(detailRes.data)
  } catch (loadError) {
    initError.value = loadError instanceof Error ? loadError.message : t('clinic.loadError')
    diseaseList.value = []
  } finally {
    initializing.value = false
  }
}

async function handleSubmit() {
  if (!validateForm()) {
    return
  }

  const admissionNo = getAdmissionNo()
  if (!admissionNo) {
    return
  }

  submitting.value = true
  uni.showLoading({ title: '', mask: true })
  try {
    const diseases = selectedDiseaseIds.value.map((diseaseId) => {
      const id = Number(diseaseId)
      const existing = existingDiseases.value.find((item) => Number(item.diseaseId) === id) || {}
      const form = getDiseaseForm(diseaseId)
      const diseaseItem = diseaseList.value.find((item) => item.id === id)
      const isOther = diseaseItem ? isOtherDisease(diseaseItem) : false
      return {
        ...existing,
        diseaseId: id,
        diseaseNameOther: isOther ? form.diseaseNameOther.trim() : '',
        conditionStatus: form.conditionStatus ?? undefined,
        needRegularMedicationSchool: form.needRegularMedicationSchool ?? undefined,
        medicationUsage: form.medicationUsage.trim(),
        attackTimeDetail: form.attackTimeDetail.trim(),
        measures: form.measures.trim(),
        diagnosisAndTreatment: form.diagnosisAndTreatment.trim()
      } satisfies ClinicDiseaseItem
    })

    const response = await clinicApi.disease.submit.post({ admissionNo, diseases })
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
.clinic-sickness-page {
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
    padding: 8rpx 24rpx 0;
    box-sizing: border-box;
  }

  &__card {
    width: 100%;
    padding: 28rpx 28rpx 16rpx;
    background: #fff;
    border-radius: 24rpx;
    box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.04);
    box-sizing: border-box;
  }

  &__title {
    display: block;
    margin-bottom: 8rpx;
    font-size: 28rpx;
    font-weight: 500;
    line-height: 40rpx;
    color: #1f1f1f;
  }

  &__disease {
    margin-top: 24rpx;

    &:last-child {
      padding-bottom: 12rpx;
    }
  }

  &__tag {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 64rpx;
    padding: 0 22rpx;
    font-size: 28rpx;
    line-height: 40rpx;
    color: #777;
    background: #fff8f1;
    border-radius: 10rpx;
    box-sizing: border-box;

    &--active {
      color: #fff;
      background: #d4ab84;
    }
  }

  &__detail {
    padding-top: 24rpx;
    border-bottom: 1rpx solid #f0f0f0;
  }

  &__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 80rpx;
    box-sizing: border-box;
  }

  &__row-label {
    flex: 1;
    min-width: 0;
    padding-right: 24rpx;
    font-size: 28rpx;
    line-height: 40rpx;
    color: #1f1f1f;
  }

  &__row-value {
    display: flex;
    flex-shrink: 0;
    gap: 8rpx;
    align-items: center;
    justify-content: flex-end;
    max-width: 44%;
    min-width: 0;
    font-size: 28rpx;
    line-height: 40rpx;
    color: #333;
    text-align: right;
  }

  &__arrow {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
  }

  &__field {
    margin-top: 24rpx;

    &--name {
      margin-top: 0;
      margin-bottom: 8rpx;
    }

    &--last {
      padding-bottom: 28rpx;
    }
  }

  &__field-label {
    display: block;
    margin-bottom: 14rpx;
    font-size: 28rpx;
    line-height: 40rpx;
    color: #1f1f1f;

    &--required::before {
      color: #e02020;
      content: '* ';
    }
  }

  &__field-wrap {
    padding: 16rpx 20rpx;
    overflow: hidden;
    background: #fff;
    border: 1rpx solid #e6e6e6;
    border-radius: 10rpx;
    box-sizing: border-box;
  }

  &__input {
    width: 100%;
    height: 80rpx;
    font-size: 28rpx;
    color: #1f1f1f;
  }

  &__textarea {
    width: 100%;
    min-height: 120rpx;
    font-size: 28rpx;
    line-height: 40rpx;
    color: #1f1f1f;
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
  }

  &__overlay {
    position: fixed;
    inset: 0;
    z-index: 1000;
    display: flex;
    align-items: flex-end;
    background: rgba(0, 0, 0, 0.45);
  }

  &__sheet {
    width: 100%;
    padding-bottom: calc(16rpx + env(safe-area-inset-bottom));
    background: #fff;
    border-radius: 24rpx 24rpx 0 0;
  }

  &__sheet-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 24rpx 28rpx 16rpx;
  }

  &__sheet-title {
    flex: 1;
    font-size: 32rpx;
    font-weight: 600;
    text-align: center;
    color: #1f1f1f;
  }

  &__sheet-close {
    font-size: 40rpx;
    line-height: 1;
    color: #666;
  }

  &__sheet-option {
    padding: 28rpx;
    font-size: 30rpx;
    text-align: center;
    border-top: 1rpx solid #f0f0f0;
  }
}
</style>
