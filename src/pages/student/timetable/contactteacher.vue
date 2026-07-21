<template>
  <view class="contact-teacher-page">
    <page-nav-bar title-key="nav.timetableContactTeacherTitle" variant="light" />

    <auth-gate>
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('timetable.loadError')"
        :description="error"
        @retry="loadTeacherEmail" />

      <view v-else-if="courseData" class="contact-teacher-page__body">
        <view class="contact-teacher-page__profile">
          <view class="contact-teacher-page__avatar">
            {{ getTeacherInitial(courseData.teacher) }}
          </view>
          <text class="contact-teacher-page__name">{{ courseData.teacher }}</text>
          <text class="contact-teacher-page__email">{{ teacherEmail || '--' }}</text>
          <text class="contact-teacher-page__course">{{ courseData.className }}</text>
        </view>

        <view class="contact-teacher-page__textarea-wrap">
          <textarea
            v-model="content"
            class="contact-teacher-page__textarea"
            :placeholder="t('form.pleaseEnter')"
            maxlength="500" />
          <text class="contact-teacher-page__counter">{{ content.length }}/500</text>
        </view>
      </view>

      <empty-state v-else :title="t('timetable.invalidCourse')" />
    </auth-gate>

    <view v-if="courseData && !loading && !error" class="contact-teacher-page__footer">
      <view
        class="contact-teacher-page__submit motion-pressable"
        :class="{ 'contact-teacher-page__submit--disabled': submitting }"
        @tap="handleSubmit">
        {{ t('timetable.confirm') }}
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { timetableApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useStudentContext } from '@/composables/use-student-context'
import { useAuth } from '@/composables/use-auth'
import { useUserStore } from '@/stores/modules/user'
import type { ContactTeacherCourse } from '@/types/modules/timetable'
import { authNavigateBack } from '@/utils/auth-router'
import { onLoad } from '@dcloudio/uni-app'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const { restoreSession } = useAuth()
const userStore = useUserStore()
const { currentStudent, fetchStudents } = useStudentContext()

const loading = ref(false)
const error = ref('')
const submitting = ref(false)
const courseData = ref<ContactTeacherCourse | null>(null)
const teacherEmail = ref('')
const content = ref('')

function parseCourseData(raw: string): ContactTeacherCourse | null {
  try {
    const parsed = JSON.parse(raw) as ContactTeacherCourse
    if (!parsed?.teacher || !parsed?.className) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

function getTeacherInitial(teacher: string): string {
  return teacher ? teacher.slice(0, 1) : ''
}

function getAdmissionNo(): string {
  const student = currentStudent.value
  return student?.admission_no || student?.admissonNo || ''
}

async function loadTeacherEmail() {
  const course = courseData.value
  if (!course) {
    error.value = t('timetable.invalidCourse')
    return
  }

  loading.value = true
  error.value = ''
  teacherEmail.value = ''

  if (!currentStudent.value) {
    await fetchStudents().catch(() => undefined)
  }

  const admissionNo = getAdmissionNo()
  if (!admissionNo) {
    loading.value = false
    error.value = t('timetable.loadError')
    return
  }

  try {
    const response = await timetableApi.teacherEmail.get({
      admission_no: admissionNo,
      class_name: course.className,
      teacher_name: course.teacher
    })

    if (response.code !== 0) {
      throw new Error(response.message || t('timetable.loadError'))
    }

    teacherEmail.value = response.data || ''
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('timetable.loadError')
  } finally {
    loading.value = false
  }
}

async function sendMessage() {
  const course = courseData.value
  const parentId = userStore.profile?.id
  if (!course || !parentId) {
    uni.showToast({ title: t('timetable.loadError'), icon: 'none' })
    return
  }

  const admissionNo = getAdmissionNo()
  if (!admissionNo) {
    uni.showToast({ title: t('timetable.loadError'), icon: 'none' })
    return
  }

  submitting.value = true

  try {
    const response = await timetableApi.sendTeacherRecord.get({
      admission_no: admissionNo,
      class_name: course.className,
      teacher_name: course.teacher,
      content: content.value.trim(),
      teacher_email: teacherEmail.value,
      parent_id: parentId
    })

    if (response.code !== 0 || !response.data) {
      throw new Error(response.message || t('timetable.sendError'))
    }

    uni.showToast({
      title: t('timetable.sendSuccess'),
      icon: 'none',
      complete: () => {
        authNavigateBack()
      }
    })
  } catch (sendError) {
    uni.showToast({
      title: sendError instanceof Error ? sendError.message : t('timetable.sendError'),
      icon: 'none'
    })
  } finally {
    submitting.value = false
  }
}

function handleSubmit() {
  if (submitting.value) {
    return
  }

  if (!content.value.trim()) {
    uni.showToast({ title: t('form.pleaseEnter'), icon: 'none' })
    return
  }

  uni.showModal({
    title: '',
    content: t('timetable.confirmSend'),
    confirmText: t('timetable.confirm'),
    cancelText: t('timetable.cancel'),
    success: (result) => {
      if (result.confirm) {
        void sendMessage()
      }
    }
  })
}

onLoad(async (query) => {
  await restoreSession().catch(() => undefined)

  const raw = typeof query?.courseData === 'string' ? query.courseData : ''
  courseData.value = raw ? parseCourseData(raw) : null

  if (!courseData.value) {
    error.value = t('timetable.invalidCourse')
    return
  }

  void loadTeacherEmail()
})
</script>

<style scoped lang="scss">
.contact-teacher-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #f6f7fb;

  &__body {
    flex: 1;
    padding: 30rpx;
    padding-bottom: 180rpx;
    box-sizing: border-box;
  }

  &__profile {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  &__avatar {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 140rpx;
    height: 140rpx;
    margin-bottom: 30rpx;
    font-size: 60rpx;
    font-weight: 500;
    color: #fff;
    background: #253a4d;
    border-radius: 50%;
    box-shadow: 0 0 4rpx rgba(0, 0, 0, 0.36);
  }

  &__name {
    margin-bottom: 20rpx;
    font-size: 30rpx;
    font-weight: 500;
    line-height: 42rpx;
    color: #333;
  }

  &__email {
    margin-bottom: 20rpx;
    font-size: 26rpx;
    line-height: 36rpx;
    color: #666;
  }

  &__course {
    padding: 10rpx 20rpx;
    margin-bottom: 40rpx;
    font-size: 26rpx;
    line-height: 36rpx;
    color: #fff;
    text-align: center;
    background: #d4ab85;
    border-radius: 50rpx;
  }

  &__textarea-wrap {
    overflow: hidden;
    background: #fff;
    border-radius: 12rpx;
  }

  &__textarea {
    width: 100%;
    min-height: 400rpx;
    padding: 24rpx;
    font-size: 28rpx;
    line-height: 40rpx;
    color: #333;
    box-sizing: border-box;
  }

  &__counter {
    display: block;
    padding: 0 24rpx 16rpx;
    font-size: 24rpx;
    color: #999;
    text-align: right;
  }

  &__footer {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    padding: 12rpx 20rpx calc(40rpx + env(safe-area-inset-bottom));
    background: #fff;
    box-shadow: 0 -4rpx 14rpx rgba(0, 0, 0, 0.15);
    box-sizing: border-box;
  }

  &__submit {
    padding: 22rpx;
    font-size: 32rpx;
    font-weight: 500;
    color: #fff;
    text-align: center;
    background: #2a3f54;
    border-radius: 12rpx;

    &--disabled {
      opacity: 0.6;
    }
  }
}
</style>
