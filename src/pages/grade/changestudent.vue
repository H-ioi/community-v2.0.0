<template>
  <view class="student-change-page">
    <page-nav-bar
      title-key="nav.studentChangeTitle"
      variant="light"
      :auto-back="false"
      @back="returnToPreviousOrHome" />

    <auth-gate>
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('studentChange.loadError')"
        :description="error"
        @retry="loadStudents" />

      <view v-else class="student-change-page__body" :class="pageEnterClass">
        <text class="student-change-page__hint">{{ t('studentChange.tapToSwitch') }}</text>

        <empty-state
          v-if="students.length === 0"
          class="student-change-page__empty"
          :title="t('studentChange.emptyTitle')"
          :description="t('studentChange.emptyDescription')"
          :animated="false" />

        <view
          class="student-change-page__list motion-list-stagger"
          :class="{ 'motion-enter-active': enterActive }">
          <view
            v-for="student in students"
            :key="getStudentKey(student)"
            class="student-change-page__item motion-list-item motion-pressable"
            :class="{ 'student-change-page__item--active': isActiveStudent(student) }"
            @tap="handleSelectStudent(student)">
            <view class="student-change-page__avatar">
              <image
                v-if="student.avatar_url"
                class="student-change-page__avatar-img"
                :src="student.avatar_url"
                mode="aspectFill" />
              <text v-else class="student-change-page__avatar-text">
                {{ getAvatarInitial(student) }}
              </text>
            </view>

            <view class="student-change-page__info">
              <view class="student-change-page__name-row">
                <text class="student-change-page__name">{{ getDisplayName(student) }}</text>
                <image
                  v-if="student.is_isa"
                  class="student-change-page__isa-badge"
                  :src="isaStudentBadgeUrl"
                  mode="widthFix" />
              </view>
              <text v-if="getSchoolLine(student)" class="student-change-page__meta">
                {{ getSchoolLine(student) }}
              </text>
              <text v-if="getAdmissionNo(student)" class="student-change-page__meta">
                {{ t('studentChange.studentIdPrefix') }}{{ getAdmissionNo(student) }}
              </text>
            </view>
          </view>

          <view
            class="student-change-page__item student-change-page__item--add motion-list-item motion-pressable"
            @tap="handleAddStudent">
            <view class="student-change-page__avatar student-change-page__avatar--add">
              <image class="student-change-page__add-icon" :src="addIconUrl" mode="widthFix" />
            </view>
            <view class="student-change-page__info">
              <text class="student-change-page__name">{{ t('studentChange.addStudents') }}</text>
            </view>
          </view>
        </view>
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { usePageEnter } from '@/composables/use-page-enter'
import { useStudentContext } from '@/composables/use-student-context'
import type { StudentItem } from '@/types/modules/user'
import {
  HOME_PAGE,
  TAB_BAR_PAGES,
  authNavigate,
  authNavigateBack,
  authReLaunch,
  authSwitchTab
} from '@/utils/auth-router'
import { getMediaUrl } from '@/utils/modules/media'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const ISA_STUDENT_BADGE_URL = 'https://media.isagzth.com/isa-weapp/weixin/isastudent.png'

const loading = ref(false)
const error = ref('')
const fallback = ref(HOME_PAGE)

const contentReady = computed(() => !loading.value && !error.value)
const { pageEnterClass, active: enterActive } = usePageEnter('slide-right', contentReady)

const { t } = useI18n()
const { students, currentStudent, fetchStudents, fetchSchoolContentUnread, switchStudent } =
  useStudentContext()

const isaStudentBadgeUrl = ISA_STUDENT_BADGE_URL
const addIconUrl = getMediaUrl('addicon.png')

declare function getCurrentPages(): Array<{ route?: string }>

function normalizeFallback(path: string): string {
  if (path === 'home') {
    return HOME_PAGE
  }
  return path
}

function getStudentKey(student: StudentItem): string {
  return String(
    student.id ??
      student.student_id ??
      student.studentId ??
      student.admission_no ??
      student.admissonNo ??
      ''
  )
}

function isActiveStudent(student: StudentItem): boolean {
  const current = currentStudent.value
  if (!current) {
    return false
  }
  const currentKey = getStudentKey(current)
  const studentKey = getStudentKey(student)
  return currentKey !== '' && currentKey === studentKey
}

function getAvatarInitial(student: StudentItem): string {
  const name = student.en_name || student.cn_name || student.ch_name || student.name || ''
  return name.charAt(0).toUpperCase()
}

function getDisplayName(student: StudentItem): string {
  return (
    student.en_name ||
    student.cn_name ||
    student.ch_name ||
    student.name ||
    t('publicGate.studentSwitcherUnnamed')
  )
}

function getAdmissionNo(student: StudentItem): string {
  return student.admission_no || student.admissonNo || ''
}

function getSchoolLine(student: StudentItem): string {
  if (student.is_isa_parent || !student.is_isa) {
    return ''
  }
  const school = student.school?.en_name || student.school?.name || student.outer_school_name || ''
  const grade = student.year_group?.label || student.grade || ''
  return [school, grade].filter(Boolean).join('  ')
}

function returnToPreviousOrHome() {
  const fallbackPath = normalizeFallback(fallback.value || HOME_PAGE)
  const pages = getCurrentPages()

  if (pages.length > 1) {
    authNavigateBack()
    return
  }

  if (TAB_BAR_PAGES.some((path) => fallbackPath.startsWith(path))) {
    authSwitchTab(fallbackPath.split('?')[0])
    return
  }

  authReLaunch(fallbackPath)
}

function handleAddStudent() {
  authNavigate({
    url: '/pages/family-member/student',
    requireAuth: true
  })
}

onLoad((query) => {
  if (typeof query?.formPath === 'string' && query.formPath) {
    try {
      fallback.value = normalizeFallback(decodeURIComponent(query.formPath))
    } catch {
      fallback.value = normalizeFallback(query.formPath)
    }
  }
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.studentChangeTitle') })
  void loadStudents()
})

async function loadStudents() {
  const isInitial = students.value.length === 0
  if (isInitial) {
    loading.value = true
  }
  error.value = ''

  try {
    await fetchStudents()
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('studentChange.loadError')
  } finally {
    loading.value = false
  }
}

function handleSelectStudent(student: StudentItem) {
  if (!isActiveStudent(student)) {
    switchStudent(student)
    void fetchSchoolContentUnread().catch(() => undefined)
  }
  returnToPreviousOrHome()
}
</script>

<style scoped lang="scss">
.student-change-page {
  min-height: 100vh;
  background: #f6f7fb;

  &__body {
    padding-bottom: calc(40rpx + env(safe-area-inset-bottom));
  }

  &__hint {
    display: block;
    padding: 40rpx 40rpx 0;
    font-size: 34rpx;
    font-weight: 500;
    line-height: 24rpx;
    color: #333;
  }

  &__empty {
    padding: 0 40rpx 20rpx;
  }

  &__list {
    display: flex;
    flex-direction: column;
    gap: 30rpx;
    padding: 40rpx;
  }

  &__item {
    display: flex;
    align-items: center;
    padding: 36rpx 40rpx;
    background: #fff;
    border: 2rpx solid #fff;
    border-radius: 24rpx;

    &--active {
      background: #edf6fd;
      border-color: #31516e;
    }

    &--add {
      border-color: #fff;
      background: #fff;
    }
  }

  &__avatar {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 94rpx;
    height: 94rpx;
    margin-right: 36rpx;
    overflow: hidden;
    background: #253a4d;
    border-radius: 50%;
    box-shadow: 0 0 4rpx rgba(0, 0, 0, 0.36);

    &--add {
      background: #e9e9e9;
      box-shadow: none;
    }
  }

  &__avatar-img {
    width: 100%;
    height: 100%;
  }

  &__avatar-text {
    font-size: 48rpx;
    font-weight: 500;
    line-height: 1;
    color: #fff;
  }

  &__add-icon {
    width: 44rpx;
    height: 44rpx;
  }

  &__info {
    flex: 1;
    min-width: 0;
    text-align: left;
  }

  &__name-row {
    display: flex;
    align-items: center;
  }

  &__name {
    max-width: 360rpx;
    overflow: hidden;
    font-size: 40rpx;
    line-height: 56rpx;
    color: #000;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__isa-badge {
    flex-shrink: 0;
    width: 100rpx;
    margin-left: 20rpx;
  }

  &__meta {
    display: block;
    font-size: 28rpx;
    line-height: 40rpx;
    color: #333;
  }
}
</style>
