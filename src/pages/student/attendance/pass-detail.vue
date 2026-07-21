<template>
  <view class="pass-detail-page">
    <page-nav-bar title-key="nav.attendancePassDetailTitle" variant="light" />

    <auth-gate>
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('attendance.loadError')"
        :description="error"
        @retry="loadDetail" />

      <view v-else-if="detail" class="pass-detail-page__body">
        <view class="pass-detail-page__hero">
          <image
            v-if="detail.studentAvatar"
            class="pass-detail-page__avatar"
            :src="detail.studentAvatar"
            mode="aspectFill" />
          <view v-else class="pass-detail-page__avatar pass-detail-page__avatar--empty" />
          <text class="pass-detail-page__name">{{ detail.studentName || '--' }}</text>
          <text class="pass-detail-page__grade">
            {{ detail.studentGrade || '-' }}
            <text class="pass-detail-page__class">{{ detail.studentClass || '-' }}</text>
          </text>
        </view>

        <view class="pass-detail-page__card">
          <view class="pass-detail-page__row">
            <text class="pass-detail-page__label">{{ t('attendance.school') }}</text>
            <text class="pass-detail-page__value">{{ detail.studentSchool || '--' }}</text>
          </view>
          <view class="pass-detail-page__row">
            <text class="pass-detail-page__label">{{ t('attendance.gradeStudentId') }}</text>
            <text class="pass-detail-page__value">{{ detail.studentNo || '--' }}</text>
          </view>
          <view class="pass-detail-page__row">
            <text class="pass-detail-page__label">{{ t('attendance.releaseWay') }}</text>
            <text class="pass-detail-page__value">{{ getReleaseWayLabel(detail.way) }}</text>
          </view>
          <view class="pass-detail-page__row">
            <text class="pass-detail-page__label">{{ t('attendance.releasePerson') }}</text>
            <text class="pass-detail-page__value">{{ detail.createdBy || '--' }}</text>
          </view>
          <view class="pass-detail-page__row">
            <text class="pass-detail-page__label">{{ t('attendance.releaseTime') }}</text>
            <text class="pass-detail-page__value">
              {{ detail.passTime || '--' }} {{ formatDateLimit(detail.dateLimit) }}
            </text>
          </view>
          <view class="pass-detail-page__row">
            <text class="pass-detail-page__label">{{ t('attendance.remark') }}</text>
            <text class="pass-detail-page__value">{{ detail.memo || '--' }}</text>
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
import type { AttendanceReleaseDetail } from '@/types/modules/attendance'
import { onLoad } from '@dcloudio/uni-app'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const loading = ref(false)
const error = ref('')
const passId = ref('')
const detail = ref<AttendanceReleaseDetail | null>(null)

onLoad((query) => {
  if (query?.id) {
    passId.value = String(query.id)
  }
  void loadDetail()
})

function formatDateLimit(value?: string | string[]) {
  if (Array.isArray(value)) {
    return value.join('-')
  }
  return value || ''
}

function getReleaseWayLabel(value?: string) {
  const map: Record<string, string> = {
    parents: t('attendance.pickupGuardian'),
    self: t('attendance.selfLeave')
  }
  return map[value || ''] || '-'
}

async function loadDetail() {
  if (!passId.value) {
    error.value = t('attendance.loadError')
    return
  }

  loading.value = true
  error.value = ''

  try {
    const response = await attendanceApi.releaseDetail.get(passId.value)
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
.pass-detail-page {
  min-height: 100vh;
  background: #f6f7fb;

  &__body {
    padding: 20rpx;
  }

  &__hero {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 30rpx 20rpx;
    background: #fff;
    border-radius: 20rpx;
  }

  &__avatar {
    width: 300rpx;
    height: 400rpx;
    border-radius: 20rpx;
    background: #f0f0f0;

    &--empty {
      background: #f0f0f0;
    }
  }

  &__name {
    margin-top: 20rpx;
    font-size: 32rpx;
    font-weight: 600;
    color: #000;
  }

  &__grade {
    margin-top: 12rpx;
    font-size: 28rpx;
    color: #333;
  }

  &__class {
    margin-left: 10rpx;
  }

  &__card {
    margin-top: 20rpx;
    padding: 0 20rpx;
    background: #fff;
    border-radius: 20rpx;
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
    max-width: 60%;
    font-size: 30rpx;
    color: #000;
    text-align: right;
  }
}
</style>
