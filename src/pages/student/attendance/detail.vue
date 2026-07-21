<template>
  <view class="attendance-detail-page">
    <page-nav-bar title-key="nav.attendanceEntranceDetailTitle" variant="light" />

    <auth-gate>
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('attendance.loadError')"
        :description="error"
        @retry="loadDetail" />

      <view v-else-if="detail" class="attendance-detail-page__body">
        <view class="attendance-detail-page__photo">
          <image
            v-if="detail.base64"
            class="attendance-detail-page__photo-img"
            :src="detail.base64"
            mode="widthFix" />
          <view v-else class="attendance-detail-page__photo-empty">
            <text class="attendance-detail-page__photo-empty-text">
              {{ t('attendance.noData') }}
            </text>
          </view>
        </view>

        <view class="attendance-detail-page__card">
          <view class="attendance-detail-page__row">
            <text class="attendance-detail-page__label">{{ t('attendance.date') }}</text>
            <text class="attendance-detail-page__value">{{ detail.date || '--' }}</text>
          </view>
          <view class="attendance-detail-page__row">
            <text class="attendance-detail-page__label">{{ t('attendance.time') }}</text>
            <text class="attendance-detail-page__value">{{ detail.time || '--' }}</text>
          </view>
          <view class="attendance-detail-page__row">
            <text class="attendance-detail-page__label">{{ t('attendance.status') }}</text>
            <text class="attendance-detail-page__value">{{ detail.status || '--' }}</text>
          </view>
        </view>
      </view>

      <empty-state v-else :title="t('attendance.noData')" />
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { attendanceApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useStudentContext } from '@/composables/use-student-context'
import type { AttendanceEntranceDetail } from '@/types/modules/attendance'
import { onLoad } from '@dcloudio/uni-app'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const loading = ref(false)
const error = ref('')
const recordId = ref('')
const detail = ref<AttendanceEntranceDetail | null>(null)

onLoad((query) => {
  if (query?.id) {
    recordId.value = String(query.id)
  }
  void loadDetail()
})

function getAdmissionNo() {
  const student = currentStudent.value
  return student?.admission_no || student?.admissonNo || ''
}

async function loadDetail() {
  if (!recordId.value) {
    error.value = t('attendance.loadError')
    return
  }

  loading.value = true
  error.value = ''

  if (!currentStudent.value) {
    await fetchStudents().catch(() => undefined)
  }

  const admissionNo = getAdmissionNo()
  if (!admissionNo) {
    loading.value = false
    error.value = t('attendance.loadError')
    return
  }

  try {
    const response = await attendanceApi.entranceDetail.get(admissionNo, recordId.value)
    if (response.code !== 0 || !response.data) {
      throw new Error(response.message || t('attendance.loadError'))
    }
    detail.value = response.data
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('attendance.loadError')
    detail.value = null
  } finally {
    loading.value = false
  }
}
</script>

<style scoped lang="scss">
.attendance-detail-page {
  min-height: 100vh;
  background: #f6f7fb;

  &__body {
    padding: 20rpx;
  }

  &__photo {
    padding: 20rpx 40rpx;
    background: #fff;
    border-radius: 12rpx;
  }

  &__photo-img {
    width: 100%;
  }

  &__photo-empty {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 400rpx;
    background: #f6f7fb;
    border-radius: 8rpx;
  }

  &__photo-empty-text {
    font-size: 30rpx;
    color: #666;
  }

  &__card {
    margin-top: 20rpx;
    padding: 0 20rpx;
    background: #fff;
    border-radius: 12rpx;
  }

  &__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 24rpx 0;
    border-bottom: 1rpx solid #ececec;

    &:last-child {
      border-bottom: none;
    }
  }

  &__label {
    font-size: 30rpx;
    color: #666;
  }

  &__value {
    font-size: 30rpx;
    color: #000;
  }
}
</style>
