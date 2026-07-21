<template>
  <view class="timetable-page">
    <page-nav-bar title-key="nav.timetableTitle" variant="dark" />

    <auth-gate>
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('timetable.loadError')"
        :description="error"
        @retry="loadTimetable" />

      <view v-else class="timetable-page__content">
        <view class="timetable-page__head">
          <text class="timetable-page__title">{{ t('timetable.courseSchedule') }}</text>
          <text class="timetable-page__month">{{ currentMonth }}</text>
        </view>

        <scroll-view
          class="timetable-page__week-list"
          scroll-x
          :show-scrollbar="false"
          :scroll-into-view="weekScrollIntoView"
          scroll-with-animation>
          <view
            v-for="item in weekList"
            :id="`week-day-${item.weekIndex}`"
            :key="item.weekIndex"
            class="timetable-page__day-card motion-pressable"
            :class="{ 'timetable-page__day-card--active': item.weekIndex === currentDay }"
            @tap="selectDay(item.weekIndex)">
            <text class="timetable-page__week-label">{{ item.weekLabel }}</text>
            <text class="timetable-page__day-label">{{ item.day }}</text>
            <text v-if="item.courseCount > 0" class="timetable-page__course-count">
              {{ item.courseCount }} {{ t('timetable.lessons') }}
            </text>
          </view>
        </scroll-view>

        <view v-if="selectedLessons.length > 0" class="timetable-page__course-list">
          <view
            v-for="(lesson, index) in selectedLessons"
            :key="`${lesson.startTime}-${lesson.className}-${index}`"
            class="timetable-page__course-row">
            <view class="timetable-page__timeline-left" />
            <view
              class="timetable-page__timeline-right"
              :class="{
                'timetable-page__timeline-right--last': index === selectedLessons.length - 1
              }"
              @tap="handleContactTeacher(lesson)">
              <view class="timetable-page__course-frame">
                <text class="timetable-page__course-time">{{ lesson.startTime }}</text>
                <view class="timetable-page__course-point" />
                <view class="timetable-page__course-card">
                  <view class="timetable-page__course-header">
                    <text class="timetable-page__section-no">{{ getSectionLabel(index) }}</text>
                    <text class="timetable-page__class-time">
                      {{ lesson.startTime }} - {{ lesson.endTime }}
                    </text>
                  </view>
                  <text class="timetable-page__class-name">{{ lesson.className }}</text>
                  <text class="timetable-page__class-place">{{ lesson.room }}</text>
                  <view class="timetable-page__teacher">
                    <view class="timetable-page__teacher-avatar">
                      {{ getTeacherInitial(lesson.teacher) }}
                    </view>
                    <text class="timetable-page__teacher-name">{{ lesson.teacher }}</text>
                  </view>
                </view>
              </view>
            </view>
          </view>
        </view>
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { timetableApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useStudentContext } from '@/composables/use-student-context'
import type { TimetableByDay, TimetableLesson, TimetableWeekDay } from '@/types/modules/timetable'
import type { StudentItem } from '@/types/modules/user'
import { authNavigate } from '@/utils/auth-router'
import { onShow } from '@dcloudio/uni-app'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

const { t, locale } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const loading = ref(false)
const error = ref('')
const timetableByDay = ref<TimetableByDay>({})
const currentDay = ref(0)
const trackedStudentKey = ref('')
const todayDate = ref(new Date())

const weekList = computed(() => buildWeekList(timetableByDay.value, todayDate.value))

const weekScrollIntoView = computed(() => `week-day-${currentDay.value}`)

const currentMonth = computed(() => {
  const date = todayDate.value
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
})

const selectedLessons = computed(() => timetableByDay.value[currentDay.value + 1] || [])
// API dayOfWeek 为 1（周一）～7（周日），与 UI weekIndex 0～6 差 1

function getWeekdayKeys(): string[] {
  return ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
}

function getTodayWeekIndex(date: Date): number {
  const day = date.getDay()
  // JS getDay：0=周日；课表横条以周一为首，周日映射为索引 6
  return day === 0 ? 6 : day - 1
}

function formatDay(date: Date): string {
  return String(date.getDate()).padStart(2, '0')
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

function getMonday(date: Date): Date {
  const weekIndex = getTodayWeekIndex(date)
  return addDays(date, -weekIndex)
}

function formatTimetableByDay(list: TimetableLesson[]): TimetableByDay {
  const grouped: TimetableByDay = {}

  for (const lesson of list) {
    if (!grouped[lesson.dayOfWeek]) {
      grouped[lesson.dayOfWeek] = []
    }
    grouped[lesson.dayOfWeek].push(lesson)
  }

  for (const day of Object.keys(grouped)) {
    grouped[Number(day)].sort((left, right) => {
      const leftValue = Number(left.startTime.replace(':', ''))
      const rightValue = Number(right.startTime.replace(':', ''))
      return leftValue - rightValue
    })
  }

  return grouped
}

function buildWeekList(timetable: TimetableByDay, date: Date): TimetableWeekDay[] {
  const todayWeekIndex = getTodayWeekIndex(date)
  const monday = getMonday(date)
  const weekdayKeys = getWeekdayKeys()

  return weekdayKeys.map((key, weekIndex) => {
    const dayDate = addDays(monday, weekIndex)
    const courseCount = timetable[weekIndex + 1]?.length || 0

    return {
      weekIndex,
      weekLabel: weekIndex === todayWeekIndex ? t('timetable.today') : t(`timetable.${key}`),
      day: formatDay(dayDate),
      courseCount
    }
  })
}

function resolveStudentQuery(student: StudentItem | null) {
  if (!student) {
    return null
  }

  const admissionNo = student.admission_no || student.admissonNo || ''
  const schoolId = student.school?.extern_id || student.school?.externId || ''
  const pupilId = student.pupil_id ?? student.student_id ?? student.studentId ?? student.id ?? ''

  if (!admissionNo || !schoolId || pupilId === '') {
    return null
  }

  // 课表接口三要素缺一不可；缺任一则静默空态（非错误态），避免无效请求
  return {
    pupil_id: pupilId,
    admission_no: admissionNo,
    school_id: schoolId
  }
}

function getStudentKey(student: StudentItem | null): string {
  if (!student) {
    return ''
  }

  const admission = student.admission_no || student.admissonNo || ''
  return String(student.id || student.student_id || student.studentId || admission)
}

function getSectionLabel(lessonIndex: number): string {
  const sectionNo = lessonIndex + 1
  // mp-weixin 内置 vue-i18n 不编译 {named}，对齐旧 getClassName 模板字符串
  return locale.value === 'en-US' ? `Section ${sectionNo}` : `第 ${sectionNo} 节`
}

function getTeacherInitial(teacher: string): string {
  return teacher ? teacher.slice(0, 1) : ''
}

function selectDay(weekIndex: number) {
  currentDay.value = weekIndex
}

function handleContactTeacher(lesson: TimetableLesson) {
  if (!lesson.teacher) {
    return
  }

  authNavigate({
    url: '/pages/student/timetable/contactteacher',
    query: {
      courseData: JSON.stringify({
        className: lesson.className,
        teacher: lesson.teacher
      })
    }
  })
}

async function loadTimetable() {
  const student = currentStudent.value
  if (!student) {
    await fetchStudents().catch(() => undefined)
  }

  const activeStudent = currentStudent.value
  const query = resolveStudentQuery(activeStudent)

  if (!activeStudent || !query) {
    timetableByDay.value = {}
    error.value = ''
    todayDate.value = new Date()
    currentDay.value = getTodayWeekIndex(todayDate.value)
    return
  }

  const studentKey = getStudentKey(activeStudent)
  loading.value = true
  error.value = ''
  todayDate.value = new Date()

  try {
    const response = await timetableApi.timeTable.get(query)

    if (response.code !== 0) {
      throw new Error(response.message || t('timetable.loadError'))
    }

    timetableByDay.value = formatTimetableByDay(response.data)
    currentDay.value = getTodayWeekIndex(todayDate.value)
    trackedStudentKey.value = studentKey
  } catch (loadError) {
    timetableByDay.value = {}
    error.value = loadError instanceof Error ? loadError.message : t('timetable.loadError')
  } finally {
    loading.value = false
  }
}

onShow(() => {
  const studentKey = getStudentKey(currentStudent.value)
  // 同学生从子页返回时不重复拉课表；切换学生由 watch 触发
  if (studentKey && studentKey === trackedStudentKey.value) {
    return
  }

  void loadTimetable()
})

watch(currentStudent, (student, previous) => {
  if (!student || student === previous) {
    return
  }

  const studentKey = getStudentKey(student)
  if (studentKey === trackedStudentKey.value) {
    return
  }

  void loadTimetable()
})
</script>

<style scoped lang="scss">
.timetable-page {
  min-height: 100vh;
  background: #f7f7f7;

  &__content {
    min-height: calc(100vh - 88rpx);
    padding: 0 30rpx;
  }

  &__head {
    padding: 20rpx 0;
  }

  &__title {
    font-size: 34rpx;
    font-weight: 600;
    color: #333;
  }

  &__month {
    margin-left: 10rpx;
    font-size: 28rpx;
    color: #666;
  }

  &__week-list {
    width: 100%;
    padding: 30rpx 0;
    white-space: nowrap;
  }

  &__day-card {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 140rpx;
    min-width: 140rpx;
    height: 180rpx;
    padding: 10rpx;
    margin-right: 20rpx;
    text-align: center;
    background-color: #edeff1;
    border-radius: 20rpx;
    box-sizing: border-box;
    vertical-align: top;

    &--active {
      background-color: #2a3f54;
    }
  }

  &__week-label {
    font-size: 28rpx;
    color: #979da8;
  }

  &__day-card--active &__week-label,
  &__day-card--active &__day-label {
    color: #fff;
  }

  &__day-label {
    padding: 10rpx 5rpx;
    font-size: 60rpx;
    font-weight: 600;
    line-height: 1;
    color: #202d42;
  }

  &__course-count {
    display: inline-block;
    padding: 5rpx 10rpx;
    font-size: 24rpx;
    color: #6d7582;
    text-align: center;
    background-color: #e6e8e9;
    border-radius: 10rpx;
    box-sizing: border-box;
  }

  &__day-card--active &__course-count {
    color: #fff;
    background-color: #d4ab85;
  }

  &__course-list {
    width: 100%;
    padding: 40rpx 0 60rpx;
  }

  &__course-row {
    position: relative;
  }

  &__timeline-left {
    display: inline-block;
    width: 60rpx;
    padding: 20rpx;
    vertical-align: top;
  }

  &__timeline-right {
    display: inline-block;
    width: calc(100% - 100rpx);
    padding: 20rpx 0 20rpx 40rpx;
    vertical-align: top;
    border-left: 1rpx solid #dfdfdf;
    box-sizing: border-box;

    &--last {
      border-left-width: 0;
    }
  }

  &__course-frame {
    position: relative;
    width: 100%;
  }

  &__course-time {
    position: absolute;
    top: -12rpx;
    left: -80rpx;
    font-size: 24rpx;
    color: #a7a7a7;
  }

  &__course-point {
    position: absolute;
    top: 1rpx;
    left: 0;
    width: 12rpx;
    height: 12rpx;
    background-color: #f7f7f7;
    border: 1rpx solid #a7a7a7;
    border-radius: 50%;
    transform: translate(-50%, -50%);
  }

  &__course-card {
    width: 100%;
    padding: 20rpx;
    background-color: #eee;
    border-radius: 10rpx;
    box-sizing: border-box;
  }

  &__course-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  &__section-no {
    display: inline-block;
    padding: 10rpx;
    margin-right: 10rpx;
    font-size: 20rpx;
    color: #fff;
    white-space: nowrap;
    background-color: #d4ab85;
    border-radius: 6rpx;
  }

  &__class-time {
    flex: 1;
    font-size: 24rpx;
    line-height: 32rpx;
    color: #666;
    text-align: right;
  }

  &__class-name {
    display: block;
    padding-top: 20rpx;
    font-size: 30rpx;
    font-weight: 600;
    line-height: 44rpx;
    color: #000;
  }

  &__class-place {
    display: block;
    padding: 10rpx 0 20rpx;
    font-size: 22rpx;
    line-height: 34rpx;
    color: #35393e;
  }

  &__teacher {
    display: flex;
    align-items: center;
  }

  &__teacher-avatar {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 48rpx;
    height: 48rpx;
    margin-right: 12rpx;
    font-size: 32rpx;
    font-weight: 500;
    color: #fff;
    background: #253a4d;
    border-radius: 50%;
    box-shadow: 0 0 4rpx rgba(0, 0, 0, 0.36);
  }

  &__teacher-name {
    font-size: 28rpx;
    line-height: 40rpx;
    color: #35393e;
  }
}
</style>
