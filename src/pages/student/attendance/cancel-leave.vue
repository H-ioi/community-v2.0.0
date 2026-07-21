<template>
  <view class="cancel-leave-page">
    <page-nav-bar title-key="nav.attendanceCancelLeaveTitle" variant="light" />

    <auth-gate>
      <page-skeleton v-if="loading && !detail" />

      <error-state
        v-else-if="error && !detail"
        :title="t('attendance.loadError')"
        :description="error"
        @retry="loadDetail" />

      <scroll-view
        v-else-if="detail"
        class="cancel-leave-page__scroll"
        scroll-y
        :show-scrollbar="false">
        <view class="cancel-leave-page__card">
          <view class="cancel-leave-page__row">
            <text class="cancel-leave-page__label">{{ t('attendance.studentName') }}</text>
            <text class="cancel-leave-page__value">{{ detail.studentName || '--' }}</text>
          </view>
          <view class="cancel-leave-page__row">
            <text class="cancel-leave-page__label">{{ t('attendance.school') }}</text>
            <text class="cancel-leave-page__value">{{ detail.studentSchool || '--' }}</text>
          </view>
          <view class="cancel-leave-page__row">
            <text class="cancel-leave-page__label">{{ t('attendance.grade') }}</text>
            <text class="cancel-leave-page__value">{{ detail.studentGrade || '--' }}</text>
          </view>
          <view class="cancel-leave-page__row">
            <text class="cancel-leave-page__label">{{ t('attendance.formClass') }}</text>
            <text class="cancel-leave-page__value">{{ detail.studentClass || '--' }}</text>
          </view>
          <view class="cancel-leave-page__row">
            <text class="cancel-leave-page__label">{{ t('attendance.typeOfLeave') }}</text>
            <text class="cancel-leave-page__value">{{ getLeaveTypeLabel(detail.type) }}</text>
          </view>
          <view class="cancel-leave-page__row">
            <text class="cancel-leave-page__label">{{ t('attendance.attendanceScope') }}</text>
            <text class="cancel-leave-page__value">{{ formatScope(detail.scope) }}</text>
          </view>
          <view class="cancel-leave-page__row">
            <text class="cancel-leave-page__label">{{ t('attendance.isFixedLeave') }}</text>
            <text class="cancel-leave-page__value">
              {{ isFixedLeave(detail) ? t('attendance.yes') : t('attendance.no') }}
            </text>
          </view>
          <view class="cancel-leave-page__row">
            <text class="cancel-leave-page__label">{{ t('attendance.isInfectious') }}</text>
            <text class="cancel-leave-page__value">
              {{ isInfectiousLeave(detail) ? t('attendance.yes') : t('attendance.no') }}
            </text>
          </view>
          <view class="cancel-leave-page__row">
            <text class="cancel-leave-page__label">{{ t('attendance.startTime') }}</text>
            <text class="cancel-leave-page__value">{{ detail.beginTime || '--' }}</text>
          </view>
          <view class="cancel-leave-page__row">
            <text class="cancel-leave-page__label">{{ t('attendance.endTime') }}</text>
            <text class="cancel-leave-page__value">{{ detail.endTime || '--' }}</text>
          </view>
          <view class="cancel-leave-page__row cancel-leave-page__row--stack">
            <text class="cancel-leave-page__label">{{ t('attendance.leaveReason') }}</text>
            <text class="cancel-leave-page__value cancel-leave-page__value--block">
              {{ detail.reason || '--' }}
            </text>
          </view>
          <view
            v-if="detail.files && detail.files.length > 0"
            class="cancel-leave-page__row cancel-leave-page__row--stack">
            <text class="cancel-leave-page__label">{{ t('attendance.attachments') }}</text>
            <view class="cancel-leave-page__files">
              <image
                v-for="(file, index) in detail.files"
                :key="`${file}-${index}`"
                class="cancel-leave-page__file"
                :src="file"
                mode="widthFix"
                @tap="previewImage(file)" />
            </view>
          </view>
        </view>

        <view class="cancel-leave-page__form">
          <text class="cancel-leave-page__form-label">{{ t('attendance.entranceTime') }}</text>
          <view class="cancel-leave-page__datetime">
            <picker
              mode="date"
              :value="backDate || today"
              :start="today"
              @change="handleBackDateChange">
              <view class="cancel-leave-page__picker cancel-leave-page__picker--half">
                <text
                  class="cancel-leave-page__picker-value"
                  :class="{ 'cancel-leave-page__picker-value--placeholder': !backDate }">
                  {{ backDate || t('attendance.entranceTime') }}
                </text>
              </view>
            </picker>
            <picker mode="time" :value="backClock || '08:00'" @change="handleBackTimeChange">
              <view class="cancel-leave-page__picker cancel-leave-page__picker--half">
                <text class="cancel-leave-page__picker-value">{{ backClock || '08:00' }}</text>
              </view>
            </picker>
          </view>

          <text class="cancel-leave-page__form-label">{{ t('attendance.returnProof') }}</text>
          <view class="cancel-leave-page__uploads">
            <view
              v-for="(file, index) in fileList"
              :key="file"
              class="cancel-leave-page__upload-item">
              <image class="cancel-leave-page__upload-image" :src="file" mode="aspectFill" />
              <view class="cancel-leave-page__upload-remove" @tap="removeImage(index)">×</view>
            </view>
            <view
              v-if="fileList.length < 1"
              class="cancel-leave-page__upload-add motion-pressable"
              @tap="chooseImage">
              <text class="cancel-leave-page__upload-add-icon">+</text>
            </view>
          </view>
        </view>

        <view class="cancel-leave-page__spacer" />
      </scroll-view>

      <empty-state v-else :title="t('attendance.noData')" />

      <view v-if="detail" class="cancel-leave-page__footer">
        <button
          class="cancel-leave-page__submit motion-pressable"
          :loading="submitting"
          :disabled="submitting"
          @tap="handleSubmit">
          {{ t('attendance.submit') }}
        </button>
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
  AttendanceCancelLeavePayload,
  AttendanceLeaveDetail,
  AttendanceLeaveScope
} from '@/types/modules/attendance'
import type { StudentItem } from '@/types/modules/user'
import { authNavigateBack } from '@/utils/auth-router'
import { setAttendanceRestoreTab } from '@/utils/storage'
import { onLoad } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const loading = ref(false)
const error = ref('')
const submitting = ref(false)
const holidayId = ref('')
const detail = ref<AttendanceLeaveDetail | null>(null)
const backDate = ref('')
const backClock = ref('')
const fileList = ref<string[]>([])

const today = computed(() => {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
})

onLoad((query) => {
  if (query?.id) {
    holidayId.value = String(query.id)
  }
  void loadDetail()
})

function getLeaveTypeLabel(value?: string | number) {
  const map: Record<string, string> = {
    '101': t('attendance.personalLeave'),
    '102': t('attendance.sickLeave')
  }
  return map[String(value)] || String(value ?? '-')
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

function isFixedLeave(item: AttendanceLeaveDetail) {
  const fixed = item.fixed ?? item.isFixed
  return fixed == 1 || fixed === '101'
}

function isInfectiousLeave(item: AttendanceLeaveDetail) {
  return item.isInfectious == 101 || item.isInfectious === '101'
}

function previewImage(current: string) {
  const urls = detail.value?.files || []
  if (urls.length === 0) {
    return
  }
  uni.previewImage({ current, urls })
}

function handleBackDateChange(event: { detail: { value: string } }) {
  backDate.value = event.detail.value
}

function handleBackTimeChange(event: { detail: { value: string } }) {
  backClock.value = event.detail.value
}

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
    studentAvatar: student.avatar_url || student.avatar || '',
    studentSchool: student.school?.en_name || student.school?.cn_name || student.school?.name || '',
    studentGrade: student.year_group?.label || student.grade || '',
    studentClass: student.className || ''
  }
}

async function loadDetail() {
  if (!holidayId.value) {
    error.value = t('attendance.loadError')
    return
  }

  loading.value = true
  error.value = ''

  try {
    const response = await attendanceApi.leaveDetail.get(holidayId.value)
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

function chooseImage() {
  uni.chooseImage({
    count: 1 - fileList.value.length,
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

function buildBackTime() {
  if (!backDate.value || !backClock.value) {
    return ''
  }
  return `${backDate.value} ${backClock.value}`
}

function validateForm() {
  if (!buildBackTime()) {
    uni.showToast({ title: t('attendance.entranceTimeRequired'), icon: 'none' })
    return false
  }
  if (detail.value && isInfectiousLeave(detail.value) && fileList.value.length === 0) {
    uni.showToast({ title: t('attendance.returnProofRequired'), icon: 'none' })
    return false
  }
  return true
}

function buildPayload(): AttendanceCancelLeavePayload | null {
  if (!currentStudent.value) {
    return null
  }
  const student = resolveStudent(currentStudent.value)
  if (!student) {
    return null
  }
  const backTime = buildBackTime()
  if (!backTime) {
    return null
  }
  return {
    files: [...fileList.value],
    studentName: student.studentName,
    studentAvatar: student.studentAvatar,
    studentSchool: student.studentSchool,
    studentGrade: student.studentGrade,
    studentClass: student.studentClass,
    studentNo: student.admissionNo,
    backTime,
    holidayId: holidayId.value,
    from: 'mini'
  }
}

async function submitCancelLeave() {
  if (!currentStudent.value) {
    await fetchStudents().catch(() => undefined)
  }

  const payload = buildPayload()
  if (!payload) {
    uni.showToast({ title: t('attendance.loadError'), icon: 'none' })
    return
  }

  submitting.value = true
  try {
    const response = await attendanceApi.cancelLeave.post(payload)
    if (response.code !== 0) {
      throw new Error(response.message || t('attendance.loadError'))
    }
    uni.showToast({
      title: t('attendance.cancelLeaveSubmitSuccess'),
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
    content: t('attendance.confirmCancelLeaveSubmit'),
    confirmText: t('attendance.confirm'),
    cancelText: t('attendance.cancel'),
    success: (result) => {
      if (result.confirm) {
        void submitCancelLeave()
      }
    }
  })
}
</script>

<style scoped lang="scss">
.cancel-leave-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #f6f7fb;

  &__scroll {
    flex: 1;
    height: calc(100vh - 88rpx - 140rpx);
  }

  &__card {
    margin: 20rpx;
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

  &__form {
    margin: 20rpx;
    padding: 24rpx;
    background: #fff;
    border-radius: 12rpx;
  }

  &__form-label {
    display: block;
    margin-bottom: 16rpx;
    font-size: 28rpx;
    color: #666;
  }

  &__datetime {
    display: flex;
    gap: 16rpx;
    margin-bottom: 24rpx;
  }

  &__picker {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 72rpx;
    background: #f3f8fc;
    border-radius: 12rpx;

    &--half {
      flex: 1;
    }
  }

  &__picker-value {
    font-size: 30rpx;
    color: #000;

    &--placeholder {
      color: #8c9091;
    }
  }

  &__uploads {
    display: flex;
    flex-wrap: wrap;
    gap: 16rpx;
  }

  &__upload-item {
    position: relative;
    width: 180rpx;
    height: 180rpx;
  }

  &__upload-image {
    width: 100%;
    height: 100%;
    border-radius: 8rpx;
  }

  &__upload-remove {
    position: absolute;
    top: -8rpx;
    right: -8rpx;
    width: 40rpx;
    height: 40rpx;
    font-size: 28rpx;
    line-height: 40rpx;
    color: #fff;
    text-align: center;
    background: rgba(0, 0, 0, 0.55);
    border-radius: 50%;
  }

  &__upload-add {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 180rpx;
    height: 180rpx;
    background: #f3f8fc;
    border: 1rpx dashed #c8d5e3;
    border-radius: 8rpx;
  }

  &__upload-add-icon {
    font-size: 56rpx;
    color: #8c9091;
  }

  &__spacer {
    height: 40rpx;
  }

  &__footer {
    padding: 20rpx 32rpx calc(20rpx + env(safe-area-inset-bottom));
    background: #fff;
    border-top: 1rpx solid #ececec;
  }

  &__submit {
    height: 88rpx;
    font-size: 32rpx;
    line-height: 88rpx;
    color: #fff;
    background: #2a3f54;
    border-radius: 44rpx;

    &[disabled] {
      opacity: 0.6;
    }
  }
}
</style>
