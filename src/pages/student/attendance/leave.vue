<template>
  <view class="leave-form-page">
    <page-nav-bar title-key="nav.attendanceLeaveTitle" variant="light" />

    <auth-gate>
      <page-skeleton v-if="initializing" />

      <error-state
        v-else-if="initError"
        :title="t('attendance.loadError')"
        :description="initError"
        @retry="initPage" />

      <scroll-view v-else class="leave-form-page__scroll" scroll-y :show-scrollbar="false">
        <view class="leave-form-page__content">
          <view class="leave-form-page__card">
            <leave-form-fields
              :leave-type-labels="leaveTypeLabels"
              :leave-type-index="leaveTypeIndex"
              :leave-type-display="leaveTypeDisplay"
              :fixed-leave-labels="fixedLeaveLabels"
              :fixed-leave-index="fixedLeaveIndex"
              :fixed-leave-display="fixedLeaveDisplay"
              :need-pass-labels="needPassLabels"
              :need-pass-index="needPassIndex"
              :need-pass-display="needPassDisplay"
              :scope-options="scopeOptions"
              :week-day-options="weekDayOptions"
              :selected-scope="selectedScope"
              :selected-week-days="selectedWeekDays"
              :is-fixed-leave="isFixedLeave"
              :begin-date="beginDate"
              :begin-clock="beginClock"
              :end-date="endDate"
              :end-clock="endClock"
              :date-limit-begin="dateLimitBegin"
              :date-limit-end="dateLimitEnd"
              :reason="reason"
              :today="today"
              @leave-type-change="handleLeaveTypeChange"
              @fixed-leave-change="handleFixedLeaveChange"
              @need-pass-change="handleNeedPassChange"
              @scope-change="handleScopeChange"
              @week-days-change="handleWeekDaysChange"
              @begin-date-change="handleBeginDateChange"
              @begin-time-change="handleBeginTimeChange"
              @end-date-change="handleEndDateChange"
              @end-time-change="handleEndTimeChange"
              @date-limit-begin-change="handleDateLimitBeginChange"
              @date-limit-end-change="handleDateLimitEndChange"
              @reason-input="handleReasonInput" />

            <leave-attachment-upload
              :file-list="fileList"
              @choose="chooseImage"
              @remove="removeImage" />
          </view>

          <view class="leave-form-page__agreement">
            <checkbox-group @change="handleSafetyChange">
              <label class="leave-form-page__agreement-item">
                <checkbox value="confirmed" :checked="safetyChecked" color="#2a3f54" />
                <text class="leave-form-page__agreement-text">{{
                  t('attendance.leaveSafety')
                }}</text>
              </label>
            </checkbox-group>
          </view>

          <view class="leave-form-page__spacer" />
        </view>
      </scroll-view>

      <leave-form-footer
        v-if="!initializing && !initError"
        :submitting="submitting"
        @submit="handleSubmit" />
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { attendanceApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import LeaveAttachmentUpload from '@/pages/student/attendance/components/leave-attachment-upload.vue'
import LeaveFormFields from '@/pages/student/attendance/components/leave-form-fields.vue'
import LeaveFormFooter from '@/pages/student/attendance/components/leave-form-footer.vue'
import { useStudentContext } from '@/composables/use-student-context'
import type { AttendanceLeaveScope, AttendanceLeaveSubmitPayload } from '@/types/modules/attendance'
import type { StudentItem } from '@/types/modules/user'
import { authNavigateBack } from '@/utils/auth-router'
import { setAttendanceRestoreTab } from '@/utils/storage'
import { onLoad } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const LEAVE_TYPES = [
  { value: '101', labelKey: 'attendance.personalLeave' },
  { value: '102', labelKey: 'attendance.sickLeave' }
] as const

const NEED_PASS_OPTIONS = [
  { value: '102', labelKey: 'attendance.no' },
  { value: '101', labelKey: 'attendance.yes' }
] as const

const FIXED_LEAVE_OPTIONS = [
  { value: '102', labelKey: 'attendance.no' },
  { value: '101', labelKey: 'attendance.yes' }
] as const

const WEEK_DAY_OPTIONS = [
  { value: 'monday', labelKey: 'attendance.weekMonday' },
  { value: 'tuesday', labelKey: 'attendance.weekTuesday' },
  { value: 'wednesday', labelKey: 'attendance.weekWednesday' },
  { value: 'thursday', labelKey: 'attendance.weekThursday' },
  { value: 'friday', labelKey: 'attendance.weekFriday' }
] as const

const SCOPE_OPTIONS: Array<{ value: AttendanceLeaveScope; labelKey: string }> = [
  { value: 'course', labelKey: 'attendance.scopeCourse' },
  { value: 'dorm', labelKey: 'attendance.scopeDorm' },
  { value: 'bus', labelKey: 'attendance.scopeBus' }
]

const { t } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const initializing = ref(true)
const initError = ref('')
const submitting = ref(false)

const leaveTypeIndex = ref(-1)
const fixedLeaveIndex = ref(-1)
const needPassIndex = ref(-1)
const selectedScope = ref<AttendanceLeaveScope[]>([])
const selectedWeekDays = ref<string[]>([])
const beginDate = ref('')
/** 与 old Picker2 默认一致；picker :value 不回写 ref，须预填否则校验拦截 */
const beginClock = ref('08:00')
const endDate = ref('')
const endClock = ref('18:00')
const dateLimitBegin = ref('08:00')
const dateLimitEnd = ref('18:00')
const reason = ref('')
const fileList = ref<string[]>([])
const safetyChecked = ref(false)

const today = computed(() => {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
})

const leaveTypeLabels = computed(() => LEAVE_TYPES.map((item) => t(item.labelKey)))
const fixedLeaveLabels = computed(() => FIXED_LEAVE_OPTIONS.map((item) => t(item.labelKey)))
const needPassLabels = computed(() => NEED_PASS_OPTIONS.map((item) => t(item.labelKey)))
const scopeOptions = computed(() =>
  SCOPE_OPTIONS.map((item) => ({ value: item.value, label: t(item.labelKey) }))
)
const weekDayOptions = computed(() =>
  WEEK_DAY_OPTIONS.map((item) => ({ value: item.value, label: t(item.labelKey) }))
)
const isFixedLeave = computed(() => FIXED_LEAVE_OPTIONS[fixedLeaveIndex.value]?.value === '101')

const leaveTypeDisplay = computed(() => {
  const item = LEAVE_TYPES[leaveTypeIndex.value]
  return item ? t(item.labelKey) : ''
})

const fixedLeaveDisplay = computed(() => {
  const item = FIXED_LEAVE_OPTIONS[fixedLeaveIndex.value]
  return item ? t(item.labelKey) : ''
})

const needPassDisplay = computed(() => {
  const item = NEED_PASS_OPTIONS[needPassIndex.value]
  return item ? t(item.labelKey) : ''
})

onLoad(() => {
  void initPage()
})

function resolveStudent(student: StudentItem | null) {
  if (!student) {
    return null
  }
  const admissionNo = student.admission_no || student.admissonNo || ''
  if (!admissionNo) {
    return null
  }
  return {
    admissionNo,
    studentName: student.en_name || student.name || student.ch_name || student.cn_name || '',
    studentSchool: student.school?.en_name || student.school?.cn_name || student.school?.name || '',
    studentGrade: student.year_group?.label || student.grade || '',
    studentClass: student.className || student.form || ''
  }
}

async function initPage() {
  initializing.value = true
  initError.value = ''

  if (!currentStudent.value) {
    await fetchStudents().catch(() => undefined)
  }

  if (!resolveStudent(currentStudent.value)) {
    initError.value = t('attendance.loadError')
  }

  initializing.value = false
}

function handleLeaveTypeChange(event: { detail: { value: string } }) {
  leaveTypeIndex.value = Number(event.detail.value)
}

function handleFixedLeaveChange(event: { detail: { value: string } }) {
  fixedLeaveIndex.value = Number(event.detail.value)
  if (!isFixedLeave.value) {
    selectedWeekDays.value = []
    dateLimitBegin.value = '08:00'
    dateLimitEnd.value = '18:00'
    if (!beginClock.value) {
      beginClock.value = '08:00'
    }
    if (!endClock.value) {
      endClock.value = '18:00'
    }
  }
}

function handleNeedPassChange(event: { detail: { value: string } }) {
  needPassIndex.value = Number(event.detail.value)
}

function handleScopeChange(event: { detail: { value: AttendanceLeaveScope[] } }) {
  selectedScope.value = event.detail.value ?? []
}

function handleWeekDaysChange(event: { detail: { value: string[] } }) {
  selectedWeekDays.value = event.detail.value ?? []
}

function handleSafetyChange(event: { detail: { value: string[] } }) {
  safetyChecked.value = (event.detail.value ?? []).includes('confirmed')
}

function handleBeginDateChange(event: { detail: { value: string } }) {
  beginDate.value = event.detail.value
}

function handleBeginTimeChange(event: { detail: { value: string } }) {
  beginClock.value = event.detail.value
}

function handleEndDateChange(event: { detail: { value: string } }) {
  endDate.value = event.detail.value
}

function handleEndTimeChange(event: { detail: { value: string } }) {
  endClock.value = event.detail.value
}

function handleDateLimitBeginChange(event: { detail: { value: string } }) {
  dateLimitBegin.value = event.detail.value
}

function handleDateLimitEndChange(event: { detail: { value: string } }) {
  dateLimitEnd.value = event.detail.value
}

function handleReasonInput(event: { detail: { value: string } }) {
  reason.value = event.detail.value
}

const DEFAULT_BEGIN_CLOCK = '08:00'
const DEFAULT_END_CLOCK = '18:00'

function resolveClock(clock: string, fallback: string) {
  return clock.trim() || fallback
}

function buildDateTime(date: string, clock: string) {
  return `${date} ${resolveClock(clock, DEFAULT_BEGIN_CLOCK)}`
}

function parseTimestamp(dateTime: string) {
  return new Date(dateTime.replace(/-/g, '/')).getTime()
}

function parseClockMinutes(clock: string) {
  const [hour, minute] = clock.split(':').map((part) => Number(part) || 0)
  return hour * 60 + minute
}

function validateForm() {
  if (leaveTypeIndex.value < 0) {
    uni.showToast({ title: t('attendance.typeRequired'), icon: 'none' })
    return false
  }
  if (fixedLeaveIndex.value < 0) {
    uni.showToast({ title: t('attendance.fixedRequired'), icon: 'none' })
    return false
  }
  if (needPassIndex.value < 0) {
    uni.showToast({ title: t('attendance.needPassRequired'), icon: 'none' })
    return false
  }
  if (!beginDate.value) {
    uni.showToast({ title: t('attendance.startTimeRequired'), icon: 'none' })
    return false
  }
  if (!endDate.value) {
    uni.showToast({ title: t('attendance.endTimeRequired'), icon: 'none' })
    return false
  }
  const beginTime = isFixedLeave.value
    ? beginDate.value
    : buildDateTime(beginDate.value, resolveClock(beginClock.value, DEFAULT_BEGIN_CLOCK))
  const endTime = isFixedLeave.value
    ? endDate.value
    : `${endDate.value} ${resolveClock(endClock.value, DEFAULT_END_CLOCK)}`
  if (parseTimestamp(endTime) <= parseTimestamp(beginTime)) {
    uni.showToast({ title: t('attendance.endTimeAfterStart'), icon: 'none' })
    return false
  }
  if (
    isFixedLeave.value &&
    dateLimitBegin.value &&
    dateLimitEnd.value &&
    parseClockMinutes(dateLimitEnd.value) <= parseClockMinutes(dateLimitBegin.value)
  ) {
    uni.showToast({ title: t('attendance.endTimeAfterStart'), icon: 'none' })
    return false
  }
  if (!reason.value.trim()) {
    uni.showToast({ title: t('attendance.reasonRequired'), icon: 'none' })
    return false
  }
  if (reason.value.trim().length > 300) {
    uni.showToast({ title: t('attendance.reasonMaxLength'), icon: 'none' })
    return false
  }
  if (selectedScope.value.length === 0) {
    uni.showToast({ title: t('attendance.scopeRequired'), icon: 'none' })
    return false
  }
  const leaveType = LEAVE_TYPES[leaveTypeIndex.value]?.value
  if (leaveType === '102' && fileList.value.length === 0) {
    uni.showToast({ title: t('attendance.attachmentRequired'), icon: 'none' })
    return false
  }
  if (!safetyChecked.value) {
    uni.showToast({ title: t('attendance.leaveSafetyRequired'), icon: 'none' })
    return false
  }
  return true
}

function chooseImage() {
  uni.chooseImage({
    count: 3 - fileList.value.length,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: async (result) => {
      const paths = Array.isArray(result.tempFilePaths)
        ? result.tempFilePaths
        : [result.tempFilePaths]
      for (const path of paths) {
        const url = await attendanceApi.uploadLeaveAttachment.post(path)
        if (!url) {
          uni.showToast({ title: t('attendance.uploadFailed'), icon: 'none' })
          continue
        }
        fileList.value = [...fileList.value, url]
      }
    }
  })
}

function removeImage(index: number) {
  fileList.value = fileList.value.filter((_, itemIndex) => itemIndex !== index)
}

function buildPayload(): AttendanceLeaveSubmitPayload | null {
  const student = resolveStudent(currentStudent.value)
  if (!student) {
    return null
  }
  const leaveType = LEAVE_TYPES[leaveTypeIndex.value]?.value
  const needPass = NEED_PASS_OPTIONS[needPassIndex.value]?.value
  const fixed = FIXED_LEAVE_OPTIONS[fixedLeaveIndex.value]?.value
  if (!leaveType || !needPass || !fixed) {
    return null
  }
  const payload: AttendanceLeaveSubmitPayload = {
    type: leaveType,
    beginTime: isFixedLeave.value
      ? beginDate.value
      : buildDateTime(beginDate.value, resolveClock(beginClock.value, DEFAULT_BEGIN_CLOCK)),
    endTime: isFixedLeave.value
      ? endDate.value
      : `${endDate.value} ${resolveClock(endClock.value, DEFAULT_END_CLOCK)}`,
    reason: reason.value.trim(),
    files: [...fileList.value],
    scope: [...selectedScope.value],
    fixed,
    studentName: student.studentName,
    studentSchool: student.studentSchool,
    studentGrade: student.studentGrade,
    studentClass: student.studentClass,
    admissonNo: student.admissionNo,
    needPass,
    from: 'mini'
  }
  if (isFixedLeave.value) {
    payload.dateLimit = [dateLimitBegin.value, dateLimitEnd.value]
    payload.weekDays = [...selectedWeekDays.value]
  }
  return payload
}

function getSubmitErrorMessage(response: { message?: string; msg?: string }) {
  return response.message || response.msg || ''
}

async function submitLeave() {
  const payload = buildPayload()
  if (!payload) {
    uni.showToast({ title: t('attendance.loadError'), icon: 'none' })
    return
  }

  submitting.value = true
  try {
    const response = await attendanceApi.submitLeave.post(payload)
    if (response.code !== 0) {
      const message = getSubmitErrorMessage(response)
      if (message.includes('12天') || message.includes('12 days')) {
        throw new Error(t('attendance.leaveOver12Days'))
      }
      throw new Error(message || t('attendance.loadError'))
    }
    uni.showToast({
      title: t('attendance.leaveSubmitSuccess'),
      icon: 'none',
      complete: () => {
        setAttendanceRestoreTab('leave')
        authNavigateBack()
      }
    })
  } catch (submitError) {
    uni.showToast({
      title: submitError instanceof Error ? submitError.message : t('attendance.loadError'),
      icon: 'none'
    })
  } finally {
    submitting.value = false
  }
}

function handleSubmit() {
  if (submitting.value || !validateForm()) {
    return
  }
  uni.showModal({
    title: '',
    content: t('attendance.confirmSubmitLeave'),
    confirmText: t('attendance.confirm'),
    cancelText: t('attendance.cancel'),
    success: (result) => {
      if (result.confirm) {
        void submitLeave()
      }
    }
  })
}
</script>

<style scoped lang="scss">
.leave-form-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #f8f9fa;

  &__scroll {
    flex: 1;
    height: calc(100vh - var(--page-nav-bar-height, 88px));
  }

  &__content {
    padding: 32rpx;
  }

  &__card {
    overflow: hidden;
    background: #fff;
    border-radius: 32rpx;
    box-shadow: 0 2rpx 8rpx rgba(25, 28, 29, 0.04);
  }

  &__agreement {
    display: flex;
    justify-content: center;
    padding: 32rpx 16rpx 0;
  }

  &__agreement-item {
    display: flex;
    align-items: center;
    gap: 12rpx;
  }

  &__agreement-text {
    font-size: 26rpx;
    line-height: 36rpx;
    color: #999;
  }

  &__spacer {
    height: calc(152rpx + env(safe-area-inset-bottom));
  }
}
</style>
