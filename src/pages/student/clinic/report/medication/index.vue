<template>
  <view class="clinic-medication-page">
    <page-nav-bar title-key="nav.clinicMedicationDetailTitle" variant="light" />

    <auth-gate>
      <page-skeleton v-if="initializing" />

      <error-state
        v-else-if="initError"
        :title="t('clinic.loadError')"
        :description="initError"
        @retry="initPage" />

      <view v-else class="clinic-medication-page__body">
        <scroll-view class="clinic-medication-page__scroll" scroll-y :show-scrollbar="false">
          <medication-form-card
            v-model:form="form"
            :form-labels="formLabels"
            :is-readonly="isReadonly"
            :today="today"
            :min-date="minDate"
            :max-date="maxDate"
            @save-draft="saveDraft"
            @start-date-change="handleStartDateChange"
            @end-date-change="handleEndDateChange"
            @open-picker="openPicker" />
          <view style="height: 160rpx" />
        </scroll-view>

        <view v-if="!isReadonly" class="clinic-medication-page__footer">
          <button
            class="clinic-medication-page__submit motion-pressable"
            :disabled="submitting"
            @tap="handleSubmit">
            {{ t('clinic.submit') }}
          </button>
        </view>
      </view>
    </auth-gate>

    <medication-picker-sheet
      :visible="pickerVisible"
      :options="pickerOptions"
      :picker-index="pickerIndex"
      @close="pickerVisible = false"
      @change="handlePickerChange"
      @confirm="confirmPicker" />
  </view>
</template>

<script setup lang="ts">
import AuthGate from '@/components/common/auth-gate.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useStudentContext } from '@/composables/use-student-context'
import {
  CLINIC_ADMINISTRATION_TIME_OPTIONS,
  CLINIC_FREQUENCY_OPTIONS,
  CLINIC_MEAL_TIMING_OPTIONS,
  CLINIC_MEDICATION_DRAFT_KEY,
  CLINIC_MEDICATION_LIST_KEY,
  CLINIC_MEDICATION_OTHER_VALUE,
  CLINIC_ROUTE_OPTIONS,
  type ClinicMedicationContent,
  type ClinicPickerColumn,
  pickClinicColumnLabel,
  toClinicPickerColumns
} from '@/types/modules/clinic'
import { onLoad, onShow, onUnload } from '@dcloudio/uni-app'
import { computed, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import MedicationFormCard from '../components/medication-form-card.vue'
import MedicationPickerSheet from '../components/medication-picker-sheet.vue'

type PageMode = 'add' | 'edit' | 'look'
type PickerKey = 'administrationTime' | 'route' | 'frequency' | 'mealTiming'

const { t } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const initializing = ref(false)
const initError = ref('')
const submitting = ref(false)
const pageMode = ref<PageMode>('add')
const editIndex = ref(0)

const form = reactive({
  medicineName: '',
  bringQuantity: '',
  dosage: '',
  sideEffects: '',
  routeType: null as number | null,
  routeOther: '',
  frequencyType: null as number | null,
  frequencyOther: '',
  administrationTimeType: null as number | null,
  mealTiming: null as number | null,
  startDate: '',
  endDate: ''
})
const formLabels = reactive({
  administrationTime: '',
  route: '',
  frequency: '',
  mealTiming: ''
})

const administrationTimeColumns = computed(() =>
  toClinicPickerColumns(CLINIC_ADMINISTRATION_TIME_OPTIONS, t)
)
const routeColumns = computed(() => toClinicPickerColumns(CLINIC_ROUTE_OPTIONS, t))
const frequencyColumns = computed(() => toClinicPickerColumns(CLINIC_FREQUENCY_OPTIONS, t))
const mealTimingColumns = computed(() => toClinicPickerColumns(CLINIC_MEAL_TIMING_OPTIONS, t))

const pickerVisible = ref(false)
const pickerKey = ref<PickerKey>('route')
const pickerOptions = ref<ClinicPickerColumn[]>([])
const pickerIndex = ref(0)

const isReadonly = computed(() => pageMode.value === 'look')
const today = formatDateValue(new Date())
const minDate = '2024-01-01'
const maxDate = formatDateValue(new Date(new Date().getFullYear() + 10, 11, 31))

onLoad((query) => {
  pageMode.value = (query?.type as PageMode) || 'add'
  editIndex.value = Number(query?.index ?? 0)

  if (pageMode.value === 'edit' || pageMode.value === 'look') {
    const raw = query?.medicationitem
    if (typeof raw === 'string' && raw) {
      try {
        applyMedicationItem(JSON.parse(decodeURIComponent(raw)) as ClinicMedicationContent)
      } catch {
        initError.value = t('clinic.loadError')
      }
    } else if (pageMode.value === 'edit') {
      const list =
        (uni.getStorageSync(CLINIC_MEDICATION_LIST_KEY) as ClinicMedicationContent[]) || []
      const item = list[editIndex.value]
      if (item) {
        applyMedicationItem(item)
      } else {
        initError.value = t('clinic.loadError')
      }
    }
  }
})

onShow(() => {
  if (pageMode.value === 'add') {
    loadAddDraft()
  }
})

onUnload(() => {
  saveDraft()
})

function formatDateValue(date: Date): string {
  const pad = (num: number) => String(num).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function formatMedicationDateField(value: string | undefined): string {
  if (!value) {
    return ''
  }
  const str = String(value).trim()
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return str.slice(0, 10)
  }
  const date = new Date(str.replace(/-/g, '/'))
  if (Number.isNaN(date.getTime())) {
    return ''
  }
  return formatDateValue(date)
}

function syncFormLabels() {
  formLabels.administrationTime = pickClinicColumnLabel(
    form.administrationTimeType,
    administrationTimeColumns.value
  )
  formLabels.route = pickClinicColumnLabel(form.routeType, routeColumns.value)
  formLabels.frequency = pickClinicColumnLabel(form.frequencyType, frequencyColumns.value)
  formLabels.mealTiming = pickClinicColumnLabel(form.mealTiming, mealTimingColumns.value)
}

function applyMedicationItem(item: ClinicMedicationContent | null) {
  if (!item) {
    clearForm()
    return
  }
  form.medicineName = item.medicineName || ''
  form.bringQuantity = item.bringQuantity != null ? String(item.bringQuantity) : ''
  form.dosage = item.dosage || ''
  form.sideEffects = item.sideEffects || ''
  form.routeType = item.routeType != null ? Number(item.routeType) : null
  form.routeOther = item.routeOther || ''
  form.frequencyType = item.frequencyType != null ? Number(item.frequencyType) : null
  form.frequencyOther = item.frequencyOther || ''
  form.administrationTimeType =
    item.administrationTimeType != null ? Number(item.administrationTimeType) : null
  form.mealTiming = item.mealTiming != null ? Number(item.mealTiming) : null
  form.startDate = formatMedicationDateField(item.startDate)
  form.endDate = formatMedicationDateField(item.endDate)
  syncFormLabels()
}

function clearForm() {
  form.medicineName = ''
  form.bringQuantity = ''
  form.dosage = ''
  form.sideEffects = ''
  form.routeType = null
  form.routeOther = ''
  form.frequencyType = null
  form.frequencyOther = ''
  form.administrationTimeType = null
  form.mealTiming = null
  form.startDate = ''
  form.endDate = ''
  formLabels.administrationTime = ''
  formLabels.route = ''
  formLabels.frequency = ''
  formLabels.mealTiming = ''
}

function hasDraftContent(): boolean {
  return Boolean(
    form.medicineName.trim() ||
    form.bringQuantity.trim() ||
    form.dosage.trim() ||
    form.sideEffects.trim() ||
    form.routeOther.trim() ||
    form.frequencyOther.trim() ||
    form.startDate ||
    form.endDate ||
    form.routeType != null ||
    form.frequencyType != null ||
    form.administrationTimeType != null ||
    form.mealTiming != null
  )
}

function saveDraft() {
  if (pageMode.value !== 'add') {
    return
  }
  if (!hasDraftContent()) {
    uni.removeStorageSync(CLINIC_MEDICATION_DRAFT_KEY)
    return
  }
  uni.setStorageSync(CLINIC_MEDICATION_DRAFT_KEY, { ...form })
}

function loadAddDraft() {
  if (pageMode.value !== 'add') {
    return
  }
  const draft = uni.getStorageSync(CLINIC_MEDICATION_DRAFT_KEY) as ClinicMedicationContent | null
  applyMedicationItem(draft || null)
}

async function initPage() {
  initializing.value = true

  if (initError.value) {
    initializing.value = false
    return
  }

  initError.value = ''

  if (pageMode.value === 'look') {
    syncFormLabels()
    initializing.value = false
    return
  }

  if (!currentStudent.value) {
    await fetchStudents().catch(() => undefined)
  }

  const admissionNo = currentStudent.value?.admission_no || currentStudent.value?.admissonNo || ''
  if (!admissionNo) {
    initError.value = t('clinic.loadError')
    initializing.value = false
    return
  }

  if (pageMode.value === 'add') {
    loadAddDraft()
  } else {
    syncFormLabels()
  }

  initializing.value = false
}

function openPicker(key: PickerKey) {
  if (isReadonly.value) {
    return
  }
  pickerKey.value = key
  if (key === 'administrationTime') {
    pickerOptions.value = administrationTimeColumns.value
  } else if (key === 'route') {
    pickerOptions.value = routeColumns.value
  } else if (key === 'frequency') {
    pickerOptions.value = frequencyColumns.value
  } else {
    pickerOptions.value = mealTimingColumns.value
  }
  pickerIndex.value = 0
  pickerVisible.value = true
}

function handlePickerChange(event: { detail: { value: number[] } }) {
  pickerIndex.value = event.detail.value[0] ?? 0
}

function confirmPicker() {
  const picked = pickerOptions.value[pickerIndex.value]
  if (!picked) {
    pickerVisible.value = false
    return
  }

  if (pickerKey.value === 'administrationTime') {
    form.administrationTimeType = Number(picked.value)
    formLabels.administrationTime = picked.text
  } else if (pickerKey.value === 'route') {
    form.routeType = Number(picked.value)
    formLabels.route = picked.text
    if (form.routeType !== CLINIC_MEDICATION_OTHER_VALUE) {
      form.routeOther = ''
    }
  } else if (pickerKey.value === 'frequency') {
    form.frequencyType = Number(picked.value)
    formLabels.frequency = picked.text
    if (form.frequencyType !== CLINIC_MEDICATION_OTHER_VALUE) {
      form.frequencyOther = ''
    }
  } else {
    form.mealTiming = Number(picked.value)
    formLabels.mealTiming = picked.text
  }

  pickerVisible.value = false
  saveDraft()
}

function handleStartDateChange(event: { detail: { value: string } }) {
  const next = event.detail.value
  if (form.endDate && next >= form.endDate) {
    uni.showToast({ title: t('clinic.endTimeAfterStartTime'), icon: 'none' })
    return
  }
  form.startDate = next
  saveDraft()
}

function handleEndDateChange(event: { detail: { value: string } }) {
  const next = event.detail.value
  if (form.startDate && next <= form.startDate) {
    uni.showToast({ title: t('clinic.endTimeAfterStartTime'), icon: 'none' })
    return
  }
  form.endDate = next
  saveDraft()
}

function validateForm(): boolean {
  if (!form.medicineName.trim()) {
    uni.showToast({
      title: `${t('clinic.pleaseEnterField', { field: t('clinic.medication') })}`,
      icon: 'none'
    })
    return false
  }
  if (!form.bringQuantity.trim()) {
    uni.showToast({
      title: `${t('clinic.pleaseEnterField', { field: t('clinic.medicationQuantity') })}`,
      icon: 'none'
    })
    return false
  }
  if (!form.dosage.trim()) {
    uni.showToast({
      title: `${t('clinic.pleaseEnterField', { field: t('clinic.medicationDosage') })}`,
      icon: 'none'
    })
    return false
  }
  if (!form.startDate) {
    uni.showToast({
      title: `${t('clinic.pleaseSelectField', { field: t('clinic.startTime') })}`,
      icon: 'none'
    })
    return false
  }
  if (!form.endDate) {
    uni.showToast({
      title: `${t('clinic.pleaseSelectField', { field: t('clinic.endTime') })}`,
      icon: 'none'
    })
    return false
  }
  if (!formLabels.route) {
    uni.showToast({
      title: `${t('clinic.pleaseSelectField', { field: t('clinic.medicationRoute') })}`,
      icon: 'none'
    })
    return false
  }
  if (form.routeType === CLINIC_MEDICATION_OTHER_VALUE && !form.routeOther.trim()) {
    uni.showToast({
      title: `${t('clinic.pleaseEnterField', { field: t('clinic.medicationRoute') })}`,
      icon: 'none'
    })
    return false
  }
  if (!formLabels.frequency) {
    uni.showToast({
      title: `${t('clinic.pleaseSelectField', { field: t('clinic.medicationFrequency') })}`,
      icon: 'none'
    })
    return false
  }
  if (form.frequencyType === CLINIC_MEDICATION_OTHER_VALUE && !form.frequencyOther.trim()) {
    uni.showToast({
      title: `${t('clinic.pleaseEnterField', { field: t('clinic.medicationFrequency') })}`,
      icon: 'none'
    })
    return false
  }
  if (!formLabels.administrationTime) {
    uni.showToast({
      title: `${t('clinic.pleaseSelectField', { field: t('clinic.medicationAdminTime') })}`,
      icon: 'none'
    })
    return false
  }
  if (!formLabels.mealTiming) {
    uni.showToast({
      title: `${t('clinic.pleaseSelectField', { field: t('clinic.medicationMealTiming') })}`,
      icon: 'none'
    })
    return false
  }
  return true
}

function buildMedicationEntry(): ClinicMedicationContent {
  return {
    medicineName: form.medicineName.trim(),
    bringQuantity: form.bringQuantity.trim(),
    dosage: form.dosage.trim(),
    sideEffects: form.sideEffects.trim(),
    routeType: form.routeType ?? undefined,
    routeOther: form.routeOther.trim(),
    frequencyType: form.frequencyType ?? undefined,
    frequencyOther: form.frequencyOther.trim(),
    administrationTimeType: form.administrationTimeType ?? undefined,
    mealTiming: form.mealTiming ?? undefined,
    startDate: `${form.startDate} 00:00:00`,
    endDate: `${form.endDate} 23:59:59`
  }
}

function saveMedicationEntry() {
  submitting.value = true
  try {
    const entry = buildMedicationEntry()
    const medicationList =
      (uni.getStorageSync(CLINIC_MEDICATION_LIST_KEY) as ClinicMedicationContent[]) || []

    if (pageMode.value === 'add') {
      medicationList.push(entry)
      uni.removeStorageSync(CLINIC_MEDICATION_DRAFT_KEY)
    } else if (pageMode.value === 'edit') {
      medicationList[editIndex.value] = entry
    }

    uni.setStorageSync(CLINIC_MEDICATION_LIST_KEY, medicationList)
    clearForm()
    uni.navigateBack()
  } finally {
    submitting.value = false
  }
}

function handleSubmit() {
  if (!validateForm() || submitting.value) {
    return
  }

  uni.showModal({
    title: t('clinic.confirmMedicationSave'),
    confirmText: t('clinic.confirmYes'),
    cancelText: t('clinic.confirmNotYet'),
    success: (res) => {
      if (!res.confirm) {
        return
      }
      saveMedicationEntry()
    }
  })
}

void initPage()
</script>

<style scoped lang="scss">
.clinic-medication-page {
  min-height: 100vh;
  background: #f6f7fb;

  &__body {
    display: flex;
    flex-direction: column;
    height: calc(100vh - 88rpx);
  }

  &__scroll {
    flex: 1;
    padding: 24rpx 32rpx 0;
    box-sizing: border-box;
  }

  &__footer {
    padding: 24rpx 32rpx calc(24rpx + env(safe-area-inset-bottom));
    background: #fff;
    border-top: 1rpx solid #f3f4f6;
  }

  &__submit {
    width: 100%;
    height: 88rpx;
    margin: 0;
    padding: 0;
    font-size: 34rpx;
    line-height: 88rpx;
    color: #fff;
    background: #1a365d;
    border: none;
    border-radius: 16rpx;

    &::after {
      border: none;
    }

    &[disabled] {
      opacity: 0.6;
    }
  }
}
</style>
