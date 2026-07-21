<template>
  <view class="attendance-page">
    <page-nav-bar title-key="nav.attendanceTitle" variant="dark" />

    <auth-gate>
      <page-skeleton v-if="loading && !initialized" />

      <error-state
        v-else-if="error"
        :title="t('attendance.loadError')"
        :description="error"
        @retry="refreshActiveTab" />

      <view v-else class="attendance-page__body">
        <view class="attendance-page__tabs">
          <view
            v-for="tab in tabs"
            :key="tab.key"
            class="attendance-page__tab"
            :class="{ 'attendance-page__tab--active': activeTab === tab.key }"
            @tap="switchTab(tab.key)">
            <text class="attendance-page__tab-text">{{ t(tab.labelKey) }}</text>
          </view>
          <view
            class="attendance-page__tab-indicator"
            :style="{ transform: `translateX(${activeTabIndex * 100}%)` }" />
        </view>

        <swiper
          class="attendance-page__swiper"
          :current="activeTabIndex"
          :duration="300"
          easing-function="easeInOutCubic"
          @change="onSwiperChange">
          <swiper-item class="attendance-page__swiper-item">
            <scroll-view
              class="attendance-page__scroll"
              scroll-y
              :show-scrollbar="false"
              @scrolltolower="loadMore">
              <view class="attendance-page__panel">
                <view v-if="entranceGroups.length > 0">
                  <view
                    v-for="group in entranceGroups"
                    :key="group.date"
                    class="attendance-page__entrance-group">
                    <text class="attendance-page__entrance-date">{{ group.date }}</text>
                    <view
                      v-for="record in group.list"
                      :key="String(record.recordId || record.time)"
                      class="attendance-page__entrance-card motion-pressable"
                      @tap="openEntranceDetail(record)">
                      <text class="attendance-page__entrance-text">
                        {{ formatEntranceTime(record.time) }}
                        {{ record.status || '--' }}
                        {{ record.location || '' }}
                      </text>
                    </view>
                  </view>
                </view>
                <empty-state v-else :title="t('attendance.noData')" />
              </view>
            </scroll-view>
          </swiper-item>

          <swiper-item class="attendance-page__swiper-item">
            <scroll-view
              class="attendance-page__scroll"
              scroll-y
              :show-scrollbar="false"
              @scrolltolower="loadMore">
              <view class="attendance-page__panel">
                <view
                  v-if="leaveList.length > 0"
                  class="attendance-page__list attendance-page__list--leave">
                  <view
                    v-for="item in leaveList"
                    :key="String(item.id)"
                    class="attendance-page__record-card attendance-page__record-card--leave motion-pressable"
                    @tap="openLeaveDetail(item)">
                    <view class="attendance-page__record-card-header">
                      <text class="attendance-page__record-card-date">{{ item.createdAt }}</text>
                      <view
                        class="attendance-page__status-badge"
                        :style="{
                          backgroundColor: getLeaveStatusStyle(item.status).badgeBg,
                          color: getLeaveStatusStyle(item.status).badgeColor
                        }">
                        <text class="attendance-page__status-badge-text">
                          {{ getLeaveStatusStyle(item.status).label }}
                        </text>
                      </view>
                    </view>

                    <view class="attendance-page__record-card-body">
                      <view class="attendance-page__record-row">
                        <text class="attendance-page__record-label">
                          {{ t('attendance.typeOfLeave') }}
                        </text>
                        <text class="attendance-page__record-value">
                          {{ getLeaveTypeLabel(item.type) }}
                        </text>
                      </view>
                      <view class="attendance-page__record-row">
                        <text class="attendance-page__record-label">
                          {{ t('attendance.startTime') }}
                        </text>
                        <text class="attendance-page__record-value">{{ item.beginTime }}</text>
                      </view>
                      <view class="attendance-page__record-row">
                        <text class="attendance-page__record-label">
                          {{ t('attendance.endTime') }}
                        </text>
                        <text class="attendance-page__record-value">{{ item.endTime }}</text>
                      </view>
                    </view>

                    <view
                      v-if="item.status === '1101' && item.cancelLeave !== 102"
                      class="attendance-page__action-btn attendance-page__action-btn--primary"
                      @tap.stop="openCancelLeave(item)">
                      {{ t('attendance.cancelLeave') }}
                    </view>
                    <view
                      v-else-if="item.status === '1100' || item.status === '1103'"
                      class="attendance-page__action-btn attendance-page__action-btn--warning"
                      @tap.stop="confirmCancelLeaveBack(item)">
                      {{ t('attendance.release') }}
                    </view>
                  </view>
                </view>
                <empty-state v-else :title="t('attendance.noData')" />
              </view>
            </scroll-view>
          </swiper-item>

          <swiper-item class="attendance-page__swiper-item">
            <scroll-view
              class="attendance-page__scroll"
              scroll-y
              :show-scrollbar="false"
              @scrolltolower="loadMore">
              <view class="attendance-page__panel">
                <view
                  v-if="releaseList.length > 0"
                  class="attendance-page__list attendance-page__list--release">
                  <view
                    v-for="item in releaseList"
                    :key="String(item.id)"
                    class="attendance-page__record-card attendance-page__record-card--release motion-pressable"
                    @tap="openReleaseDetail(item)">
                    <view
                      class="attendance-page__record-card-header attendance-page__record-card-header--divider">
                      <text
                        class="attendance-page__record-card-date attendance-page__record-card-date--sm">
                        {{ item.createdAt }}
                      </text>
                      <text
                        class="attendance-page__record-card-status"
                        :style="{ color: getReleaseStatusStyle(item.status).color }">
                        {{ getReleaseStatusStyle(item.status).label }}
                      </text>
                    </view>

                    <view
                      class="attendance-page__record-card-body attendance-page__record-card-body--release">
                      <view class="attendance-page__record-row">
                        <text class="attendance-page__record-label">
                          {{ t('attendance.intervieweeName') }}
                        </text>
                        <text class="attendance-page__record-value">{{ item.studentName }}</text>
                      </view>
                      <view class="attendance-page__record-row">
                        <text class="attendance-page__record-label">
                          {{ t('attendance.gradeClass') }}
                        </text>
                        <text class="attendance-page__record-value">
                          {{ item.studentGrade || '-' }} / {{ item.studentClass || '-' }}
                        </text>
                      </view>
                      <view class="attendance-page__record-row">
                        <text class="attendance-page__record-label">
                          {{ t('attendance.releaseWay') }}
                        </text>
                        <text class="attendance-page__record-value">
                          {{ getReleaseWayLabel(item.way) }}
                        </text>
                      </view>
                      <view class="attendance-page__record-row">
                        <text class="attendance-page__record-label">
                          {{ t('attendance.releasePerson') }}
                        </text>
                        <text class="attendance-page__record-value">{{ item.createdBy }}</text>
                      </view>
                      <view class="attendance-page__record-row">
                        <text class="attendance-page__record-label">
                          {{ t('attendance.releaseTime') }}
                        </text>
                        <text class="attendance-page__record-value">
                          {{ item.passTime }}
                          {{ formatDateLimit(item.dateLimit) }}
                        </text>
                      </view>
                    </view>
                  </view>
                </view>
                <empty-state v-else :title="t('attendance.noData')" />
              </view>
            </scroll-view>
          </swiper-item>
        </swiper>

        <image
          class="attendance-page__fab motion-pressable"
          :src="leaveFabIconUrl"
          mode="widthFix"
          @tap="openLeaveApplication" />
      </view>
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
import type {
  AttendanceEntranceGroup,
  AttendanceEntranceRecord,
  AttendanceLeaveRecord,
  AttendanceReleaseRecord,
  AttendanceTabKey
} from '@/types/modules/attendance'
import { authNavigate } from '@/utils/auth-router'
import { getMediaUrl } from '@/utils/modules/media'
import { consumeAttendanceRestoreTab } from '@/utils/storage'
import { onLoad, onReachBottom, onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const PAGE_SIZE = 100

const { t } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const tabs: Array<{ key: AttendanceTabKey; labelKey: string }> = [
  { key: 'entrance', labelKey: 'attendance.tabEntrance' },
  { key: 'leave', labelKey: 'attendance.tabLeave' },
  { key: 'release', labelKey: 'attendance.tabRelease' }
]

const leaveFabIconUrl = getMediaUrl('icon_leave.png')

const activeTab = ref<AttendanceTabKey>('entrance')
const loading = ref(false)
const initialized = ref(false)
const error = ref('')
const submitting = ref(false)

const entranceGroups = ref<AttendanceEntranceGroup[]>([])
const leaveList = ref<AttendanceLeaveRecord[]>([])
const releaseList = ref<AttendanceReleaseRecord[]>([])

const entranceFinished = ref(false)
const leaveFinished = ref(false)
const releaseFinished = ref(false)

const entrancePage = ref(0)
const leavePage = ref(0)
const releasePage = ref(0)

const activeTabIndex = computed(() => tabs.findIndex((tab) => tab.key === activeTab.value))

function isAttendanceTabKey(value: unknown): value is AttendanceTabKey {
  return value === 'entrance' || value === 'leave' || value === 'release'
}

function applyTabFromQuery(tab?: string) {
  if (tab && isAttendanceTabKey(tab)) {
    activeTab.value = tab
  }
}

function applyRestoredTab() {
  const restored = consumeAttendanceRestoreTab()
  if (restored) {
    activeTab.value = restored
  }
}

onLoad((query) => {
  applyTabFromQuery(query?.tab ? String(query.tab) : undefined)
})

function getAdmissionNo() {
  const student = currentStudent.value
  return student?.admission_no || student?.admissonNo || ''
}

function formatEntranceTime(time?: string) {
  return time ? time.substring(0, 5) : '--'
}

function formatDateLimit(value?: string | string[]) {
  if (Array.isArray(value)) {
    return value.join('-')
  }
  return value || ''
}

function getLeaveTypeLabel(value?: string | number) {
  const map: Record<string, string> = {
    '101': t('attendance.personalLeave'),
    '102': t('attendance.sickLeave')
  }
  return map[String(value)] || String(value ?? '-')
}

function getReleaseWayLabel(value?: string) {
  const map: Record<string, string> = {
    parents: t('attendance.pickupGuardian'),
    self: t('attendance.selfLeave')
  }
  return map[value || ''] || '-'
}

function getLeaveStatusStyle(status?: string) {
  const neutralBadge = { badgeBg: '#e7e8e9', badgeColor: 'rgba(67, 71, 76, 0.7)' }
  const map: Record<string, { label: string; badgeBg: string; badgeColor: string }> = {
    '1100': {
      label: t('attendance.leaveStatusPending'),
      badgeBg: '#fff3e8',
      badgeColor: '#f0853e'
    },
    '102': { label: t('attendance.leaveStatusRejected'), ...neutralBadge },
    '101': { label: t('attendance.leaveStatusCanceled'), ...neutralBadge },
    '1101': {
      label: t('attendance.leaveStatusApproved'),
      badgeBg: '#e8f9ea',
      badgeColor: '#2e9b38'
    },
    '1102': { label: t('attendance.leaveStatusEnded'), ...neutralBadge },
    '104': { label: t('attendance.leaveStatusHasCancel'), ...neutralBadge },
    '1103': {
      label: t('attendance.leaveStatusPendingLeave'),
      badgeBg: '#e8f4fc',
      badgeColor: '#49a4e3'
    }
  }
  return (
    map[status || ''] || {
      label: status || '-',
      ...neutralBadge
    }
  )
}

function getReleaseStatusStyle(status?: string) {
  const map: Record<string, { label: string; color: string }> = {
    '0': { label: t('attendance.releaseStatusEffective'), color: '#2e9b38' },
    '1': { label: t('attendance.releaseStatusExpired'), color: '#94a3b8' },
    '3': { label: t('attendance.releaseStatusExpired'), color: '#94a3b8' }
  }
  return (
    map[status || ''] || {
      label: status || '-',
      color: '#94a3b8'
    }
  )
}

function resetTabState(tab: AttendanceTabKey) {
  if (tab === 'entrance') {
    entranceGroups.value = []
    entrancePage.value = 0
    entranceFinished.value = false
    return
  }
  if (tab === 'leave') {
    leaveList.value = []
    leavePage.value = 0
    leaveFinished.value = false
    return
  }
  releaseList.value = []
  releasePage.value = 0
  releaseFinished.value = false
}

async function loadActiveTab(append = false) {
  if (!append) {
    loading.value = true
    error.value = ''
  }

  if (!currentStudent.value) {
    await fetchStudents().catch(() => undefined)
  }

  const admissionNo = getAdmissionNo()
  if (!admissionNo) {
    resetTabState(activeTab.value)
    initialized.value = true
    loading.value = false
    return
  }

  const pageParam = {
    offset:
      (activeTab.value === 'entrance'
        ? entrancePage.value
        : activeTab.value === 'leave'
          ? leavePage.value
          : releasePage.value) * PAGE_SIZE,
    limit: PAGE_SIZE
  }

  try {
    if (activeTab.value === 'entrance') {
      if (entranceFinished.value) {
        return
      }
      const response = await attendanceApi.entranceRecords.get(admissionNo, pageParam)
      if (response.code !== 0) {
        throw new Error(response.message || t('attendance.loadError'))
      }
      entranceGroups.value = append ? [...entranceGroups.value, ...response.data] : response.data
      if (response.data.length === 0) {
        entranceFinished.value = true
      } else {
        entrancePage.value += 1
      }
    } else if (activeTab.value === 'leave') {
      if (leaveFinished.value) {
        return
      }
      const response = await attendanceApi.leaveRecords.get(admissionNo, pageParam)
      if (response.code !== 0) {
        throw new Error(response.message || t('attendance.loadError'))
      }
      leaveList.value = append ? [...leaveList.value, ...response.data] : response.data
      if (response.data.length === 0) {
        leaveFinished.value = true
      } else {
        leavePage.value += 1
      }
    } else {
      if (releaseFinished.value) {
        return
      }
      const response = await attendanceApi.releaseRecords.get(admissionNo, pageParam)
      if (response.code !== 0) {
        throw new Error(response.message || t('attendance.loadError'))
      }
      releaseList.value = append ? [...releaseList.value, ...response.data] : response.data
      if (response.data.length === 0) {
        releaseFinished.value = true
      } else {
        releasePage.value += 1
      }
    }
    initialized.value = true
  } catch (loadError) {
    if (!append) {
      error.value = loadError instanceof Error ? loadError.message : t('attendance.loadError')
    }
  } finally {
    loading.value = false
  }
}

function refreshActiveTab() {
  resetTabState(activeTab.value)
  void loadActiveTab(false)
}

function switchTab(tab: AttendanceTabKey) {
  if (activeTab.value === tab) {
    return
  }
  activeTab.value = tab
  error.value = ''
  const hasData =
    (tab === 'entrance' && entranceGroups.value.length > 0) ||
    (tab === 'leave' && leaveList.value.length > 0) ||
    (tab === 'release' && releaseList.value.length > 0)
  if (!hasData) {
    void loadActiveTab(false)
  }
}

function onSwiperChange(event: { detail: { current: number } }) {
  const tab = tabs[event.detail.current]?.key
  if (!tab || activeTab.value === tab) {
    return
  }
  activeTab.value = tab
  error.value = ''
  const hasData =
    (tab === 'entrance' && entranceGroups.value.length > 0) ||
    (tab === 'leave' && leaveList.value.length > 0) ||
    (tab === 'release' && releaseList.value.length > 0)
  if (!hasData) {
    void loadActiveTab(false)
  }
}

function loadMore() {
  void loadActiveTab(true)
}

function openEntranceDetail(record: AttendanceEntranceRecord) {
  if (!record.recordId) {
    return
  }
  authNavigate({
    url: '/pages/student/attendance/detail',
    query: { id: record.recordId },
    requireAuth: true
  })
}

function openLeaveDetail(item: AttendanceLeaveRecord) {
  authNavigate({
    url: '/pages/student/attendance/leavel-detail',
    query: { id: item.id },
    requireAuth: true
  })
}

function openReleaseDetail(item: AttendanceReleaseRecord) {
  authNavigate({
    url: '/pages/student/attendance/pass-detail',
    query: { id: item.id },
    requireAuth: true
  })
}

function openCancelLeave(item: AttendanceLeaveRecord) {
  authNavigate({
    url: '/pages/student/attendance/cancel-leave',
    query: { id: item.id },
    requireAuth: true
  })
}

function openLeaveApplication() {
  authNavigate({
    url: '/pages/student/attendance/leave',
    requireAuth: true
  })
}

function confirmCancelLeaveBack(item: AttendanceLeaveRecord) {
  if (submitting.value || !item.procId) {
    return
  }

  uni.showModal({
    title: '',
    content: t('attendance.confirmCancelLeave'),
    confirmText: t('attendance.confirm'),
    cancelText: t('attendance.cancel'),
    success: (result) => {
      if (!result.confirm) {
        return
      }
      void submitCancelLeaveBack(item)
    }
  })
}

async function submitCancelLeaveBack(item: AttendanceLeaveRecord) {
  if (!item.procId || submitting.value) {
    return
  }

  submitting.value = true
  try {
    const response = await attendanceApi.cancelLeaveBack.get(String(item.procId), String(item.id))
    if (response.code !== 0) {
      throw new Error(response.message || t('attendance.loadError'))
    }
    uni.showToast({ title: t('attendance.operationSuccess'), icon: 'none' })
    resetTabState('leave')
    await loadActiveTab(false)
  } catch (submitError) {
    uni.showToast({
      title: submitError instanceof Error ? submitError.message : t('attendance.loadError'),
      icon: 'none'
    })
  } finally {
    submitting.value = false
  }
}

onShow(() => {
  applyRestoredTab()
  resetTabState('entrance')
  resetTabState('leave')
  resetTabState('release')
  initialized.value = false
  void loadActiveTab(false)
})

onReachBottom(() => {
  void loadActiveTab(true)
})
</script>

<style scoped lang="scss">
.attendance-page {
  height: 100vh;
  overflow: hidden;
  background: #f8f9fa;

  &__body {
    display: flex;
    flex-direction: column;
    height: calc(100vh - var(--page-nav-bar-height, 88px));
    overflow: hidden;
  }

  &__tabs {
    position: relative;
    display: flex;
    flex-shrink: 0;
    height: 96rpx;
    background: #fff;
    border-bottom: 1rpx solid rgba(195, 198, 205, 0.3);
  }

  &__tab {
    position: relative;
    z-index: 1;
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    height: 100%;
    padding: 0 24rpx;
    text-align: center;
  }

  &__tab-text {
    font-size: 30rpx;

    line-height: 40rpx;
    color: #43474c;
  }

  &__tab--active &__tab-text {
    color: #2a3f54;
    font-weight: 600;
  }

  &__tab-indicator {
    position: absolute;
    bottom: 0;
    left: 0;
    width: calc(100% / 3);
    height: 6rpx;
    background: #2a3f54;
    border-radius: 6rpx 6rpx 0 0;
    will-change: transform;
  }

  &__swiper {
    flex: 1;
    min-height: 0;
  }

  &__swiper-item {
    height: 100%;
  }

  &__scroll {
    height: 100%;
  }

  &__panel {
    min-height: 100%;
    padding-bottom: 180rpx;
  }

  &__list {
    padding: 32rpx;

    &--leave {
      display: flex;
      flex-direction: column;
      gap: 32rpx;
    }

    &--release {
      display: flex;
      flex-direction: column;
      gap: 24rpx;
    }
  }

  &__entrance-group {
    padding: 20rpx 32rpx 0;
  }

  &__entrance-date {
    display: block;
    margin-bottom: 20rpx;
    font-size: 30rpx;
    line-height: 42rpx;
    color: #43474c;
  }

  &__entrance-card {
    margin-bottom: 20rpx;
    padding: 32rpx;
    background: #fff;
    border: 1rpx solid rgba(195, 198, 205, 0.2);
    border-radius: 24rpx;
    box-shadow: 0 2rpx 8rpx rgba(25, 28, 29, 0.04);
  }

  &__entrance-text {
    font-size: 28rpx;
    line-height: 40rpx;
    color: #191c1d;
  }

  &__record-card {
    background: #fff;

    &--leave {
      padding: 40rpx;
      border: 1rpx solid rgba(195, 198, 205, 0.2);
      border-radius: 32rpx;
      box-shadow: 0 2rpx 12rpx rgba(25, 28, 29, 0.04);
    }

    &--release {
      padding: 32rpx;
      border: 1rpx solid #f1f5f9;
      border-radius: 24rpx;
      box-shadow: 0 2rpx 8rpx rgba(25, 28, 29, 0.03);
    }
  }

  &__record-card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 32rpx;

    &--divider {
      padding-bottom: 24rpx;
      margin-bottom: 24rpx;
      border-bottom: 1rpx solid #f8fafc;
    }
  }

  &__record-card-date {
    font-size: 28rpx;
    font-weight: 500;
    line-height: 40rpx;
    color: #43474c;

    &--sm {
      font-size: 24rpx;
      font-weight: 400;
      line-height: 32rpx;
    }
  }

  &__record-card-status {
    font-size: 24rpx;
    font-weight: 500;
    line-height: 32rpx;
  }

  &__status-badge {
    padding: 8rpx 20rpx;
    border-radius: 999rpx;
  }

  &__status-badge-text {
    font-size: 24rpx;
    font-weight: 500;
    line-height: 32rpx;
  }

  &__record-card-body {
    display: flex;
    flex-direction: column;
    gap: 24rpx;

    &--release {
      gap: 32rpx;
    }
  }

  &__record-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  &__record-label {
    font-size: 28rpx;
    line-height: 40rpx;
    color: #43474c;
  }

  &__record-value {
    font-size: 28rpx;
    font-weight: 500;
    line-height: 40rpx;
    color: #191c1d;
    text-align: right;
  }

  &__action-btn {
    margin-top: 32rpx;
    height: 88rpx;
    font-size: 32rpx;
    line-height: 88rpx;
    text-align: center;
    border-radius: 44rpx;

    &--primary {
      color: #2a3f54;
      border: 1rpx solid #2a3f54;
    }

    &--warning {
      color: #f0853e;
      border: 1rpx solid #f0853e;
    }
  }

  &__fab {
    position: fixed;
    right: 4%;
    bottom: 10%;
    z-index: 10;
    width: 158rpx;
    height: 158rpx;
    border-radius: 50%;
  }
}
</style>
