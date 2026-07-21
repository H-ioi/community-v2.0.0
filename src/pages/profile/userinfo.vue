<template>
  <view class="userinfo-page">
    <auth-gate>
      <page-nav-bar title-key="nav.userInfoTitle" variant="dark" />

      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        class="userinfo-page__empty"
        :title="t('profile.loadError')"
        :description="error"
        @retry="loadPage" />

      <empty-state
        v-else-if="!currentStudent"
        class="userinfo-page__empty"
        :title="t('mine.noData')"
        :animated="false" />

      <view v-else class="userinfo-page__content" :class="pageEnterClass">
        <view class="userinfo-page__card">
          <view class="userinfo-page__row">
            <text class="userinfo-page__label">{{ t('profile.userInfoAvatar') }}</text>
            <image
              v-if="currentStudent.avatar_url"
              class="userinfo-page__avatar userinfo-page__avatar--image"
              :src="currentStudent.avatar_url"
              mode="aspectFill" />
            <view v-else class="userinfo-page__avatar">
              <text class="userinfo-page__avatar-text">{{ avatarInitial }}</text>
            </view>
          </view>

          <view class="userinfo-page__row">
            <text class="userinfo-page__label">{{ t('profile.userInfoName') }}</text>
            <text class="userinfo-page__value">{{ displayName }}</text>
          </view>

          <view class="userinfo-page__row">
            <text class="userinfo-page__label">{{ t('profile.userInfoGender') }}</text>
            <text class="userinfo-page__value">{{ genderLabel }}</text>
          </view>

          <view class="userinfo-page__row">
            <text class="userinfo-page__label">{{ t('profile.userInfoBirthdate') }}</text>
            <text class="userinfo-page__value">{{ birthdateLabel }}</text>
          </view>

          <view class="userinfo-page__row">
            <text class="userinfo-page__label">{{ t('profile.userInfoSchool') }}</text>
            <text class="userinfo-page__value">{{ schoolLabel }}</text>
          </view>

          <view class="userinfo-page__row">
            <text class="userinfo-page__label">{{ t('profile.userInfoGrade') }}</text>
            <text class="userinfo-page__value">{{ gradeLabel }}</text>
          </view>

          <view class="userinfo-page__row userinfo-page__row--last">
            <text class="userinfo-page__label">{{ t('profile.userInfoAdmissionNo') }}</text>
            <text class="userinfo-page__value">{{ admissionNoLabel }}</text>
          </view>
        </view>
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app'
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { usePageEnter } from '@/composables/use-page-enter'
import { useStudentContext } from '@/composables/use-student-context'
import type { StudentItem } from '@/types/modules/user'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

/** 学生姓名展示（对齐旧 profile/userinfo 中英文偏好） */
function resolveStudentDisplayName(student: StudentItem, preferChinese: boolean): string {
  if (preferChinese) {
    return student.cn_name || student.ch_name || student.en_name || student.name || '--'
  }
  return student.en_name || student.cn_name || student.ch_name || student.name || '--'
}

/** 学校名称展示 */
function resolveSchoolDisplayName(student: StudentItem, preferChinese: boolean): string {
  const school = student.school
  if (!school) {
    return '--'
  }
  if (preferChinese) {
    return school.cn_name || school.en_name || school.name || '--'
  }
  return school.en_name || school.cn_name || school.name || '--'
}

/** 性别文案（对齐旧页「男 Male / 女 Female」双语展示） */
function resolveStudentGenderLabel(gender: number, translate: (key: string) => string): string {
  switch (Number(gender)) {
    case 1:
      return translate('profile.userInfoGenderMale')
    case 2:
      return translate('profile.userInfoGenderFemale')
    default:
      return translate('profile.userInfoGenderUnknown')
  }
}

const { t, locale } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const loading = ref(true)
const error = ref('')

const contentReady = computed(() => !loading.value && !error.value && !!currentStudent.value)
const { pageEnterClass } = usePageEnter('slide-right', contentReady)

const preferChinese = computed(() => locale.value === 'zh-CN')

const avatarInitial = computed(() => {
  const student = currentStudent.value
  if (!student) {
    return ''
  }
  const name = student.en_name || student.cn_name || student.ch_name || student.name || ''
  return name.charAt(0).toUpperCase()
})

const displayName = computed(() => {
  const student = currentStudent.value
  if (!student) {
    return '--'
  }
  return resolveStudentDisplayName(student, preferChinese.value)
})

const genderLabel = computed(() => {
  const student = currentStudent.value
  if (!student?.gender) {
    return '--'
  }
  return resolveStudentGenderLabel(student.gender, t)
})

const birthdateLabel = computed(() => currentStudent.value?.birthdate || '--')

const schoolLabel = computed(() => {
  const student = currentStudent.value
  if (!student) {
    return '--'
  }
  return resolveSchoolDisplayName(student, preferChinese.value)
})

const gradeLabel = computed(
  () => currentStudent.value?.year_group?.label || currentStudent.value?.grade || '--'
)

const admissionNoLabel = computed(
  () => currentStudent.value?.admission_no || currentStudent.value?.admissonNo || '--'
)

async function loadPage() {
  loading.value = true
  error.value = ''
  try {
    await fetchStudents()
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('profile.loadError')
  } finally {
    loading.value = false
  }
}

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.userInfoTitle') })
  void loadPage()
})
</script>

<style scoped lang="scss">
.userinfo-page {
  min-height: 100vh;
  background: #2a3f54;

  &__content {
    padding: 40rpx 40rpx 280rpx;
  }

  &__empty {
    padding-top: 120rpx;
  }

  &__card {
    box-sizing: border-box;
    padding: 40rpx 40rpx 10rpx;
    background: #fff;
    border-radius: 24rpx;
  }

  &__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 28rpx 0;
    border-bottom: 1rpx solid #eef0f2;

    &--last {
      border-bottom: none;
    }
  }

  &__label {
    flex-shrink: 0;
    font-size: 28rpx;
    color: #8c9091;
  }

  &__value {
    flex: 1;
    min-width: 0;
    margin-left: 32rpx;
    font-size: 28rpx;
    color: #333;
    text-align: right;
    word-break: break-all;
  }

  &__avatar {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 96rpx;
    height: 96rpx;
    overflow: hidden;
    background: #edf6fd;
    border-radius: 50%;

    &--image {
      background: transparent;
    }
  }

  &__avatar-text {
    font-size: 36rpx;
    font-weight: 600;
    color: #31516e;
  }
}
</style>
