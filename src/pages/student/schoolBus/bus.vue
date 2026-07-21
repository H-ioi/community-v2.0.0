<template>
  <view class="school-bus-bus-page">
    <page-nav-bar :title="lineTitle || t('nav.schoolBusBusTitle')" variant="dark" />

    <auth-gate>
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('schoolBus.loadError')"
        :description="error"
        @retry="loadLine" />

      <empty-state v-else-if="missingStudent" :title="t('schoolBus.noStudent')" />

      <scroll-view
        v-else-if="line"
        class="school-bus-bus-page__scroll"
        scroll-y
        :show-scrollbar="false">
        <view class="school-bus-bus-page__photo-wrap">
          <image class="school-bus-bus-page__photo" :src="carImageUrl" mode="aspectFill" />
          <text v-if="showPlate" class="school-bus-bus-page__plate">
            {{ t('schoolBus.plate') }}：{{ carNumber }}
          </text>
        </view>

        <view class="school-bus-bus-page__timetable">
          <text class="school-bus-bus-page__timetable-title">{{ t('schoolBus.timetable') }}</text>

          <view class="school-bus-bus-page__timetable-head">
            <text class="school-bus-bus-page__col-go">{{ t('schoolBus.goRoute') }}</text>
            <text class="school-bus-bus-page__col-time">{{ t('schoolBus.startTime') }}</text>
            <text class="school-bus-bus-page__col-back">{{ t('schoolBus.backRoute') }}</text>
            <text class="school-bus-bus-page__col-time">{{ t('schoolBus.finishTime') }}</text>
          </view>

          <view v-if="timetableRows.length > 0" class="school-bus-bus-page__timetable-body">
            <view
              v-for="(row, index) in timetableRows"
              :key="`${row.goName}-${index}`"
              class="school-bus-bus-page__timetable-row">
              <text class="school-bus-bus-page__col-go">{{ row.goName }}</text>
              <text class="school-bus-bus-page__col-time">{{ row.goTime }}</text>
              <text class="school-bus-bus-page__col-back">{{ row.backName }}</text>
              <text class="school-bus-bus-page__col-time">{{ row.backTime }}</text>
            </view>
          </view>

          <empty-state v-else :title="t('schoolBus.noStations')" />
        </view>
      </scroll-view>

      <empty-state v-else :title="t('schoolBus.noLines')" />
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
import type { SchoolBusBusTimetableRow, SchoolBusLineRaw } from '@/types/modules/school-bus'
import type { StudentItem } from '@/types/modules/user'
import { onLoad } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t, locale } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const loading = ref(false)
const error = ref('')
const missingStudent = ref(false)
const lineId = ref('')
const sectionId = ref('')
const externId = ref('')
const schoolId = ref('')
const line = ref<SchoolBusLineRaw | null>(null)
const timetableRows = ref<SchoolBusBusTimetableRow[]>([])

const lineTitle = computed(() => {
  if (!line.value) return ''
  return pickName(line.value.enName, line.value.cnName)
})
const carList = computed(() => line.value?.carList || [])
const carImageUrl = computed(() => carList.value[0]?.carImageUrl || '')
const carNumber = computed(() =>
  carList.value
    .map((item) => item.carNumber)
    .filter(Boolean)
    .join(',')
)
const showPlate = computed(() => schoolId.value !== 'CL1-ISG' && Boolean(carNumber.value))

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

function buildTimetable(item: SchoolBusLineRaw): SchoolBusBusTimetableRow[] {
  const weekDays = item.weekDays || []
  if (weekDays.length === 0) {
    return []
  }
  const stationPrices = weekDays[0].stationPrices || []
  const goList = stationPrices
    .filter((station) => Boolean(station.goTime))
    .map((station) => ({
      name: pickName(station.busStationDTO?.enName, station.busStationDTO?.cnName),
      time: (station.goTime || '').slice(0, 5)
    }))
    .sort((left, right) => timeToSeconds(left.time) - timeToSeconds(right.time))
  const backList = stationPrices
    .filter((station) => Boolean(station.backTime))
    .map((station) => ({
      name: pickName(station.busStationDTO?.enName, station.busStationDTO?.cnName),
      time: (station.backTime || '').slice(0, 5)
    }))
    .sort((left, right) => timeToSeconds(left.time) - timeToSeconds(right.time))
  const maxLen = Math.max(goList.length, backList.length)
  const rows: SchoolBusBusTimetableRow[] = []
  for (let index = 0; index < maxLen; index += 1) {
    rows.push({
      goName: goList[index]?.name || '-',
      goTime: goList[index]?.time || '-',
      backName: backList[index]?.name || '-',
      backTime: backList[index]?.time || '-'
    })
  }
  return rows
}

function resolveStudent(student: StudentItem | null) {
  if (!student) return null
  const admissionNo = student.admission_no || student.admissonNo || ''
  const extern = student.school?.extern_id || student.school?.externId || ''
  if (!admissionNo || !extern) return null
  return { admissionNo, externId: extern }
}

async function loadLine() {
  let student = currentStudent.value
  if (!student) {
    await fetchStudents().catch(() => undefined)
    student = currentStudent.value
  }
  const query = resolveStudent(student)
  if (!query) {
    missingStudent.value = true
    error.value = ''
    line.value = null
    timetableRows.value = []
    loading.value = false
    return
  }

  loading.value = true
  error.value = ''
  missingStudent.value = false
  schoolId.value = externId.value || query.externId

  try {
    let nextSectionId = sectionId.value
    if (!nextSectionId) {
      const sectionResponse = await schoolBusApi.latestSection.get({ externId: query.externId })
      if (sectionResponse.code !== 0 || !sectionResponse.data) {
        throw new Error(sectionResponse.message || t('schoolBus.loadError'))
      }
      nextSectionId = String(sectionResponse.data.id)
      sectionId.value = nextSectionId
    }

    const lineResponse = await schoolBusApi.latestLineList.get({
      externId: query.externId,
      sectionId: nextSectionId,
      admissonNo: query.admissionNo
    })
    if (lineResponse.code !== 0) {
      throw new Error(lineResponse.message || t('schoolBus.loadError'))
    }

    const matched = lineResponse.data.find((item) => String(item.id) === String(lineId.value))
    if (!matched) {
      throw new Error(t('schoolBus.noLines'))
    }

    line.value = matched
    timetableRows.value = buildTimetable(matched)
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('schoolBus.loadError')
    line.value = null
    timetableRows.value = []
  } finally {
    loading.value = false
  }
}

onLoad((options) => {
  lineId.value = String(options?.id || options?.lineId || '')
  sectionId.value = String(options?.sectionId || '')
  externId.value = String(options?.externId || options?.schoolId || '')
  void loadLine()
})
</script>

<style scoped lang="scss">
.school-bus-bus-page {
  min-height: 100vh;
  background: #f6f7fb;

  &__scroll {
    height: calc(100vh - 88rpx);
  }

  &__photo-wrap {
    position: relative;
    margin: 20rpx;
    overflow: hidden;
    border-radius: 16rpx;
  }

  &__photo {
    display: block;
    width: 100%;
    height: 380rpx;
  }

  &__plate {
    position: absolute;
    bottom: 0;
    left: 0;
    padding: 6rpx 40rpx 6rpx 20rpx;
    font-size: 30rpx;
    color: #fff;
    background: #36485b;
    border-radius: 0 80rpx 0 8rpx;
  }

  &__timetable {
    padding: 32rpx 24rpx 48rpx;
    margin-top: 12rpx;
    background: #fff;
    border-radius: 32rpx 32rpx 0 0;
  }

  &__timetable-title {
    display: block;
    margin-bottom: 24rpx;
    font-size: 32rpx;
    font-weight: 600;
    color: #333;
    text-align: center;
  }

  &__timetable-head,
  &__timetable-row {
    display: flex;
    align-items: center;
    margin-bottom: 20rpx;
    font-size: 26rpx;
    color: #313131;
  }

  &__timetable-head {
    color: #666;
  }

  &__col-go,
  &__col-back {
    flex: 2;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__col-time {
    flex: 1;
    text-align: center;
  }
}
</style>
