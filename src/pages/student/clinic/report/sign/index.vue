<template>
  <view class="clinic-sign-list-page">
    <page-nav-bar title-key="nav.clinicHealthLetterTitle" variant="light" />

    <auth-gate>
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('clinic.loadError')"
        :description="error"
        @retry="loadRecords" />

      <scroll-view
        v-else-if="records.length > 0"
        class="clinic-sign-list-page__scroll"
        scroll-y
        :show-scrollbar="false">
        <view
          v-for="item in records"
          :key="String(item.id ?? item.visitTime)"
          class="clinic-sign-list-page__card motion-pressable"
          @tap="openDetail(item)">
          <view class="clinic-sign-list-page__card-head">
            <text class="clinic-sign-list-page__date">{{ formatVisitTime(item.visitTime) }}</text>
            <text
              class="clinic-sign-list-page__status"
              :class="
                item.parentSignaturePath
                  ? 'clinic-sign-list-page__status--done'
                  : 'clinic-sign-list-page__status--pending'
              ">
              {{
                item.parentSignaturePath ? t('clinic.visitSigned') : t('clinic.visitPendingSign')
              }}
            </text>
          </view>
          <view class="clinic-sign-list-page__card-body">
            <view class="clinic-sign-list-page__row">
              <text class="clinic-sign-list-page__label">{{ t('clinic.chiefComplaint') }}</text>
              <text class="clinic-sign-list-page__value">{{ item.chiefComplaint || '--' }}</text>
            </view>
            <view class="clinic-sign-list-page__row">
              <text class="clinic-sign-list-page__label">{{ t('clinic.diagnosisAdvice') }}</text>
              <text class="clinic-sign-list-page__value">{{ item.diagnosisAdvice || '--' }}</text>
            </view>
            <view class="clinic-sign-list-page__row">
              <text class="clinic-sign-list-page__label">{{ t('clinic.physicalExam') }}</text>
              <text class="clinic-sign-list-page__value">{{ item.physicalExam || '--' }}</text>
            </view>
          </view>
        </view>
      </scroll-view>

      <empty-state v-else :title="t('clinic.noData')" />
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
import type { ClinicVisitRecord } from '@/types/modules/clinic'
import { onShow } from '@dcloudio/uni-app'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const loading = ref(false)
const error = ref('')
const records = ref<ClinicVisitRecord[]>([])

function getAdmissionNo(): string {
  const student = currentStudent.value
  return student?.admission_no || student?.admissonNo || ''
}

function formatVisitTime(value?: string) {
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

async function loadRecords() {
  loading.value = true
  error.value = ''
  records.value = []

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
    records.value = response.data || []
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('clinic.loadError')
  } finally {
    loading.value = false
  }
}

function openDetail(item: ClinicVisitRecord) {
  uni.navigateTo({
    url: `/pages/student/clinic/report/sign/detail?id=${encodeURIComponent(String(item.id ?? ''))}`
  })
}

onShow(() => {
  void loadRecords()
})
</script>

<style scoped lang="scss">
.clinic-sign-list-page {
  min-height: 100vh;
  background: #f6f7fb;

  &__scroll {
    height: calc(100vh - 88rpx);
    padding: 24rpx 32rpx 48rpx;
    box-sizing: border-box;
  }

  &__card {
    margin-bottom: 24rpx;
  }

  &__card-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16rpx;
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

  &__card-body {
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
    margin-right: 24rpx;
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
}
</style>
