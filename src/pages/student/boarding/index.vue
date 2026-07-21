<template>
  <view class="boarding-page">
    <view class="boarding-page__header">
      <page-nav-bar title-key="nav.boardingTitle" />
      <view class="boarding-page__tabs">
        <view
          class="boarding-page__tab"
          :class="{ 'boarding-page__tab--active': activeTab === 0 }"
          @tap="activeTab = 0">
          {{ t('boarding.todayOverview') }}
        </view>
        <view
          class="boarding-page__tab"
          :class="{ 'boarding-page__tab--active': activeTab === 1 }"
          @tap="activeTab = 1">
          {{ t('boarding.checkinRecords') }}
        </view>
      </view>
      <view
        class="boarding-page__tab-line"
        :style="{ transform: activeTab === 0 ? 'translateX(0)' : 'translateX(100%)' }" />
    </view>

    <view class="boarding-page__body">
      <auth-gate>
        <page-skeleton v-if="loading && activeTab === 0 && dayGroups.length === 0" />

        <error-state
          v-else-if="error"
          :title="t('boarding.loadError')"
          :description="error"
          @retry="refreshPage" />

        <empty-state v-else-if="missingStudent" :title="t('boarding.noStudent')" />

        <scroll-view
          v-else
          class="boarding-page__scroll"
          scroll-y
          :show-scrollbar="false"
          @scrolltolower="loadMoreMoments">
          <view v-if="activeTab === 0" class="boarding-page__panel">
            <view v-if="roomInfo" class="boarding-page__student-card">
              <text class="boarding-page__student-name">{{ studentName }}</text>
              <text class="boarding-page__student-room">{{ roomText }}</text>
            </view>

            <view class="boarding-page__timeline-card">
              <view v-if="dayGroups.length > 0">
                <view v-for="group in dayGroups" :key="group.dayStr" class="boarding-page__group">
                  <text class="boarding-page__group-date">{{ group.day }} {{ group.week }}</text>
                  <school-timeline-item
                    v-for="item in group.content"
                    :key="String(item.id ?? item.createdAt)"
                    :item="item" />
                </view>
              </view>
              <empty-state v-else :title="t('boarding.noAccommodation')" />
            </view>
          </view>

          <view v-else class="boarding-page__panel">
            <scroll-view scroll-x class="boarding-page__filters" :show-scrollbar="false">
              <view
                v-for="item in filterOptions"
                :key="item.value"
                class="boarding-page__filter-chip"
                :class="{ 'boarding-page__filter-chip--active': recordFilter === item.value }"
                @tap="recordFilter = item.value">
                {{ item.label }}
              </view>
            </scroll-view>

            <view v-if="filteredRecords.length > 0">
              <view
                v-for="record in filteredRecords"
                :key="String(record.id)"
                class="boarding-page__record-card motion-pressable"
                @tap="openRecordDetail(record)">
                <view class="boarding-page__record-head">
                  <text>{{ formatRecordTime(record) }}</text>
                  <text :class="['boarding-page__record-status', statusClass(record.status)]">
                    {{ statusLabel(record.status) }}
                  </text>
                </view>
                <view class="boarding-page__record-row">
                  <text>{{ t('boarding.student') }}</text>
                  <text>{{ record.studentName || '-' }}</text>
                </view>
                <view class="boarding-page__record-row">
                  <text>{{ t('boarding.arrivalStation') }}</text>
                  <text>{{ locationLabel(record) || '-' }}</text>
                </view>
                <view class="boarding-page__record-row">
                  <text>{{ t('boarding.flightTrain') }}</text>
                  <text>{{ record.traffic_no || '-' }}</text>
                </view>
                <view
                  v-if="canCancelRecord(record.status)"
                  class="boarding-page__cancel-btn"
                  @tap.stop="cancelRecord(record)">
                  {{ t('boarding.cancelPickup') }}
                </view>
                <text v-if="record.process_remark" class="boarding-page__record-tip">
                  {{ record.process_remark }}
                </text>
              </view>
            </view>
            <empty-state v-else :title="t('boarding.noData')" />
          </view>

          <view class="boarding-page__spacer" />
        </scroll-view>

        <view
          v-if="activeTab === 0 && !missingStudent"
          class="boarding-page__fab motion-pressable"
          @tap="goApply">
          <image class="boarding-page__fab-img" :src="fabApplyUrl" mode="widthFix" />
        </view>
      </auth-gate>
    </view>
  </view>
</template>

<script setup lang="ts">
import { boardingApi } from '@/api'
import { contentApi } from '@/api'
import { studentApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import SchoolTimelineItem from '@/pages/school/components/school-timeline-item.vue'
import { useStudentContext } from '@/composables/use-student-context'
import type { BoardingPickupRecord, BoardingRoomInfo } from '@/types/modules/boarding'
import type { CateringDayGroup } from '@/types/modules/catering'
import type { SchoolMomentItem } from '@/types/modules/school'
import type { StudentItem } from '@/types/modules/user'
import { authNavigate, authNavigateBack } from '@/utils/auth-router'
import { onReachBottom, onShow } from '@dcloudio/uni-app'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

const MOMENT_TYPE_BOARDING = 2
const PAGE_SIZE = 10
const BLOCKED_SCHOOLS = new Set(['CL1-ISG', 'CL2-1312'])
const WEEK_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const
const FAB_APPLY_URL = 'https://media2.isagzth.com/u_1782288321.974515.png'
const STATUS_KEY_MAP: Record<number, string> = {
  1: 'boarding.statusPending',
  2: 'boarding.statusWaitingPickup',
  3: 'boarding.statusFinished',
  4: 'boarding.statusNotPickedUp',
  5: 'boarding.statusPickupCancelled',
  6: 'boarding.statusPickupRejected'
}

const { t, locale, tm } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const locationMap = computed(() => {
  const map = tm('boarding.locationMap') as unknown
  return map && typeof map === 'object' && !Array.isArray(map)
    ? (map as Record<string, string>)
    : {}
})

const loading = ref(false)
const error = ref('')
const activeTab = ref(0)
const recordFilter = ref('all')
const dayGroups = ref<CateringDayGroup[]>([])
const recordList = ref<BoardingPickupRecord[]>([])
const roomInfo = ref<BoardingRoomInfo | null>(null)
const currentPage = ref(1)
const finished = ref(false)
const pageReady = ref(false)

const fabApplyUrl = FAB_APPLY_URL

const filterOptions = computed(() => [
  { value: 'all', label: t('boarding.filterAll') },
  { value: 'pending', label: t('boarding.filterPending') },
  { value: 'completed', label: t('boarding.filterCompleted') },
  { value: 'cancelled', label: t('boarding.filterCancelled') }
])

const filteredRecords = computed(() => {
  if (recordFilter.value === 'all') {
    return recordList.value
  }
  const statusMap: Record<string, number[]> = {
    pending: [1, 2],
    completed: [3],
    cancelled: [5, 6]
  }
  const codes = statusMap[recordFilter.value]
  return codes ? recordList.value.filter((item) => codes.includes(item.status)) : recordList.value
})

const studentName = computed(() => {
  const student = currentStudent.value
  if (!student) {
    return ''
  }
  if (locale.value === 'zh-CN') {
    return student.cn_name || student.ch_name || student.en_name || student.name || ''
  }
  return student.en_name || student.cn_name || student.ch_name || student.name || ''
})

const roomText = computed(() => {
  if (!roomInfo.value) {
    return ''
  }
  const room = roomInfo.value
  const roomNo = `${room.floor}${room.room}${t('boarding.roomSuffix')}`
  return `${room.building} · ${roomNo}`
})

function resolveStudent(student: StudentItem | null) {
  if (!student) {
    return null
  }
  const admissionNo = student.admission_no || student.admissonNo || ''
  const externId = student.school?.extern_id || student.school?.externId || ''
  if (!admissionNo || !externId) {
    return null
  }
  return { admissionNo, externId }
}

const missingStudent = computed(() => !resolveStudent(currentStudent.value))

function formatDayLabel(createdAt: string): { dayStr: string; day: string; week: string } | null {
  const normalized = String(createdAt || '').replace('T', ' ')
  const dayStr = normalized.length >= 10 ? normalized.slice(0, 10) : ''
  if (!dayStr || dayStr.length < 10) {
    return null
  }
  const [year, month, day] = dayStr.split('-')
  const date = new Date(dayStr)
  if (Number.isNaN(date.getTime())) {
    return null
  }
  const week = t(`boarding.weeks.${WEEK_KEYS[date.getDay()]}`)
  return {
    dayStr,
    day: `${year}${t('boarding.dyear')}${month}${t('boarding.dmonth')}${day}${t('boarding.dday')}`,
    week
  }
}

function mergeMoments(list: CateringDayGroup[], items: SchoolMomentItem[]) {
  for (const item of items) {
    const labels = formatDayLabel(item.createdAt)
    if (!labels) {
      continue
    }
    const { dayStr, day, week } = labels
    const existing = list.find((group) => group.dayStr === dayStr)
    if (!existing) {
      list.push({ dayStr, day, week, content: [item] })
      continue
    }
    existing.content.push(item)
  }
}

function formatRecordTime(record: BoardingPickupRecord): string {
  const date = record.arrive_date || ''
  let time = record.arrive_time || ''
  if (time.length > 5) {
    time = time.slice(0, 5)
  }
  if (date && time) {
    return `${date} ${time}`
  }
  return date || time || '-'
}

function statusClass(status: number): string {
  if (status === 1) return 'boarding-page__record-status--pending'
  if (status === 2) return 'boarding-page__record-status--received'
  if (status === 3) return 'boarding-page__record-status--completed'
  return 'boarding-page__record-status--cancelled'
}

function statusLabel(status: number): string {
  const key = STATUS_KEY_MAP[Number(status)]
  return key ? t(key) : ''
}

function locationLabel(record: BoardingPickupRecord): string {
  const rawLocation = String(record.pickup_location || '').trim()
  if (!rawLocation) {
    return ''
  }
  const mapped = locationMap.value[rawLocation]
  return mapped || rawLocation
}

function canCancelRecord(status: number): boolean {
  return status === 1 || status === 2
}

async function loadMoments(reset = false) {
  const query = resolveStudent(currentStudent.value)
  if (!query) {
    dayGroups.value = []
    return
  }

  if (reset) {
    currentPage.value = 1
    finished.value = false
    dayGroups.value = []
  }

  if (finished.value) {
    return
  }

  loading.value = true
  error.value = ''
  try {
    const response = await contentApi.momentList.get({
      type: MOMENT_TYPE_BOARDING,
      admissionNo: query.admissionNo,
      externId: query.externId,
      current: currentPage.value,
      size: PAGE_SIZE
    })
    if (response.code !== 0) {
      throw new Error(response.message || t('boarding.loadError'))
    }

    const items = response.data || []
    if (items.length < PAGE_SIZE) {
      finished.value = true
    } else {
      currentPage.value += 1
    }

    const nextGroups = reset ? [] : [...dayGroups.value]
    mergeMoments(nextGroups, items)
    dayGroups.value = nextGroups
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('boarding.loadError')
  } finally {
    loading.value = false
  }
}

async function loadPickupRecords() {
  const query = resolveStudent(currentStudent.value)
  if (!query) {
    recordList.value = []
    return
  }

  const response = await boardingApi.list.get(query.admissionNo)
  if (response.code !== 0) {
    throw new Error(response.message || t('boarding.loadError'))
  }
  recordList.value = response.data
}

async function loadRoomInfo() {
  const query = resolveStudent(currentStudent.value)
  if (!query) {
    roomInfo.value = null
    return
  }

  const response = await studentApi.findRoom.get(query.admissionNo)
  if (response.code === 0) {
    roomInfo.value = response.data
  }
}

function showBlockedCampusAlert() {
  uni.showModal({
    title: '',
    content: t('boarding.campusNoBoarding'),
    showCancel: false,
    confirmText: t('boarding.confirm'),
    success: () => {
      authNavigateBack()
    }
  })
}

async function refreshPage() {
  await loadMoments(true)
  try {
    await loadPickupRecords()
  } catch (recordError) {
    if (!error.value) {
      error.value = recordError instanceof Error ? recordError.message : t('boarding.loadError')
    }
  }
}

function loadMoreMoments() {
  if (activeTab.value === 0) {
    void loadMoments(false)
  }
}

function goApply() {
  authNavigate({
    url: '/pages/student/boarding/apply',
    requireAuth: true
  })
}

function openRecordDetail(record: BoardingPickupRecord) {
  authNavigate({
    url: '/pages/student/boarding/detail',
    query: {
      id: String(record.id),
      status: String(record.status)
    },
    requireAuth: true
  })
}

function cancelRecord(record: BoardingPickupRecord) {
  const query = resolveStudent(currentStudent.value)
  if (!query) {
    return
  }

  uni.showModal({
    title: '',
    content: `${t('boarding.cancelPickup')}?`,
    success: async (result) => {
      if (!result.confirm) {
        return
      }
      const response = await boardingApi.cancel.post(record.id, query.admissionNo)
      if (response.code === 0 && response.data) {
        uni.showToast({ title: t('boarding.cancelSuccess'), icon: 'none' })
        await loadPickupRecords()
        return
      }
      uni.showToast({ title: response.message || t('boarding.loadError'), icon: 'none' })
    }
  })
}

onShow(async () => {
  uni.setNavigationBarTitle({ title: t('nav.boardingTitle') })
  if (!pageReady.value) {
    let student = currentStudent.value
    if (!student) {
      await fetchStudents().catch(() => undefined)
      student = currentStudent.value
    }

    const externId = student?.school?.extern_id || student?.school?.externId || ''
    if (BLOCKED_SCHOOLS.has(externId)) {
      showBlockedCampusAlert()
      return
    }

    pageReady.value = true
  }

  if (!pageReady.value) {
    return
  }

  try {
    loading.value = true
    error.value = ''
    if (!resolveStudent(currentStudent.value)) {
      return
    }
    await refreshPage()
    await loadRoomInfo()
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('boarding.loadError')
  } finally {
    loading.value = false
  }
})

onReachBottom(() => {
  if (activeTab.value === 0) {
    void loadMoments(false)
  }
})

watch(activeTab, (tab) => {
  if (tab === 1 && recordList.value.length === 0 && !missingStudent.value) {
    void loadPickupRecords().catch(() => undefined)
  }
})
</script>

<style scoped lang="scss">
.boarding-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #f6f7fb;

  &__header {
    flex-shrink: 0;
    background: #fff;
  }

  &__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }

  &__tabs {
    display: flex;
    padding-top: 20rpx;
  }

  &__tab {
    flex: 1;
    padding-bottom: 16rpx;
    font-size: 32rpx;
    color: #666;
    text-align: center;

    &--active {
      font-weight: 500;
      color: #2a3f54;
    }
  }

  &__tab-line {
    width: 50%;
    height: 2rpx;
    background: #2a3f54;
    transition: transform 0.2s;
  }

  &__scroll {
    flex: 1;
    height: calc(100vh - 280rpx - env(safe-area-inset-top));
    min-height: 0;
  }

  &__panel {
    padding: 20rpx;
    box-sizing: border-box;
  }

  &__student-card {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 88rpx;
    padding: 0 20rpx;
    margin-bottom: 20rpx;
    background: #fff8f1;
    border: 1rpx solid #d4ab84;
    border-radius: 20rpx;
    box-sizing: border-box;
  }

  &__student-name {
    font-size: 32rpx;
    color: #000;
  }

  &__student-room {
    font-size: 24rpx;
    color: #666;
  }

  &__timeline-card {
    min-height: 400rpx;
    padding: 30rpx 20rpx;
    background: #fff;
    border-radius: 20rpx;
  }

  &__group {
    margin-bottom: 30rpx;
  }

  &__group-date {
    display: block;
    margin-bottom: 20rpx;
    font-size: 28rpx;
    color: #666;
  }

  &__filters {
    margin-bottom: 20rpx;
    white-space: nowrap;
  }

  &__filter-chip {
    display: inline-block;
    padding: 10rpx 24rpx;
    margin-right: 16rpx;
    font-size: 28rpx;
    color: #999;
    border-radius: 32rpx;

    &--active {
      color: #fff;
      background: #2a3f54;
    }
  }

  &__record-card {
    padding: 24rpx 20rpx;
    margin-bottom: 20rpx;
    background: #fff;
    border-radius: 20rpx;
  }

  &__record-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 24rpx;
    font-size: 28rpx;
    color: #000;
  }

  &__record-status {
    &--pending {
      color: #ed954a;
    }

    &--received {
      color: #7bafd3;
    }

    &--completed {
      color: #73c37a;
    }

    &--cancelled {
      color: #999;
    }
  }

  &__record-row {
    display: flex;
    justify-content: space-between;
    margin-bottom: 16rpx;
    font-size: 28rpx;
    line-height: 1.6;

    text:first-child {
      color: #666;
    }

    text:last-child {
      max-width: 420rpx;
      color: #000;
      text-align: right;
    }
  }

  &__cancel-btn {
    height: 88rpx;
    margin-top: 16rpx;
    font-size: 32rpx;
    line-height: 88rpx;
    color: #1f3d56;
    text-align: center;
    border: 1rpx solid #1f3d56;
    border-radius: 44rpx;
  }

  &__record-tip {
    display: block;
    margin-top: 16rpx;
    padding: 16rpx;
    font-size: 28rpx;
    line-height: 1.5;
    color: #666;
    background: #f6f7fb;
    border-radius: 20rpx;
  }

  &__fab {
    position: fixed;
    right: 4%;
    bottom: 10%;
  }

  &__fab-img {
    width: 150rpx;
    filter: drop-shadow(0 2rpx 20rpx rgba(236, 246, 255, 0.8));
  }

  &__spacer {
    height: 120rpx;
  }
}
</style>
