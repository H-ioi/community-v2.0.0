<template>
  <view class="leave-detail-page">
    <page-nav-bar title-key="nav.attendanceLeaveDetailTitle" variant="light" />

    <auth-gate>
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('attendance.loadError')"
        :description="error"
        @retry="loadDetail" />

      <view v-else-if="detail" class="leave-detail-page__body">
        <view class="leave-detail-page__card">
          <view class="leave-detail-page__row">
            <text class="leave-detail-page__label">{{ t('attendance.studentName') }}</text>
            <text class="leave-detail-page__value">{{ detail.studentName || '--' }}</text>
          </view>
          <view class="leave-detail-page__row">
            <text class="leave-detail-page__label">{{ t('attendance.school') }}</text>
            <text class="leave-detail-page__value">{{ detail.studentSchool || '--' }}</text>
          </view>
          <view class="leave-detail-page__row">
            <text class="leave-detail-page__label">{{ t('attendance.grade') }}</text>
            <text class="leave-detail-page__value">{{ detail.studentGrade || '--' }}</text>
          </view>
          <view class="leave-detail-page__row">
            <text class="leave-detail-page__label">{{ t('attendance.formClass') }}</text>
            <text class="leave-detail-page__value">{{ detail.studentClass || '--' }}</text>
          </view>
          <view class="leave-detail-page__row">
            <text class="leave-detail-page__label">{{ t('attendance.typeOfLeave') }}</text>
            <text class="leave-detail-page__value">{{ getLeaveTypeLabel(detail.type) }}</text>
          </view>
          <view class="leave-detail-page__row">
            <text class="leave-detail-page__label">{{ t('attendance.attendanceScope') }}</text>
            <text class="leave-detail-page__value">{{ formatScope(detail.scope) }}</text>
          </view>
          <view class="leave-detail-page__row">
            <text class="leave-detail-page__label">{{ t('attendance.isFixedLeave') }}</text>
            <text class="leave-detail-page__value">
              {{ isFixedLeave(detail) ? t('attendance.yes') : t('attendance.no') }}
            </text>
          </view>
          <view class="leave-detail-page__row">
            <text class="leave-detail-page__label">{{ t('attendance.startTime') }}</text>
            <text class="leave-detail-page__value">{{ detail.beginTime || '--' }}</text>
          </view>
          <view class="leave-detail-page__row">
            <text class="leave-detail-page__label">{{ t('attendance.endTime') }}</text>
            <text class="leave-detail-page__value">{{ detail.endTime || '--' }}</text>
          </view>
          <view v-if="isFixedLeave(detail)" class="leave-detail-page__row">
            <text class="leave-detail-page__label">{{ t('attendance.weekDays') }}</text>
            <text class="leave-detail-page__value">{{ formatWeekDays(detail.weekDays) }}</text>
          </view>
          <view v-if="isFixedLeave(detail)" class="leave-detail-page__row">
            <text class="leave-detail-page__label">{{ t('attendance.timePeriod') }}</text>
            <text class="leave-detail-page__value">{{ formatDateLimit(detail.dateLimit) }}</text>
          </view>
          <view v-if="detail.extendTime" class="leave-detail-page__row">
            <text class="leave-detail-page__label">{{ t('attendance.extendTime') }}</text>
            <text class="leave-detail-page__value">{{ detail.extendTime }}</text>
          </view>
          <view v-if="detail.remark" class="leave-detail-page__row leave-detail-page__row--stack">
            <text class="leave-detail-page__label">{{ t('attendance.approvalOpinion') }}</text>
            <text class="leave-detail-page__value leave-detail-page__value--block">
              {{ detail.remark }}
            </text>
          </view>
          <view class="leave-detail-page__row leave-detail-page__row--stack">
            <text class="leave-detail-page__label">{{ t('attendance.leaveReason') }}</text>
            <text class="leave-detail-page__value leave-detail-page__value--block">
              {{ detail.reason || '--' }}
            </text>
          </view>
          <view class="leave-detail-page__row leave-detail-page__row--stack">
            <text class="leave-detail-page__label">{{ t('attendance.attachments') }}</text>
            <view v-if="detail.files && detail.files.length > 0" class="leave-detail-page__files">
              <image
                v-for="(file, index) in detail.files"
                :key="`${file}-${index}`"
                class="leave-detail-page__file"
                :src="file"
                mode="widthFix"
                @tap="previewImage(file)" />
            </view>
            <text v-else class="leave-detail-page__value">{{ t('attendance.noAttachments') }}</text>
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
import type { AttendanceLeaveDetail, AttendanceLeaveScope } from '@/types/modules/attendance'
import { onLoad } from '@dcloudio/uni-app'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const loading = ref(false)
const error = ref('')
const leaveId = ref('')
const detail = ref<AttendanceLeaveDetail | null>(null)

onLoad((query) => {
  if (query?.id) {
    leaveId.value = String(query.id)
  }
  void loadDetail()
})

function isFixedLeave(item: AttendanceLeaveDetail) {
  const fixed = item.fixed ?? item.isFixed
  return fixed == 1 || fixed === '101'
}

function getLeaveTypeLabel(value?: string | number) {
  const map: Record<string, string> = {
    '101': t('attendance.personalLeave'),
    '102': t('attendance.sickLeave')
  }
  return map[String(value)] || String(value ?? '-')
}

function getWeekDayLabel(value: string) {
  const map: Record<string, string> = {
    monday: t('attendance.weekMonday'),
    tuesday: t('attendance.weekTuesday'),
    wednesday: t('attendance.weekWednesday'),
    thursday: t('attendance.weekThursday'),
    friday: t('attendance.weekFriday')
  }
  return map[value] || value
}

function formatWeekDays(weekDays?: string[]) {
  if (!weekDays || weekDays.length === 0) {
    return '-'
  }
  return weekDays.map((day) => getWeekDayLabel(day)).join('、')
}

function formatDateLimit(dateLimit?: string | string[]) {
  if (!dateLimit) {
    return '-'
  }
  if (Array.isArray(dateLimit)) {
    if (dateLimit.length === 0) {
      return '-'
    }
    return dateLimit.join('-')
  }
  return dateLimit
}

function getScopeLabel(value: AttendanceLeaveScope) {
  const map: Record<AttendanceLeaveScope, string> = {
    course: t('attendance.scopeCourse'),
    dorm: t('attendance.scopeDorm'),
    bus: t('attendance.scopeBus')
  }
  return map[value] || value
}

function formatScope(scope?: AttendanceLeaveScope[]) {
  if (!scope || scope.length === 0) {
    return '--'
  }
  return scope.map((item) => getScopeLabel(item)).join('、')
}

function previewImage(current: string) {
  const urls = detail.value?.files || []
  if (urls.length === 0) {
    return
  }
  uni.previewImage({ current, urls })
}

async function loadDetail() {
  if (!leaveId.value) {
    error.value = t('attendance.loadError')
    return
  }

  loading.value = true
  error.value = ''

  try {
    const response = await attendanceApi.leaveDetail.get(leaveId.value)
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
.leave-detail-page {
  min-height: 100vh;
  background: #f6f7fb;

  &__body {
    padding: 20rpx;
  }

  &__card {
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

    &--stack {
      flex-direction: column;
      align-items: flex-start;
      gap: 16rpx;
    }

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
    text-align: right;

    &--block {
      width: 100%;
      text-align: left;
      line-height: 42rpx;
    }
  }

  &__files {
    display: flex;
    flex-wrap: wrap;
    gap: 16rpx;
  }

  &__file {
    width: 180rpx;
    border-radius: 8rpx;
  }
}
</style>
