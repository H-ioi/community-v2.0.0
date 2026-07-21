<template>
  <view class="school-bus-page">
    <page-nav-bar title-key="nav.schoolBusTitle" variant="dark" />

    <auth-gate>
      <page-skeleton v-if="loading && lines.length === 0" />

      <error-state
        v-else-if="error"
        :title="t('schoolBus.loadError')"
        :description="error"
        @retry="loadSection(true)" />

      <empty-state v-else-if="missingStudent" :title="t('schoolBus.noStudent')" />

      <view v-else class="school-bus-page__body">
        <view v-if="lines.length === 0" class="school-bus-page__empty-wrap">
          <empty-state :title="t('schoolBus.noLines')" />
        </view>

        <template v-else>
          <view class="school-bus-page__main">
            <view class="school-bus-page__lines">
              <view
                v-for="(item, index) in lines"
                :key="String(item.id ?? index)"
                class="school-bus-page__line-item">
                <view
                  class="school-bus-page__line-chip motion-pressable"
                  :class="{ 'school-bus-page__line-chip--active': currentLine?.id === item.id }"
                  @tap="selectLine(item)">
                  <image
                    v-if="item.hasPay"
                    class="school-bus-page__paid-icon"
                    :src="paidIconUrl"
                    mode="widthFix" />
                  <text class="school-bus-page__line-name">{{ item.showName }}</text>
                </view>
              </view>
            </view>

            <view
              v-if="currentLine"
              class="school-bus-page__photo-wrap motion-pressable"
              @tap="goBusDetail">
              <image
                class="school-bus-page__photo"
                :src="currentLine.carImageUrl"
                mode="aspectFill" />
              <text v-if="schoolId !== 'CL1-ISG'" class="school-bus-page__plate">
                {{ t('schoolBus.plate') }}：{{ currentLine.carNumber }}
              </text>
            </view>

            <view
              v-if="currentLine && currentLine.weekDays.length > 0"
              class="school-bus-page__info">
              <view class="school-bus-page__weeks">
                <view
                  v-for="(item, index) in currentLine.weekDays"
                  :key="`${item.weekDays}-${index}`"
                  class="school-bus-page__week-item"
                  :class="{ 'school-bus-page__week-item--active': activeWeek === item.weekDays }"
                  @tap.stop="selectWeek(item, index)">
                  <view v-if="activeWeek === item.weekDays" class="school-bus-page__week-dot" />
                  {{ formatRidingWeekDayDisplay(item.weekDays, t, String(locale)) }}
                </view>
              </view>

              <view class="school-bus-page__type-wrap">
                <view class="school-bus-page__type-tabs">
                  <view
                    class="school-bus-page__type-tab"
                    :class="{ 'school-bus-page__type-tab--active': lineType === 'goStations' }"
                    @tap="switchLineType('goStations')">
                    {{ t('schoolBus.goSchool') }}
                  </view>
                  <view
                    class="school-bus-page__type-tab"
                    :class="{ 'school-bus-page__type-tab--active': lineType === 'backStations' }"
                    @tap="switchLineType('backStations')">
                    {{ t('schoolBus.afterSchool') }}
                  </view>
                </view>
              </view>

              <view class="school-bus-page__station-list">
                <view class="school-bus-page__station-head">
                  <text>{{ t('schoolBus.stationName') }}</text>
                  <text>{{ t('schoolBus.departureTime') }}</text>
                </view>
                <view v-if="currentStations.length > 0" class="school-bus-page__stations">
                  <view
                    v-for="(station, index) in currentStations"
                    :key="`${lineType}-${station.stationName}-${station.time}-${index}`"
                    class="school-bus-page__station-row">
                    <view
                      v-if="index + 1 !== currentStations.length"
                      class="school-bus-page__station-line" />
                    <view class="school-bus-page__station-main">
                      <text
                        v-if="index === station.lastStationIndex"
                        class="iconfont icon-dingwei2 school-bus-page__station-icon" />
                      <view v-else class="school-bus-page__station-point" />
                      <text>{{ station.stationName }}</text>
                      <text>{{ station.time }}</text>
                    </view>
                    <text
                      v-if="station.status && index === station.lastStationIndex"
                      class="school-bus-page__station-remark">
                      {{ arrivalLabel(station.status) }}：{{ station.remark }}
                    </text>
                  </view>
                </view>
              </view>
            </view>
          </view>

          <view v-if="section" class="school-bus-page__footer">
            <view class="school-bus-page__apply-btn motion-pressable" @tap="goApply">
              {{ t('schoolBus.application') }}
            </view>
          </view>
        </template>
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { schoolBusApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useStudentContext } from '@/composables/use-student-context'
import type {
  SchoolBusLineDisplay,
  SchoolBusLineRaw,
  SchoolBusSection,
  SchoolBusStationDisplay,
  SchoolBusWeekDayDisplay
} from '@/types/modules/school-bus'
import type { StudentItem } from '@/types/modules/user'
import { authNavigate } from '@/utils/auth-router'
import { getMediaUrl } from '@/utils/modules/media'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatRidingWeekDayDisplay } from './format-riding-week-day'

type LineDirection = 'goStations' | 'backStations'

const MOMENT_ARRIVAL_KEYS: Record<string, string> = {
  '0': 'schoolBus.arrivalEarly',
  '1': 'schoolBus.arrivalOnTime',
  '2': 'schoolBus.arrivalLate',
  '3': 'schoolBus.arrivalArrived'
}

const { t, locale } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const loading = ref(false)
const error = ref('')
const missingStudent = ref(false)
const section = ref<SchoolBusSection | null>(null)
const schoolId = ref('')
const lines = ref<SchoolBusLineDisplay[]>([])
const currentLine = ref<SchoolBusLineDisplay | null>(null)
const currentStation = ref<SchoolBusWeekDayDisplay | null>(null)
const activeWeek = ref('')
const activeWeekIndex = ref<number | null>(null)
const lineType = ref<LineDirection>('goStations')

const paidIconUrl = getMediaUrl('icon_hasright.png')

const currentStations = computed(() => {
  if (!currentStation.value) {
    return [] as SchoolBusStationDisplay[]
  }
  return currentStation.value[lineType.value] || []
})

function pickName(en?: string, cn?: string): string {
  if (locale.value === 'zh-CN') {
    return cn || en || ''
  }
  return en || cn || ''
}

function timeToSeconds(time: string): number {
  const [hour, minute] = time.split(':').map((value) => Number(value))
  return (hour || 0) * 3600 + (minute || 0) * 60
}

function buildStations(
  stationPrices: NonNullable<SchoolBusLineRaw['weekDays']>[number]['stationPrices'],
  timeField: 'goTime' | 'backTime'
): SchoolBusStationDisplay[] {
  const filtered = (stationPrices || []).filter((item) => {
    const time = timeField === 'goTime' ? item.goTime : item.backTime
    return Boolean(time)
  })

  const sorted = filtered
    .map((item) => {
      const timeValue = timeField === 'goTime' ? item.goTime || '' : item.backTime || ''
      return {
        time: timeValue.slice(0, 5),
        stationName: pickName(item.busStationDTO?.enName, item.busStationDTO?.cnName),
        busStationDTO: item.busStationDTO,
        status: null as string | null,
        remark: null as string | null,
        lastStationIndex: 0
      }
    })
    .sort((left, right) => timeToSeconds(left.time) - timeToSeconds(right.time))

  let lastStationIndex = 0
  const withStatus = sorted.map((item, index) => {
    let status: string | null = null
    let remark: string | null = null
    const operations = item.busStationDTO?.operationDetailDTO || []
    const schoolTimeType = timeField === 'goTime' ? 1 : 2
    for (const operation of operations) {
      if (operation.schoolTimeType === schoolTimeType) {
        lastStationIndex = index
        status = operation.status != null ? String(operation.status) : null
        remark = operation.remark || null
      }
    }
    return {
      time: item.time,
      stationName: item.stationName,
      status,
      remark,
      lastStationIndex
    }
  })

  return withStatus.map((item) => ({
    ...item,
    lastStationIndex
  }))
}

function formatLine(item: SchoolBusLineRaw): SchoolBusLineDisplay {
  const weekDays = (item.weekDays || []).map((week) => ({
    weekDays: week.weekDays,
    goStations: buildStations(week.stationPrices, 'goTime'),
    backStations: buildStations(week.stationPrices, 'backTime')
  }))
  const carList = item.carList || []
  const carNumbers = carList.map((car) => car.carNumber).filter(Boolean)
  return {
    id: item.id,
    showName: pickName(item.enName, item.cnName),
    weekDays,
    carList,
    carImageUrl: carList[0]?.carImageUrl || '',
    carNumber: carNumbers.join(',')
  }
}

function selectLine(line: SchoolBusLineDisplay) {
  activeWeek.value = ''
  currentStation.value = null
  currentLine.value = line
  if (line.weekDays.length > 0) {
    activeWeekIndex.value = 0
    activeWeek.value = line.weekDays[0].weekDays
    currentStation.value = line.weekDays[0]
  }
}

async function selectWeek(item: SchoolBusWeekDayDisplay, index: number) {
  // 对齐 old：切周次时重新拉取学期线路/到站态
  await loadSection(false)
  activeWeek.value = item.weekDays
  activeWeekIndex.value = index
  if (currentLine.value?.weekDays[index]) {
    currentStation.value = currentLine.value.weekDays[index]
  } else {
    currentStation.value = item
  }
}

async function switchLineType(type: LineDirection) {
  // 对齐 old：切上学/放学时刷新线路数据再切换
  await loadSection(false)
  lineType.value = type
  if (
    currentLine.value &&
    activeWeekIndex.value != null &&
    currentLine.value.weekDays[activeWeekIndex.value]
  ) {
    currentStation.value = currentLine.value.weekDays[activeWeekIndex.value]
  }
}

function arrivalLabel(status: string): string {
  const key = MOMENT_ARRIVAL_KEYS[status]
  return key ? t(key) : ''
}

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

let applyNavigating = false

function goApply() {
  if (applyNavigating) {
    return
  }
  applyNavigating = true
  authNavigate({
    url: '/pages/student/schoolBus/apply',
    requireAuth: true,
    query:
      section.value?.id != null
        ? { sectionId: section.value.id, schoolId: schoolId.value }
        : schoolId.value
          ? { schoolId: schoolId.value }
          : undefined
  })
  setTimeout(() => {
    applyNavigating = false
  }, 800)
}

function goBusDetail() {
  if (!currentLine.value || !section.value) {
    return
  }
  authNavigate({
    url: '/pages/student/schoolBus/bus',
    requireAuth: true,
    query: {
      id: currentLine.value.id,
      sectionId: section.value.id,
      externId: schoolId.value
    }
  })
}

async function loadSection(selectFirst = false) {
  let student = currentStudent.value
  if (!student) {
    await fetchStudents().catch(() => undefined)
    student = currentStudent.value
  }

  const query = resolveStudent(student)
  if (!query) {
    lines.value = []
    error.value = ''
    missingStudent.value = true
    loading.value = false
    uni.stopPullDownRefresh()
    return
  }

  loading.value = true
  error.value = ''
  missingStudent.value = false
  schoolId.value = query.externId

  try {
    const sectionResponse = await schoolBusApi.latestSection.get({ externId: query.externId })
    if (sectionResponse.code !== 0) {
      throw new Error(sectionResponse.message || t('schoolBus.loadError'))
    }

    section.value = sectionResponse.data
    if (!section.value) {
      lines.value = []
      currentLine.value = null
      return
    }

    const lineResponse = await schoolBusApi.latestLineList.get({
      externId: query.externId,
      sectionId: section.value.id,
      admissonNo: query.admissionNo
    })
    if (lineResponse.code !== 0) {
      throw new Error(lineResponse.message || t('schoolBus.loadError'))
    }

    let nextLines = lineResponse.data.filter((item) => item.visible).map((item) => formatLine(item))

    const paidResponse = await schoolBusApi.studentOrderLineList.get({
      admissionNo: query.admissionNo
    })
    if (paidResponse.code === 0 && paidResponse.data.length > 0) {
      const paidIds = new Set(paidResponse.data.map((item) => item.id))
      // 对齐 old：已购置顶；比较器与 old 同写法（仅按 a.hasPay）
      nextLines = nextLines
        .map((item) => ({
          ...item,
          hasPay: paidIds.has(item.id)
        }))
        .sort((left, _right) => (left.hasPay ? -1 : 1))
    }

    lines.value = nextLines

    if (selectFirst && nextLines.length > 0) {
      selectLine(nextLines[0])
    } else if (!currentLine.value && nextLines.length > 0) {
      selectLine(nextLines[0])
    } else if (currentLine.value) {
      const matched = nextLines.find((item) => item.id === currentLine.value?.id)
      if (matched) {
        const weekIndex = activeWeekIndex.value
        currentLine.value = matched
        if (weekIndex != null && matched.weekDays[weekIndex]) {
          currentStation.value = matched.weekDays[weekIndex]
          activeWeek.value = matched.weekDays[weekIndex].weekDays
        }
      }
    }
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('schoolBus.loadError')
  } finally {
    loading.value = false
    uni.stopPullDownRefresh()
  }
}

onShow(() => {
  // 对齐 old：首次无选中才默认第一条；返回本页刷新但保留当前线路（old 无 onShow，onMounted 仅进页一次）
  void loadSection(false)
})

onPullDownRefresh(() => {
  void loadSection(false)
})
</script>

<style scoped lang="scss">
.school-bus-page {
  min-height: 100vh;
  background: #f6f7fb;

  &__body {
    padding: 20rpx;
    padding-bottom: calc(160rpx + constant(safe-area-inset-bottom));
    padding-bottom: calc(160rpx + env(safe-area-inset-bottom));
  }

  &__empty-wrap {
    padding-top: 80rpx;
  }

  &__main {
    padding: 20rpx;
    background: #fff;
    border-radius: 16rpx;
  }

  &__lines {
    display: flex;
    flex-wrap: wrap;
  }

  &__line-item {
    width: 20%;
    padding-right: 20rpx;
    margin-bottom: 20rpx;
    box-sizing: border-box;

    &:nth-child(5n) {
      padding-right: 0;
    }
  }

  &__line-chip {
    position: relative;
    padding: 6rpx;
    background: #f8f9fa;
    border: 2rpx solid #f8f9fa;
    border-radius: 8rpx;

    &--active {
      background: rgba(212, 171, 133, 0.06);
      border-color: #d4ab85;
    }
  }

  &__line-name {
    display: block;
    overflow: hidden;
    font-size: 26rpx;
    color: #333;
    text-align: center;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__line-chip--active &__line-name {
    color: #d4ab85;
  }

  &__paid-icon {
    position: absolute;
    top: 0;
    right: 0;
    width: 24rpx;
    transform: translate(30%, -30%);
  }

  &__photo-wrap {
    position: relative;
    margin-bottom: 20rpx;
    overflow: hidden;
    border-radius: 8rpx;
  }

  &__photo {
    display: block;
    width: 100%;
    height: 324rpx;
    border-radius: 10rpx;
  }

  &__plate {
    position: absolute;
    bottom: 0;
    left: 0;
    padding: 6rpx 40rpx 6rpx 20rpx;
    font-size: 30rpx;
    line-height: 30rpx;
    color: #fff;
    background: #36485b;
    border-radius: 0 80rpx 0 8rpx;
  }

  &__info {
    overflow: hidden;
    background: linear-gradient(to bottom, #f8f1eb, #fff);
    border-radius: 8rpx;
  }

  &__weeks {
    display: flex;
    background: linear-gradient(to bottom, #f3e6dc 0%, #f3e6dc 50%, #f8f1eb 50%, #f8f1eb 100%);
    border-radius: 8rpx;
  }

  &__week-item {
    position: relative;
    flex: 1;
    padding: 10rpx 8rpx;
    font-size: 30rpx;
    color: #666;
    text-align: center;
    background: #f3e6dc;

    &--active {
      font-weight: 500;
      color: #000;
      background: #f8f1eb;
      border-radius: 8rpx 32rpx 0 0;
    }
  }

  &__week-dot {
    position: absolute;
    bottom: 2rpx;
    left: 50%;
    width: 20rpx;
    height: 20rpx;
    border: 4rpx solid transparent;
    border-bottom-color: #d4ab85;
    border-radius: 50%;
    transform: translateX(-50%);
  }

  &__type-wrap {
    display: flex;
    justify-content: center;
    margin-top: 20rpx;
  }

  &__type-tabs {
    display: flex;
    width: 80%;
    overflow: hidden;
    border: 2rpx solid #d4ab85;
    border-radius: 6rpx;
  }

  &__type-tab {
    flex: 1;
    padding: 8rpx 20rpx;
    font-size: 28rpx;
    text-align: center;
    background: #f9f4ef;

    &--active {
      color: #fff;
      background: #d4ab85;
    }
  }

  &__station-list {
    padding: 20rpx;
  }

  &__station-head {
    display: flex;
    justify-content: space-between;
    font-size: 26rpx;
    color: #666;
  }

  &__stations {
    position: relative;
    padding-top: 20rpx;
    padding-left: 40rpx;
  }

  &__station-row {
    position: relative;
    padding-bottom: 40rpx;
    font-size: 30rpx;
    color: #000;

    &:last-child {
      padding-bottom: 0;
    }
  }

  &__station-line {
    position: absolute;
    top: 14rpx;
    bottom: -10rpx;
    left: -20rpx;
    border-right: 2rpx dashed #d8d8d8;
  }

  &__station-main {
    display: flex;
    align-items: center;
    justify-content: space-between;
    position: relative;
  }

  &__station-point {
    position: absolute;
    top: 50%;
    left: 0;
    width: 16rpx;
    height: 16rpx;
    background: #f8f1eb;
    border: 2rpx solid #d9b493;
    border-radius: 50%;
    transform: translate(-29.5rpx, -50%);
  }

  &__station-icon {
    position: absolute;
    top: 50%;
    left: 0;
    font-size: 28rpx;
    line-height: 1;
    color: #d4ab85;
    transform: translate(-34rpx, -50%);
  }

  &__station-remark {
    display: block;
    margin-top: 10rpx;
    font-size: 28rpx;
    line-height: 32rpx;
    color: #999;
    overflow-wrap: break-word;
  }

  &__footer {
    position: fixed;
    right: 40rpx;
    bottom: calc(20rpx + constant(safe-area-inset-bottom));
    bottom: calc(20rpx + env(safe-area-inset-bottom));
    left: 40rpx;
  }

  &__apply-btn {
    height: 88rpx;
    font-size: 32rpx;
    line-height: 88rpx;
    color: #fff;
    text-align: center;
    background: #2a3f54;
    border-radius: 10rpx;
  }
}
</style>
