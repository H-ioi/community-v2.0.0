<template>
  <view class="clinic-annual-page">
    <page-nav-bar title-key="nav.clinicAnnualReportTitle" variant="light" />

    <auth-gate>
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('clinic.loadError')"
        :description="error"
        @retry="loadReports" />

      <view v-else class="clinic-annual-page__body">
        <view class="clinic-annual-page__summary">
          <view class="clinic-annual-page__summary-text">
            <text class="clinic-annual-page__summary-label">
              {{ t('clinic.annualRecentExam') }}
            </text>
            <text class="clinic-annual-page__summary-date">{{ latestExamDate || '--' }}</text>
          </view>
          <image class="clinic-annual-page__summary-icon" :src="summaryIconUrl" mode="widthFix" />
        </view>

        <view v-if="reportList.length > 0" class="clinic-annual-page__list">
          <view
            v-for="(item, index) in reportList"
            :key="`${item.examYear || ''}-${item.examDate || ''}-${index}`"
            class="clinic-annual-page__card">
            <view class="clinic-annual-page__card-main">
              <text class="clinic-annual-page__card-title">
                {{ item.examYear || getYearFromDate(item.examDate)
                }}{{ t('clinic.annualReportSuffix') }}
              </text>
              <text class="clinic-annual-page__card-row">
                {{ t('clinic.annualUploadDate') }}： {{ formatDate(item.examDate) || '--' }}
              </text>
            </view>
            <view class="clinic-annual-page__view-btn motion-pressable" @tap="viewReport(item)">
              {{ t('clinic.proofView') }}
            </view>
          </view>
        </view>

        <empty-state v-else :title="t('clinic.annualNoReport')" />
      </view>
    </auth-gate>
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
import type { ClinicAnnualHealthExam } from '@/types/modules/clinic'
import { openRemoteDocument } from '@/composables/use-remote-file'
import { getMediaUrl, isRemoteImageUrl, resolveRemoteFileUrl } from '@/utils/modules/media'
import { onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const loading = ref(false)
const error = ref('')
const reportList = ref<ClinicAnnualHealthExam[]>([])

const summaryIconUrl = getMediaUrl('doctor_icon_04.png')

const latestExamDate = computed(() => {
  const first = reportList.value[0]
  return first ? formatDate(first.examDate) : ''
})

function getAdmissionNo(): string {
  const student = currentStudent.value
  return student?.admission_no || student?.admissonNo || ''
}

function formatDate(value?: string): string {
  if (!value) {
    return ''
  }
  const str = String(value)
  return str.length >= 10 ? str.slice(0, 10) : str
}

function getYearFromDate(value?: string): string {
  const date = formatDate(value)
  return date ? date.slice(0, 4) : ''
}

function normalizeReports(
  data: ClinicAnnualHealthExam[] | ClinicAnnualHealthExam | null | undefined
): ClinicAnnualHealthExam[] {
  // 对齐旧 annualreport.normalizeReports：支持单对象
  const list = Array.isArray(data) ? data : data ? [data] : []
  return list
    .filter((item) => item && typeof item === 'object')
    .sort((a, b) => {
      const aTime = new Date(a.examDate || a.examYear || 0).getTime() || 0
      const bTime = new Date(b.examDate || b.examYear || 0).getTime() || 0
      return bTime - aTime
    })
}

function getReportViewUrls(report: ClinicAnnualHealthExam): string[] {
  const fromList = (Array.isArray(report.urls) ? report.urls : [])
    .map((item) => resolveRemoteFileUrl(String(item).trim()))
    .filter(Boolean)
  if (fromList.length > 0) {
    return fromList
  }
  const single = resolveRemoteFileUrl(report.url)
  return single ? [single] : []
}

async function loadReports() {
  loading.value = true
  error.value = ''

  if (!currentStudent.value) {
    await fetchStudents().catch(() => undefined)
  }

  const admissionNo = getAdmissionNo()
  if (!admissionNo) {
    loading.value = false
    error.value = t('clinic.loadError')
    return
  }

  try {
    const response = await clinicApi.annualHealthExam.list.post(admissionNo)
    if (response.code !== 0) {
      throw new Error(response.message || t('clinic.loadError'))
    }
    reportList.value = normalizeReports(response.data || [])
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('clinic.loadError')
    reportList.value = []
  } finally {
    loading.value = false
  }
}

function viewReport(report: ClinicAnnualHealthExam) {
  const urls = getReportViewUrls(report)
  if (urls.length === 0) {
    uni.showToast({ title: t('clinic.annualReportNoFile'), icon: 'none' })
    return
  }
  const url = urls[0]
  if (isRemoteImageUrl(url)) {
    uni.previewImage({ current: url, urls })
    return
  }
  openRemoteDocument(url, {
    loadingTitle: t('clinic.medicalOpeningPdf'),
    downloadFailedMessage: t('clinic.annualReportDownloadFailed'),
    openFailedMessage: t('clinic.annualReportOpenFailed')
  })
}

onShow(() => {
  void loadReports()
})
</script>

<style scoped lang="scss">
.clinic-annual-page {
  min-height: 100vh;
  background: #f6f7fb;

  &__body {
    padding: 24rpx;
    box-sizing: border-box;
  }

  &__summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 264rpx;
    padding: 46rpx 44rpx;
    background: #fff8f1;
    border-radius: 20rpx;
    box-shadow: 0 4rpx 14rpx rgba(0, 0, 0, 0.04);
    box-sizing: border-box;
  }

  &__summary-text {
    flex: 1;
    min-width: 0;
  }

  &__summary-label {
    display: block;
    font-size: 26rpx;
    line-height: 36rpx;
    color: #999999;
  }

  &__summary-date {
    display: block;
    margin-top: 20rpx;
    font-size: 42rpx;
    font-weight: 500;
    line-height: 56rpx;
    color: #111111;
  }

  &__summary-icon {
    flex-shrink: 0;
    width: 146rpx;
  }

  &__card {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 208rpx;
    padding: 42rpx 44rpx;
    margin-top: 28rpx;
    background: #ffffff;
    border-radius: 20rpx;
    box-shadow: 0 4rpx 14rpx rgba(0, 0, 0, 0.04);
    box-sizing: border-box;
  }

  &__card-main {
    flex: 1;
    min-width: 0;
    padding-right: 24rpx;
  }

  &__card-title {
    display: block;
    margin-bottom: 28rpx;
    font-size: 34rpx;
    font-weight: 600;
    line-height: 48rpx;
    color: #111111;
  }

  &__card-row {
    display: block;
    margin-top: 8rpx;
    font-size: 28rpx;
    line-height: 38rpx;
    color: #999999;
  }

  &__view-btn {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 128rpx;
    height: 64rpx;
    font-size: 26rpx;
    color: #ffffff;
    background: #2c3e50;
    border-radius: 32rpx;
  }
}
</style>
