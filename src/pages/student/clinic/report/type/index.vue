<template>
  <view class="clinic-report-type-page">
    <page-nav-bar title-key="nav.clinicReportTypeTitle" variant="light" />

    <auth-gate>
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('clinic.loadError')"
        :description="error"
        @retry="checkUnread" />

      <view v-else class="clinic-report-type-page__body">
        <view
          class="clinic-report-type-page__item motion-pressable"
          @tap="openReport('healthreport')">
          <image
            class="clinic-report-type-page__item-bg"
            :src="healthReportIconUrl"
            mode="widthFix" />
          <text
            class="clinic-report-type-page__item-text clinic-report-type-page__item-text--report">
            {{ t('clinic.healthReport') }}
          </text>
        </view>

        <view class="clinic-report-type-page__item motion-pressable" @tap="openReport('letter')">
          <image
            class="clinic-report-type-page__item-bg"
            :src="healthLetterIconUrl"
            mode="widthFix" />
          <view v-if="hasUnread" class="clinic-report-type-page__unread" />
          <text
            class="clinic-report-type-page__item-text clinic-report-type-page__item-text--letter">
            {{ t('clinic.healthLetter') }}
          </text>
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
import type { ClinicVisitRecord } from '@/types/modules/clinic'
import { getMediaUrl } from '@/utils/modules/media'
import { onShow } from '@dcloudio/uni-app'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const loading = ref(false)
const error = ref('')
const hasUnread = ref(false)

const healthReportIconUrl = getMediaUrl('icon_clinic_health_report.png')
const healthLetterIconUrl = getMediaUrl('icon_clinic_health_letter.png')

function getAdmissionNo(): string {
  const student = currentStudent.value
  return student?.admission_no || student?.admissonNo || ''
}

async function checkUnread() {
  loading.value = true
  error.value = ''
  hasUnread.value = false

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
    const response = await clinicApi.visitRecord.list.post(admissionNo)
    if (response.code !== 0) {
      throw new Error(response.message || t('clinic.loadError'))
    }
    hasUnread.value = (response.data || []).some(
      (item: ClinicVisitRecord) => !item.parentSignaturePath
    )
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('clinic.loadError')
  } finally {
    loading.value = false
  }
}

function openReport(type: 'healthreport' | 'letter') {
  if (type === 'healthreport') {
    uni.navigateTo({ url: '/pages/student/clinic/report/info/healthreport' })
    return
  }
  uni.navigateTo({ url: '/pages/student/clinic/report/sign/index' })
}

onShow(() => {
  void checkUnread()
})
</script>

<style scoped lang="scss">
.clinic-report-type-page {
  min-height: 100vh;
  background: #f6f7fb;

  &__body {
    padding: 40rpx;
  }

  &__item {
    position: relative;
    margin-bottom: 30rpx;
    overflow: hidden;
    border-radius: 12rpx;
  }

  &__item-bg {
    display: block;
    width: 100%;
  }

  &__item-text {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    padding: 30rpx;
    box-sizing: border-box;
    font-size: 44rpx;
    font-weight: 400;
    line-height: 60rpx;

    &--report {
      color: #e19249;
    }

    &--letter {
      color: #5d9bc8;
    }
  }

  &__unread {
    position: absolute;
    top: 20rpx;
    right: 20rpx;
    width: 30rpx;
    height: 30rpx;
    background: rgba(255, 91, 0, 0.9);
    border-radius: 50%;
  }
}
</style>
