<template>
  <view class="activity-student-list-page">
    <page-nav-bar title-key="nav.activityStudentSelectTitle" variant="light" />

    <auth-gate class="activity-student-list-page__gate">
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('activity.studentListLoadError')"
        :description="error"
        @retry="loadStudents" />

      <view v-else class="activity-student-list-page__body" :class="pageEnterClass">
        <scroll-view class="activity-student-list-page__scroll" scroll-y :show-scrollbar="false">
          <view
            v-for="student in studentList"
            :key="String(student.id)"
            class="activity-student-list-page__item motion-pressable"
            :class="{
              'activity-student-list-page__item--active':
                Number(selectedStudentId) === Number(student.id)
            }"
            @tap="handleSelectStudent(student)">
            <view class="activity-student-list-page__avatar">
              {{ getAvatarInitial(student) }}
            </view>
            <view class="activity-student-list-page__info">
              <view class="activity-student-list-page__name-row">
                <text class="activity-student-list-page__name">
                  {{ activityHistoryStudentName(student) }}
                </text>
                <text v-if="getSchoolName(student)" class="activity-student-list-page__tag">
                  ISA/爱莎
                </text>
              </view>
              <text v-if="student.id" class="activity-student-list-page__meta">
                ID: {{ student.id }}
              </text>
              <text class="activity-student-list-page__meta">
                {{ getSchoolName(student) || '--' }}
              </text>
            </view>
          </view>

          <view
            class="activity-student-list-page__item activity-student-list-page__item--add motion-pressable"
            @tap="handleAddStudent">
            <view
              class="activity-student-list-page__avatar activity-student-list-page__avatar--add">
              +
            </view>
            <view class="activity-student-list-page__info">
              <text class="activity-student-list-page__name">
                {{ t('activity.studentListAdd') }}
              </text>
            </view>
          </view>
        </scroll-view>

        <view class="activity-student-list-page__footer">
          <view
            class="activity-student-list-page__btn activity-student-list-page__btn--secondary motion-pressable"
            @tap="handleEditSelected">
            {{ t('activity.studentListEdit') }}
          </view>
          <view
            class="activity-student-list-page__btn motion-pressable"
            @tap="handleConfirmSelection">
            {{ t('activity.studentListConfirm') }}
          </view>
        </view>
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { activityApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { authNavigate, authNavigateBack } from '@/composables/auth-router'
import { useActivityStudentSelect } from '@/composables/use-activity-student-select'
import { usePageEnter } from '@/composables/use-page-enter'
import { useUserStore } from '@/stores/modules/user'
import type { ActivityHistoryStudent } from '@/types/modules/activity'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const userStore = useUserStore()
const { publishSelection } = useActivityStudentSelect()

const questionnaireId = ref(0)
const selectedStudentId = ref<number | string>(0)
const studentList = ref<ActivityHistoryStudent[]>([])
const loading = ref(true)
const error = ref('')

const contentReady = computed(() => !loading.value && !error.value)
const { pageEnterClass } = usePageEnter('slide-right', contentReady)

function activityHistoryStudentName(student: ActivityHistoryStudent): string {
  return (
    student.name ||
    student.studentName ||
    student.student_name ||
    student.cnName ||
    student.cn_name ||
    ''
  )
}

function getAvatarInitial(student: ActivityHistoryStudent): string {
  const name = activityHistoryStudentName(student)
  return name ? name.charAt(0) : '?'
}

function getSchoolName(student: ActivityHistoryStudent): string {
  return student.school_name || student.school || ''
}

function normalizeActivityHistoryStudent(raw: ActivityHistoryStudent): ActivityHistoryStudent {
  return {
    ...raw,
    id: raw.id || 0,
    name: activityHistoryStudentName(raw),
    gender: Number(raw.gender || 0),
    birthday: raw.birthDate || raw.birthday || '',
    birthDate: raw.birthDate || raw.birthday || '',
    school_name: raw.school || raw.school_name || '',
    school: raw.school || raw.school_name || '',
    parentId: raw.parentId || raw.parent_id || 0,
    parent_id: raw.parentId || raw.parent_id || 0,
    questionnaireId: raw.questionnaireId || raw.questionnaire_id || 0,
    questionnaire_id: raw.questionnaireId || raw.questionnaire_id || 0
  }
}

function handleSelectStudent(student: ActivityHistoryStudent) {
  selectedStudentId.value = student.id ?? 0
}

function buildItemQuery(student?: ActivityHistoryStudent) {
  return {
    questionnaireId: questionnaireId.value,
    id: student?.id || undefined,
    name: student ? activityHistoryStudentName(student) : undefined,
    gender: student?.gender || undefined,
    birthday: student?.birthDate || student?.birthday || undefined,
    school_name: student ? getSchoolName(student) : undefined
  }
}

function handleAddStudent() {
  authNavigate({
    url: '/pages/activity/student-management-item',
    requireAuth: true,
    query: buildItemQuery()
  })
}

function handleEditSelected() {
  const selectedStudent = studentList.value.find(
    (item) => Number(item.id) === Number(selectedStudentId.value)
  )
  if (!selectedStudent) {
    uni.showToast({ title: t('form.pleaseSelect'), icon: 'none' })
    return
  }
  authNavigate({
    url: '/pages/activity/student-management-item',
    requireAuth: true,
    query: buildItemQuery(selectedStudent)
  })
}

function handleConfirmSelection() {
  const selectedStudent = studentList.value.find(
    (item) => Number(item.id) === Number(selectedStudentId.value)
  )
  if (!selectedStudent) {
    uni.showToast({ title: t('form.pleaseSelect'), icon: 'none' })
    return
  }
  publishSelection(questionnaireId.value, selectedStudent)
  authNavigateBack()
}

async function loadStudents() {
  const parentId = String(userStore.profile?.id || '')
  if (!parentId) {
    error.value = t('publicGate.authRequiredTitle')
    loading.value = false
    return
  }

  loading.value = studentList.value.length === 0
  error.value = ''
  try {
    const response = await activityApi.historyStudentByParent.get(parentId)
    if (response.code !== 0) {
      throw new Error(response.message || t('activity.studentListLoadError'))
    }
    studentList.value = (response.data || []).map(normalizeActivityHistoryStudent)
    if (selectedStudentId.value) {
      const exists = studentList.value.some(
        (item) => Number(item.id) === Number(selectedStudentId.value)
      )
      if (!exists) {
        selectedStudentId.value = 0
      }
    }
  } catch (loadError) {
    error.value =
      loadError instanceof Error ? loadError.message : t('activity.studentListLoadError')
  } finally {
    loading.value = false
  }
}

onLoad((query) => {
  questionnaireId.value = Number(query?.questionnaireId || 0)
  selectedStudentId.value = Number(query?.selectedStudentId || 0)
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.activityStudentSelectTitle') })
  void loadStudents()
})
</script>

<style scoped lang="scss">
.activity-student-list-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #f5f7fb;

  &__gate {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }

  &__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }

  &__scroll {
    flex: 1;
    height: 0;
    min-height: 0;
    padding: 20rpx 24rpx 0;
    box-sizing: border-box;
  }

  &__item {
    display: flex;
    gap: 24rpx;
    align-items: flex-start;
    padding: 28rpx 24rpx;
    margin-bottom: 24rpx;
    background: #fff;
    border: 2rpx solid #d9e6f2;
    border-radius: 20rpx;

    &--active {
      background: #eef6ff;
      border-color: #7ea0bf;
      box-shadow: 0 6rpx 18rpx rgb(75 112 148 / 12%);
    }

    &--add {
      border-color: #fff;
    }
  }

  &__avatar {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 72rpx;
    height: 72rpx;
    font-size: 36rpx;
    font-weight: 600;
    color: #fff;
    background: #243a52;
    border-radius: 50%;

    &--add {
      font-size: 40rpx;
      font-weight: 400;
      color: #8a8a8a;
      background: #f2f2f2;
    }
  }

  &__info {
    flex: 1;
    min-width: 0;
  }

  &__name-row {
    display: flex;
    gap: 16rpx;
    align-items: center;
    justify-content: space-between;
  }

  &__name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-size: 38rpx;
    font-weight: 600;
    line-height: 52rpx;
    color: #1f1f1f;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__tag {
    flex-shrink: 0;
    padding: 4rpx 12rpx;
    font-size: 20rpx;
    line-height: 28rpx;
    color: #9b7c38;
    background: #f4e8c9;
    border-radius: 8rpx;
  }

  &__meta {
    display: block;
    margin-top: 8rpx;
    font-size: 28rpx;
    line-height: 40rpx;
    color: #666;
  }

  &__footer {
    flex-shrink: 0;
    display: flex;
    gap: 16rpx;
    padding: 20rpx 24rpx calc(env(safe-area-inset-bottom) + 20rpx);
    background: #f5f7fb;
    box-shadow: 0 -4rpx 14rpx rgb(0 0 0 / 4%);
  }

  &__btn {
    flex: 1;
    height: 84rpx;
    font-size: 32rpx;
    font-weight: 500;
    line-height: 84rpx;
    color: #fff;
    text-align: center;
    background: linear-gradient(90deg, #314b67 0%, #243a52 100%);
    border-radius: 42rpx;

    &--secondary {
      flex: 0 0 180rpx;
      color: #314b67;
      background: #fff;
      border: 2rpx solid #314b67;
    }
  }
}
</style>
