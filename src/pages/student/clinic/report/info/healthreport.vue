<template>
  <view class="clinic-healthreport-page">
    <page-nav-bar title-key="nav.clinicHealthReportTitle" variant="light" />

    <auth-gate>
      <page-skeleton v-if="initializing" />

      <error-state
        v-else-if="initError"
        :title="t('clinic.loadError')"
        :description="initError"
        @retry="initPage" />

      <view v-else class="clinic-healthreport-page__body">
        <view class="clinic-healthreport-page__tabs">
          <view
            class="clinic-healthreport-page__tab"
            :class="{ 'clinic-healthreport-page__tab--active': activeTab === 0 }"
            @tap="switchTab(0)">
            {{ t('clinic.healthReport') }}
          </view>
          <view
            class="clinic-healthreport-page__tab"
            :class="{ 'clinic-healthreport-page__tab--active': activeTab === 1 }"
            @tap="switchTab(1)">
            {{ t('clinic.patientHistory') }}
          </view>
        </view>

        <swiper
          class="clinic-healthreport-page__swiper"
          :current="activeTab"
          :duration="300"
          easing-function="easeInOutCubic"
          @change="onSwiperChange">
          <swiper-item class="clinic-healthreport-page__swiper-item">
            <health-report-form-tab
              ref="formTabRef"
              v-model:form="form"
              v-model:parent-info="parentInfo"
              :student-name="studentName"
              :file-list="fileList"
              :medication-list="medicationList"
              :disease-labels="diseaseLabels"
              :application-labels="applicationLabels"
              :leftover-labels="leftoverLabels"
              :disease-index="diseaseIndex"
              :application-index="applicationIndex"
              :remaining-index="remainingIndex"
              :selected-disease-label="selectedDiseaseLabel"
              :selected-application-label="selectedApplicationLabel"
              :selected-remaining-label="selectedRemainingLabel"
              :authorization-link-label="authorizationLinkLabel"
              :agreed-to-terms="agreedToTerms"
              @disease-change="handleDiseaseChange"
              @application-change="handleApplicationChange"
              @remaining-change="handleRemainingChange"
              @add-medication="addMedication"
              @edit-medication="editMedication"
              @delete-medication="deleteMedication"
              @choose-image="chooseImage"
              @remove-image="removeImage"
              @open-authorization="openAuthorization"
              @update:agreed-to-terms="agreedToTerms = $event" />
          </swiper-item>

          <swiper-item class="clinic-healthreport-page__swiper-item">
            <health-report-history-tab
              :history-list="historyList"
              :history-loaded="historyLoaded"
              :application-columns="applicationColumns"
              @load-more="loadHistory"
              @open-detail="openHistoryDetail" />
          </swiper-item>
        </swiper>

        <view v-if="activeTab === 0" class="clinic-healthreport-page__footer">
          <button
            class="clinic-healthreport-page__submit motion-pressable"
            :disabled="submitting"
            :loading="submitting"
            @tap="handleSubmit">
            {{ t('clinic.confirmSubmit') }}
          </button>
        </view>
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { clinicApi, medicalApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { openRemoteFile } from '@/composables/use-remote-file'
import { useStudentContext } from '@/composables/use-student-context'
import { useUserStore } from '@/stores/modules/user'
import {
  CLINIC_DEFAULT_MEDICATION_AUTH_URL,
  CLINIC_LEFTOVER_DISPOSAL_OPTIONS,
  CLINIC_MEDICATION_LIST_KEY,
  CLINIC_NEED_MEDICATION_OPTIONS,
  CLINIC_REGULATION_TYPE,
  type ClinicDiseaseSetting,
  type ClinicMedicationApplication,
  type ClinicMedicationContent,
  type ClinicMedicationReportPayload,
  type ClinicPickerColumn,
  pickClinicColumnLabel,
  toClinicPickerColumns
} from '@/types/modules/clinic'
import type { MedicalRegulationItem } from '@/types/modules/medical'
import type { StudentItem } from '@/types/modules/user'
import { pickRegulationDocumentUrl } from '@/utils/modules/media'
import { onShow } from '@dcloudio/uni-app'
import { computed, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import HealthReportFormTab from '../components/health-report-form-tab.vue'
import HealthReportHistoryTab from '../components/health-report-history-tab.vue'

const MEDICATION_LIST_KEY = CLINIC_MEDICATION_LIST_KEY

const { t, locale } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()
const userStore = useUserStore()

const initializing = ref(false)
const initError = ref('')
const submitting = ref(false)
const activeTab = ref(0)
const studentName = ref('')
const form = reactive({
  diseaseId: null as number | null,
  symptomDetails: '',
  applyMedication: null as number | null,
  leftoverDisposal: null as number | null
})
const parentInfo = reactive({
  parentName: '',
  parentContact: ''
})
const fileList = ref<string[]>([])
const medicationList = ref<ClinicMedicationContent[]>([])
const agreedToTerms = ref(false)
const authorizationRegulation = ref<MedicalRegulationItem | null>(null)
const authorizationLinkLabel = ref(`《${t('clinic.agreementDefault')}》`)

const formTabRef = ref<InstanceType<typeof HealthReportFormTab> | null>(null)

const diseaseColumns = ref<ClinicPickerColumn[]>([])
const applicationColumns = computed(() => toClinicPickerColumns(CLINIC_NEED_MEDICATION_OPTIONS, t))
const leftoverColumns = computed(() => toClinicPickerColumns(CLINIC_LEFTOVER_DISPOSAL_OPTIONS, t))

const selectedDiseaseLabel = computed(() =>
  pickClinicColumnLabel(form.diseaseId, diseaseColumns.value)
)
const selectedApplicationLabel = computed(() =>
  pickClinicColumnLabel(form.applyMedication, applicationColumns.value)
)
const selectedRemainingLabel = computed(() =>
  pickClinicColumnLabel(form.leftoverDisposal, leftoverColumns.value)
)

const diseaseLabels = computed(() => diseaseColumns.value.map((item) => item.text))
const applicationLabels = computed(() => applicationColumns.value.map((item) => item.text))
const leftoverLabels = computed(() => leftoverColumns.value.map((item) => item.text))

function resolveColumnIndex(columns: ClinicPickerColumn[], value: number | null): number {
  if (value == null || !columns.length) {
    return 0
  }
  const index = columns.findIndex((item) => Number(item.value) === value)
  return index >= 0 ? index : 0
}

const diseaseIndex = computed(() => resolveColumnIndex(diseaseColumns.value, form.diseaseId))
const applicationIndex = computed(() =>
  resolveColumnIndex(applicationColumns.value, form.applyMedication)
)
const remainingIndex = computed(() =>
  resolveColumnIndex(leftoverColumns.value, form.leftoverDisposal)
)

const historyList = ref<
  Array<ClinicMedicationApplication & { createdTime?: string; diseaseName?: string }>
>([])
const historyLoaded = ref(false)

onShow(() => {
  medicationList.value = uni.getStorageSync(MEDICATION_LIST_KEY) || []
  if (activeTab.value === 1) {
    void loadHistory()
  }
})

function getAdmissionNo(): string {
  const student = currentStudent.value
  return student?.admission_no || student?.admissonNo || ''
}

function getExternId(): string {
  const school = currentStudent.value?.school
  return String(school?.extern_id || school?.externId || '')
}

function pickStudentName(student: StudentItem | null): string {
  if (!student) {
    return ''
  }
  if (locale.value === 'zh-CN') {
    return student.cn_name || student.en_name || ''
  }
  return student.en_name || student.cn_name || ''
}

function formatDiseaseSettingLabel(item: ClinicDiseaseSetting): string {
  if (locale.value === 'zh-CN') {
    return item.cnName || item.enName || ''
  }
  return item.enName || item.cnName || ''
}

function regulationTitle(item: MedicalRegulationItem | null): string {
  if (!item) {
    return ''
  }
  if (locale.value === 'zh-CN') {
    return item.cnTitle || item.enTitle || ''
  }
  return item.enTitle || item.cnTitle || ''
}

function pickLatestRegulation(list: MedicalRegulationItem[]) {
  if (!list.length) {
    return null
  }
  return [...list].sort((a, b) => {
    const ta = new Date(a.updateTime || a.createTime || 0).getTime()
    const tb = new Date(b.updateTime || b.createTime || 0).getTime()
    return tb - ta
  })[0]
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
    studentName.value = pickStudentName(currentStudent.value)
    parentInfo.parentContact =
      userStore.profile?.phone_number || userStore.profile?.phone || parentInfo.parentContact

    const [diseaseRes, regulationRes] = await Promise.all([
      clinicApi.diseaseSetting.list.post({ type: 2, status: 1 }),
      medicalApi.regulationList.get({
        externId: getExternId(),
        type: CLINIC_REGULATION_TYPE.AUTHORIZATION
      })
    ])

    if (diseaseRes.code !== 0) {
      throw new Error(diseaseRes.message || t('clinic.loadError'))
    }

    diseaseColumns.value = (diseaseRes.data || []).map((item) => ({
      text: formatDiseaseSettingLabel(item),
      value: item.id ?? ''
    }))

    authorizationRegulation.value = pickLatestRegulation(regulationRes.data || [])
    const title = regulationTitle(authorizationRegulation.value)
    authorizationLinkLabel.value = title ? `《${title}》` : `《${t('clinic.agreementDefault')}》`
  } catch (loadError) {
    initError.value = loadError instanceof Error ? loadError.message : t('clinic.loadError')
  } finally {
    initializing.value = false
  }
}

function switchTab(index: number) {
  if (activeTab.value === index) {
    return
  }
  activeTab.value = index
  if (index === 1) {
    void loadHistory()
  }
}

function onSwiperChange(event: { detail: { current: number } }) {
  const index = event.detail.current
  if (activeTab.value === index) {
    return
  }
  activeTab.value = index
  if (index === 1) {
    void loadHistory()
  }
}

function handleDiseaseChange(event: { detail: { value: number } }) {
  const picked = diseaseColumns.value[event.detail.value]
  if (!picked) {
    return
  }
  form.diseaseId = Number(picked.value)
}

function handleApplicationChange(event: { detail: { value: number } }) {
  const picked = applicationColumns.value[event.detail.value]
  if (!picked) {
    return
  }
  form.applyMedication = Number(picked.value)
  if (form.applyMedication === 1) {
    parentInfo.parentContact =
      userStore.profile?.phone_number || userStore.profile?.phone || parentInfo.parentContact
  }
}

function handleRemainingChange(event: { detail: { value: number } }) {
  const picked = leftoverColumns.value[event.detail.value]
  if (!picked) {
    return
  }
  form.leftoverDisposal = Number(picked.value)
}

function addMedication() {
  uni.navigateTo({ url: '/pages/student/clinic/report/medication/index?type=add' })
}

function editMedication(index: number) {
  const item = medicationList.value[index]
  if (!item) {
    return
  }
  uni.navigateTo({
    url: `/pages/student/clinic/report/medication/index?type=edit&index=${index}`
  })
}

function deleteMedication(index: number) {
  uni.showModal({
    title: t('clinic.confirmDelete'),
    confirmText: t('clinic.confirmYes'),
    cancelText: t('clinic.confirmNotYet'),
    success: (res) => {
      if (!res.confirm) {
        return
      }
      medicationList.value = medicationList.value.filter((_, key) => key !== index)
      uni.setStorageSync(MEDICATION_LIST_KEY, medicationList.value)
    }
  })
}

function chooseImage() {
  uni.chooseImage({
    count: 3 - fileList.value.length,
    success: async (res) => {
      const paths = res.tempFilePaths || []
      for (const path of paths) {
        const url = await clinicApi.uploadReportImage.post(path)
        if (!url) {
          uni.showToast({ title: t('clinic.uploadFailed'), icon: 'none' })
          continue
        }
        fileList.value.push(url)
      }
    }
  })
}

function removeImage(index: number) {
  fileList.value = fileList.value.filter((_, key) => key !== index)
}

function openRegulationPdf(url: string) {
  openRemoteFile(url, {
    downloadFailedMessage: t('clinic.loadError'),
    openFailedMessage: t('clinic.loadError')
  })
}

function openAuthorization() {
  const item = authorizationRegulation.value
  const attachmentUrl = item ? pickRegulationDocumentUrl(item) : undefined
  if (attachmentUrl) {
    openRegulationPdf(attachmentUrl)
    return
  }
  if (item) {
    uni.setStorageSync('CLINIC_MEDICAL_DETAIL_ITEM', item)
    uni.navigateTo({
      url: `/pages/student/medical/detail?id=${encodeURIComponent(String(item.id ?? ''))}&type=${CLINIC_REGULATION_TYPE.AUTHORIZATION}`
    })
    return
  }
  openRegulationPdf(CLINIC_DEFAULT_MEDICATION_AUTH_URL)
}

function formatMedicationDateTime(value: string | undefined, isEnd: boolean): string | null {
  if (!value) {
    return null
  }
  const str = value.trim()
  if (/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2}$/.test(str)) {
    return str
  }
  let datePart: string
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    datePart = str.slice(0, 10)
  } else {
    const date = new Date(str.replace(/-/g, '/'))
    if (Number.isNaN(date.getTime())) {
      return null
    }
    const pad = (num: number) => String(num).padStart(2, '0')
    datePart = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  }
  return `${datePart} ${isEnd ? '23:59:59' : '00:00:00'}`
}

function buildPayload(signaturePath?: string): ClinicMedicationReportPayload {
  const student = currentStudent.value
  const applyMedication = Number(form.applyMedication ?? 0)
  const contentList = medicationList.value.map((item) => ({
    medicineName: item.medicineName,
    bringQuantity: item.bringQuantity != null ? String(item.bringQuantity) : '',
    dosage: item.dosage || '',
    sideEffects: item.sideEffects || '',
    routeType: item.routeType != null ? Number(item.routeType) : undefined,
    routeOther: item.routeOther || '',
    frequencyType: item.frequencyType != null ? Number(item.frequencyType) : undefined,
    frequencyOther: item.frequencyOther || '',
    administrationTimeType:
      item.administrationTimeType != null ? Number(item.administrationTimeType) : undefined,
    mealTiming: item.mealTiming != null ? Number(item.mealTiming) : undefined,
    startDate: formatMedicationDateTime(item.startDate, false) || undefined,
    endDate: formatMedicationDateTime(item.endDate, true) || undefined
  }))

  const payload: ClinicMedicationReportPayload = {
    admissionNo: getAdmissionNo(),
    schoolId: String(student?.school?.extern_id || student?.school?.externId || ''),
    fullName: pickStudentName(student),
    grade: student?.grade != null ? String(student.grade) : '',
    formCode: student?.className != null ? String(student.className) : '',
    diseaseId: form.diseaseId ?? undefined,
    symptomDetails: form.symptomDetails,
    applyMedication,
    remark: form.symptomDetails,
    contentList: applyMedication === 1 ? contentList : [],
    diagnosisImageList:
      applyMedication === 1 ? fileList.value.map((imagePath) => ({ imagePath })) : []
  }

  if (applyMedication === 1 && form.leftoverDisposal != null) {
    payload.leftoverDisposal = form.leftoverDisposal
    payload.parentName = parentInfo.parentName.trim()
    payload.parentContact = parentInfo.parentContact.trim()
    payload.parentSignaturePath = signaturePath
  }

  return payload
}

function getSignatureSection() {
  const formTab = formTabRef.value
  if (!formTab?.signatureSectionRef) {
    return null
  }
  const section = formTab.signatureSectionRef
  return typeof section === 'object' && section !== null && 'hasSigned' in section ? section : null
}

function validateForm(): boolean {
  if (form.diseaseId == null) {
    uni.showToast({
      title: `${t('clinic.pleaseSelectField', { field: t('clinic.bodyCondition') })}`,
      icon: 'none'
    })
    return false
  }
  if (form.applyMedication == null) {
    uni.showToast({
      title: `${t('clinic.pleaseSelectField', { field: t('clinic.allowingMedicine') })}`,
      icon: 'none'
    })
    return false
  }
  if (form.applyMedication !== 1) {
    return true
  }
  if (!medicationList.value.length) {
    uni.showToast({
      title: `${t('clinic.pleaseEnterField', { field: t('clinic.medication') })}`,
      icon: 'none'
    })
    return false
  }
  if (form.leftoverDisposal == null) {
    uni.showToast({
      title: `${t('clinic.pleaseSelectField', { field: t('clinic.residualMethod') })}`,
      icon: 'none'
    })
    return false
  }
  if (!parentInfo.parentName.trim()) {
    uni.showToast({
      title: `${t('clinic.pleaseEnterField', { field: t('clinic.parentName') })}`,
      icon: 'none'
    })
    return false
  }
  if (!parentInfo.parentContact.trim()) {
    uni.showToast({
      title: `${t('clinic.pleaseEnterField', { field: t('clinic.contactNumber') })}`,
      icon: 'none'
    })
    return false
  }
  if (!fileList.value.length) {
    uni.showToast({ title: t('clinic.uploadPrescriptions'), icon: 'none' })
    return false
  }
  const signatureSection = getSignatureSection()
  if (!signatureSection?.hasSigned()) {
    uni.showToast({ title: t('clinic.signatureRequired'), icon: 'none' })
    return false
  }
  if (!agreedToTerms.value) {
    uni.showToast({ title: t('clinic.agreeRequired'), icon: 'none' })
    return false
  }
  return true
}

async function handleSubmit() {
  if (!validateForm() || submitting.value) {
    return
  }

  uni.showModal({
    title: t('clinic.confirmHealthReport'),
    confirmText: t('clinic.confirmYes'),
    cancelText: t('clinic.confirmNotYet'),
    success: async (res) => {
      if (!res.confirm) {
        return
      }
      submitting.value = true
      uni.showLoading({ title: '', mask: true })
      try {
        let signaturePath: string | undefined
        if (form.applyMedication === 1) {
          signaturePath = await getSignatureSection()?.exportSignatureUrl()
        }
        const response = await clinicApi.medicationApplication.report.post(
          buildPayload(signaturePath)
        )
        if (response.code !== 0) {
          throw new Error(response.message || t('clinic.loadError'))
        }
        uni.removeStorageSync(MEDICATION_LIST_KEY)
        uni.redirectTo({ url: '/pages/student/clinic/report_result' })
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
  })
}

async function loadHistory() {
  const admissionNo = getAdmissionNo()
  if (!admissionNo) {
    return
  }

  historyLoaded.value = false
  try {
    if (!diseaseColumns.value.length) {
      const diseaseRes = await clinicApi.diseaseSetting.list.post({ type: 2, status: 1 })
      diseaseColumns.value = (diseaseRes.data || []).map((item) => ({
        text: formatDiseaseSettingLabel(item),
        value: item.id ?? ''
      }))
    }

    const response = await clinicApi.medicationApplication.list.post(admissionNo, 0)
    if (response.code !== 0) {
      throw new Error(response.message || t('clinic.loadError'))
    }

    historyList.value = (response.data || []).map((item) => {
      const created = item.createTime || item.updateTime
      const date = created ? new Date(created.replace(/-/g, '/')) : null
      const pad = (num: number) => String(num).padStart(2, '0')
      return {
        ...item,
        diseaseName: pickClinicColumnLabel(item.diseaseId, diseaseColumns.value),
        createdTime:
          date && !Number.isNaN(date.getTime())
            ? `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
            : '--'
      }
    })
  } catch {
    historyList.value = []
  } finally {
    historyLoaded.value = true
  }
}

function openHistoryDetail(item: ClinicMedicationApplication) {
  if (!item.id) {
    return
  }
  uni.navigateTo({
    url: `/pages/student/clinic/report/info/detail?id=${encodeURIComponent(String(item.id))}`
  })
}

void initPage()
</script>

<style scoped lang="scss">
.clinic-healthreport-page {
  height: 100vh;
  overflow: hidden;
  background: #f6f7fb;
  box-sizing: border-box;

  &__body {
    display: flex;
    flex-direction: column;
    height: calc(100vh - var(--page-nav-bar-height, 88px));
    overflow: hidden;
    box-sizing: border-box;
  }

  &__tabs {
    display: flex;
    flex-shrink: 0;
    height: 96rpx;
    background: #fff;
    border-bottom: 1rpx solid rgba(195, 198, 205, 0.3);
  }

  &__tab {
    position: relative;
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    height: 100%;
    font-size: 30rpx;
    line-height: 40rpx;
    color: #43474c;
    text-align: center;

    &--active {
      font-weight: 600;
      color: #2a3f54;

      &::after {
        position: absolute;
        bottom: 0;
        left: 50%;
        width: 56rpx;
        height: 8rpx;
        content: '';
        background: #2a3f54;
        border-radius: 9999rpx;
        transform: translateX(-50%);
      }
    }
  }

  &__swiper {
    flex: 1;
    min-height: 0;
  }

  &__swiper-item {
    height: 100%;
  }

  &__footer {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 10;
    padding: 24rpx 32rpx calc(24rpx + env(safe-area-inset-bottom));
    background: #fff;
    border-top: 1rpx solid #f3f4f6;
    box-sizing: border-box;
  }

  &__submit {
    width: 100%;
    height: 88rpx;
    margin: 0;
    padding: 0;
    font-size: 34rpx;
    line-height: 88rpx;
    color: #fff;
    background: #2a3f54;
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
