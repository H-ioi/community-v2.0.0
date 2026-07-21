<template>
  <view class="clinic-report-detail-page">
    <page-nav-bar title-key="nav.clinicReportDetailTitle" variant="light" />

    <auth-gate>
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('clinic.loadError')"
        :description="error"
        @retry="loadDetail" />

      <scroll-view
        v-else-if="report"
        class="clinic-report-detail-page__scroll"
        scroll-y
        :show-scrollbar="false">
        <view class="clinic-report-detail-page__head">
          <text class="clinic-report-detail-page__date">{{ report.createdTime || '--' }}</text>
          <text
            class="clinic-report-detail-page__status"
            :class="
              report.status === 0
                ? 'clinic-report-detail-page__status--pending'
                : 'clinic-report-detail-page__status--done'
            ">
            {{ statusLabel(report.status) }}
          </text>
        </view>

        <view class="clinic-report-detail-page__card">
          <view class="clinic-report-detail-page__row">
            <text class="clinic-report-detail-page__label">{{ t('clinic.bodyCondition') }}</text>
            <text class="clinic-report-detail-page__value">{{ report.diseaseName || '--' }}</text>
          </view>
          <view class="clinic-report-detail-page__row">
            <text class="clinic-report-detail-page__label">{{ t('clinic.otherSymptoms') }}</text>
            <text class="clinic-report-detail-page__value">
              {{ report.symptomDetails || '--' }}
            </text>
          </view>
          <view class="clinic-report-detail-page__row">
            <text class="clinic-report-detail-page__label">{{ t('clinic.allowingMedicine') }}</text>
            <text class="clinic-report-detail-page__value">{{ applyMedicationLabel }}</text>
          </view>
        </view>

        <template v-if="report.applyMedication === 1">
          <view
            v-for="(med, index) in report.contentList || []"
            :key="`${med.medicineName || ''}-${index}`"
            class="clinic-report-detail-page__card motion-pressable"
            @tap="openMedicationLook(med, index)">
            <view class="clinic-report-detail-page__row">
              <text class="clinic-report-detail-page__label">
                {{ index + 1 }}.{{ t('clinic.medication') }}
              </text>
              <text class="clinic-report-detail-page__value">{{ med.medicineName || '--' }}</text>
              <app-icon
                icon="right-copy"
                color="#B8BDC7"
                size="32rpx"
                class="clinic-report-detail-page__arrow" />
            </view>
          </view>

          <view v-if="leftoverLabel" class="clinic-report-detail-page__card">
            <view class="clinic-report-detail-page__row">
              <text class="clinic-report-detail-page__label">{{ t('clinic.residualMethod') }}</text>
              <text class="clinic-report-detail-page__value">{{ leftoverLabel }}</text>
            </view>
          </view>

          <view
            v-if="report.parentName || report.parentContact"
            class="clinic-report-detail-page__card">
            <view v-if="report.parentName" class="clinic-report-detail-page__row">
              <text class="clinic-report-detail-page__label">{{ t('clinic.parentName') }}</text>
              <text class="clinic-report-detail-page__value">{{ report.parentName }}</text>
            </view>
            <view v-if="report.parentContact" class="clinic-report-detail-page__row">
              <text class="clinic-report-detail-page__label">{{ t('clinic.contactNumber') }}</text>
              <text class="clinic-report-detail-page__value">{{ report.parentContact }}</text>
            </view>
          </view>

          <view v-if="imageList.length" class="clinic-report-detail-page__card">
            <text class="clinic-report-detail-page__label">
              {{ t('clinic.uploadPrescriptions') }}
            </text>
            <view class="clinic-report-detail-page__images">
              <image
                v-for="(url, index) in imageList"
                :key="`${url}-${index}`"
                class="clinic-report-detail-page__image"
                :src="url"
                mode="aspectFill"
                @tap="previewImage(url)" />
            </view>
          </view>

          <view v-if="report.parentSignaturePath" class="clinic-report-detail-page__card">
            <text class="clinic-report-detail-page__label">{{ t('clinic.signature') }}</text>
            <image
              class="clinic-report-detail-page__signature"
              :src="report.parentSignaturePath"
              mode="widthFix"
              @tap="previewImage(report.parentSignaturePath)" />
          </view>
        </template>

        <view v-if="showNurseReview" class="clinic-report-detail-page__card">
          <view class="clinic-report-detail-page__row">
            <text class="clinic-report-detail-page__label">{{ t('clinic.approvalOpinion') }}</text>
            <text class="clinic-report-detail-page__value">{{ nurseApprovalLabel }}</text>
          </view>
          <view v-if="report.nurseOperator" class="clinic-report-detail-page__row">
            <text class="clinic-report-detail-page__label">{{ t('clinic.nurse') }}</text>
            <text class="clinic-report-detail-page__value">{{ report.nurseOperator }}</text>
          </view>
          <view v-if="report.remark" class="clinic-report-detail-page__row">
            <text class="clinic-report-detail-page__label">{{ t('clinic.approvalOpinion') }}</text>
            <text class="clinic-report-detail-page__value">{{ report.remark }}</text>
          </view>
        </view>

        <view :style="{ height: showWithdraw ? '140rpx' : '40rpx' }" />
      </scroll-view>

      <empty-state v-else :title="t('clinic.noData')" />
    </auth-gate>

    <view v-if="showWithdraw" class="clinic-report-detail-page__footer">
      <button class="clinic-report-detail-page__withdraw motion-pressable" @tap="withdrawReport">
        {{ t('clinic.withdraw') }}
      </button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { clinicApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useStudentContext } from '@/composables/use-student-context'
import {
  CLINIC_LEFTOVER_DISPOSAL_OPTIONS,
  CLINIC_NEED_MEDICATION_OPTIONS,
  type ClinicDiseaseSetting,
  type ClinicMedicationApplication,
  type ClinicMedicationContent,
  type ClinicPickerColumn,
  pickClinicColumnLabel,
  toClinicPickerColumns
} from '@/types/modules/clinic'
import { onLoad } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

interface ReportDetail extends ClinicMedicationApplication {
  createdTime?: string
}

const { t, locale } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const reportId = ref('')
const loading = ref(false)
const error = ref('')
const report = ref<ReportDetail | null>(null)
const diseaseColumns = ref<ClinicPickerColumn[]>([])

const applicationColumns = computed(() => toClinicPickerColumns(CLINIC_NEED_MEDICATION_OPTIONS, t))
const leftoverColumns = computed(() => toClinicPickerColumns(CLINIC_LEFTOVER_DISPOSAL_OPTIONS, t))

const applyMedicationLabel = computed(() =>
  pickClinicColumnLabel(report.value?.applyMedication, applicationColumns.value)
)

const leftoverLabel = computed(() => {
  const value = report.value?.leftoverDisposal ?? report.value?.contentList?.[0]?.leftoverDisposal
  return pickClinicColumnLabel(value, leftoverColumns.value)
})

const imageList = computed(() => {
  const list = report.value?.diagnosisImageList || []
  return list
    .map((item) => (typeof item === 'string' ? item : item.imagePath))
    .filter(Boolean) as string[]
})

const showNurseReview = computed(
  () => report.value?.nurseApproval != null && report.value.nurseApproval !== 0
)

const nurseApprovalLabel = computed(() => {
  const value = report.value?.nurseApproval
  if (value === 1) {
    return t('clinic.agreed')
  }
  if (value === 2) {
    return t('clinic.rejected')
  }
  return '--'
})

const showWithdraw = computed(() => report.value?.status === 0)

onLoad((query) => {
  reportId.value = typeof query?.id === 'string' ? query.id : ''
  void loadDetail()
})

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

function formatDateTime(value?: string) {
  if (!value) {
    return '--'
  }
  const date = new Date(value.replace(/-/g, '/'))
  if (Number.isNaN(date.getTime())) {
    return value
  }
  const pad = (num: number) => String(num).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function statusLabel(status?: number) {
  switch (status) {
    case 0:
      return t('clinic.pendingApproval')
    case 1:
      return t('clinic.pendingMedication')
    case 2:
      return t('clinic.medicationInProgress')
    case 3:
      return t('clinic.medicationRefused')
    case 4:
      return t('clinic.reportEnded')
    case 5:
      return t('clinic.reportWithdrawn')
    default:
      return '--'
  }
}

async function loadDetail() {
  loading.value = true
  error.value = ''
  report.value = null

  if (!currentStudent.value) {
    await fetchStudents().catch(() => undefined)
  }

  const admissionNo = getAdmissionNo()
  if (!admissionNo || !reportId.value) {
    loading.value = false
    error.value = t('clinic.loadError')
    return
  }

  try {
    const [detailRes, diseaseRes] = await Promise.all([
      clinicApi.medicationApplication.detail.post(reportId.value, admissionNo),
      clinicApi.diseaseSetting.list.post({ type: 2, status: 1 })
    ])

    if (detailRes.code !== 0 || !detailRes.data) {
      throw new Error(detailRes.message || t('clinic.loadError'))
    }

    diseaseColumns.value = (diseaseRes.data || []).map((item) => ({
      text: diseaseLabel(item),
      value: item.id ?? ''
    }))

    const detail = detailRes.data
    const created = detail.createTime || detail.updateTime
    report.value = {
      ...detail,
      diseaseName: pickClinicColumnLabel(detail.diseaseId, diseaseColumns.value),
      createdTime: formatDateTime(created)
    }
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('clinic.loadError')
  } finally {
    loading.value = false
  }
}

function previewImage(url: string) {
  const urls = imageList.value.length ? imageList.value : [url]
  uni.previewImage({ current: url, urls })
}

function openMedicationLook(med: ClinicMedicationContent, index: number) {
  const payload = encodeURIComponent(JSON.stringify(med))
  uni.navigateTo({
    url: `/pages/student/clinic/report/medication/index?type=look&index=${index}&medicationitem=${payload}`
  })
}

function withdrawReport() {
  uni.showModal({
    title: t('clinic.withdraw'),
    content: t('clinic.withdrawConfirm'),
    confirmText: t('clinic.confirm'),
    cancelText: t('clinic.cancel'),
    success: async (res) => {
      if (!res.confirm || !report.value?.id) {
        return
      }
      const admissionNo = getAdmissionNo()
      if (!admissionNo) {
        return
      }
      uni.showLoading({ title: '', mask: true })
      try {
        const response = await clinicApi.medicationApplication.withdraw.post(
          report.value.id,
          admissionNo
        )
        if (response.code !== 0) {
          throw new Error(response.message || t('clinic.loadError'))
        }
        uni.showToast({ title: t('clinic.submitSuccess'), icon: 'none' })
        setTimeout(() => uni.navigateBack(), 500)
      } catch (withdrawError) {
        uni.showToast({
          title: withdrawError instanceof Error ? withdrawError.message : t('clinic.loadError'),
          icon: 'none'
        })
      } finally {
        uni.hideLoading()
      }
    }
  })
}
</script>

<style scoped lang="scss">
.clinic-report-detail-page {
  min-height: 100vh;
  background: #f6f7fb;

  &__scroll {
    height: calc(100vh - 88rpx);
    padding: 24rpx 32rpx 48rpx;
    box-sizing: border-box;
  }

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 20rpx;
  }

  &__date {
    font-size: 30rpx;
    color: #000;
  }

  &__status {
    font-size: 30rpx;

    &--pending {
      color: #ff5b00;
    }

    &--done {
      color: #999;
    }
  }

  &__card {
    margin-bottom: 20rpx;
    padding: 30rpx 24rpx;
    background: #fff;
    border-radius: 12rpx;
  }

  &__row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: 20rpx;

    &:last-child {
      margin-bottom: 0;
    }
  }

  &__label {
    flex-shrink: 0;
    margin-right: 20rpx;
    font-size: 30rpx;
    color: #666;
  }

  &__value {
    flex: 1;
    font-size: 30rpx;
    color: #000;
    text-align: right;
    word-break: break-all;
  }

  &__arrow {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    margin-left: 8rpx;
  }

  &__images {
    display: flex;
    flex-wrap: wrap;
    gap: 16rpx;
    margin-top: 20rpx;
  }

  &__image {
    width: 160rpx;
    height: 160rpx;
    border-radius: 8rpx;
  }

  &__signature {
    display: block;
    width: 100%;
    margin-top: 20rpx;
  }

  &__footer {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    padding: 24rpx 32rpx calc(24rpx + env(safe-area-inset-bottom));
    background: #fff;
    border-top: 1rpx solid #f3f4f6;
  }

  &__withdraw {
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
  }
}
</style>
