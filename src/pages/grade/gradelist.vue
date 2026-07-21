<template>
  <view class="grade-list-page">
    <page-nav-bar title-key="nav.gradeListTitle" variant="dark" />

    <auth-gate>
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('grade.loadError')"
        :description="error"
        @retry="loadGradeList" />

      <view v-else class="grade-list-page__content">
        <view class="grade-list-page__user">
          <view class="grade-list-page__user-name">
            <text>{{ studentShowName }}</text>
            <image
              class="grade-list-page__switch-icon motion-pressable"
              :src="studentSwitchIconUrl"
              mode="widthFix"
              @tap.stop="changeStudent" />
          </view>
          <text v-if="admissionNo" class="grade-list-page__user-id">
            {{ t('grade.studentId') }}：{{ admissionNo }}
          </text>
        </view>

        <view v-if="gradeYearList.length > 0" class="grade-list-page__list">
          <view
            v-for="(item, index) in gradeYearList"
            :key="String(item.academicId)"
            class="grade-list-page__item"
            @tap="selectGradeItem(index)">
            <view class="grade-list-page__item-left">
              <view
                class="grade-list-page__item-track"
                :class="{
                  'grade-list-page__item-track--last': index === gradeYearList.length - 1
                }">
                <view
                  class="grade-list-page__item-dot"
                  :class="{ 'grade-list-page__item-dot--active': currentGradeId === index }" />
              </view>
            </view>
            <view
              class="grade-list-page__item-card"
              :class="{ 'grade-list-page__item-card--active': currentGradeId === index }">
              <text
                class="grade-list-page__item-date"
                :class="{ 'grade-list-page__item-date--active': currentGradeId === index }">
                {{ item.academicYearStartsOn }}
              </text>
              <view class="grade-list-page__item-row">
                <text
                  class="grade-list-page__item-title"
                  :class="{ 'grade-list-page__item-title--active': currentGradeId === index }">
                  {{ item.academicYearName }}
                </text>
                <image
                  class="grade-list-page__arrow motion-pressable"
                  :src="arrowRightIconUrl"
                  mode="widthFix"
                  @tap.stop="openGradeDetail(item, index)" />
              </view>
            </view>
          </view>
        </view>

        <empty-state
          v-else-if="gradeRestricted"
          :title="t('grade.limited')"
          :action-text="t('grade.switchStudent')"
          @action="changeStudent" />

        <empty-state v-else :title="t('grade.noScoresAvailable')" />
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { gradeApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useStudentContext } from '@/composables/use-student-context'
import type { GradeAcademicYear } from '@/types/modules/grade'
import type { StudentItem } from '@/types/modules/user'
import { authNavigate, authNavigateTo } from '@/utils/auth-router'
import { getMediaUrl } from '@/utils/modules/media'
import { onShow } from '@dcloudio/uni-app'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

const ELIGIBLE_GRADES = ['Y9', 'Y10', 'Y11', 'Y12']
// 仅中学部（Y9–Y12）开放成绩查询，与旧 gradelist 年级限制一致

const { t } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const loading = ref(false)
const error = ref('')
const gradeYearList = ref<GradeAcademicYear[]>([])
const currentGradeId = ref(0)
const studentShowName = ref('')
const trackedStudentKey = ref('')
const gradeRestricted = ref(false)

const studentSwitchIconUrl = getMediaUrl('jiaoseqiehuan.png')
const arrowRightIconUrl = getMediaUrl('arrow_right.png')

const admissionNo = computed(
  () => currentStudent.value?.admission_no || currentStudent.value?.admissonNo || ''
)

function getStudentGradeLabel(student: StudentItem | null): string {
  if (!student) {
    return ''
  }
  return student.year_group?.label || student.grade || ''
}

function resolveStudentShowName(student: StudentItem | null, apiName?: string): string {
  if (apiName) {
    return apiName
  }
  return student?.en_name || student?.ch_name || student?.cn_name || student?.name || ''
}

function changeStudent() {
  authNavigateTo(
    `/pages/grade/changestudent?formPath=${encodeURIComponent('/pages/grade/gradelist')}`
  )
}

function selectGradeItem(index: number) {
  currentGradeId.value = index
}

function openGradeDetail(item: GradeAcademicYear, index: number) {
  currentGradeId.value = index

  const student = currentStudent.value
  const admission = student?.admission_no || student?.admissonNo || ''
  if (!admission) {
    return
  }

  const academicData = JSON.stringify({
    academic_id: item.academicId,
    term_id: '',
    admission_no: admission
  })

  authNavigate({
    url: '/pages/grade/gradedetail',
    query: {
      academicData,
      type: 'Year'
    }
  })
}

async function loadGradeList() {
  const student = currentStudent.value
  const admission = admissionNo.value

  if (!student || !admission) {
    await fetchStudents().catch(() => undefined)
  }

  const activeStudent = currentStudent.value
  const activeAdmission = activeStudent?.admission_no || activeStudent?.admissonNo || ''

  if (!activeStudent || !activeAdmission) {
    gradeYearList.value = []
    studentShowName.value = ''
    gradeRestricted.value = false
    error.value = ''
    return
  }

  const studentKey = String(
    activeStudent.id || activeStudent.student_id || activeStudent.studentId || activeAdmission
  )

  loading.value = true
  error.value = ''
  gradeYearList.value = []
  gradeRestricted.value = false
  currentGradeId.value = 0
  studentShowName.value = resolveStudentShowName(activeStudent)

  try {
    const gradeLabel = getStudentGradeLabel(activeStudent)
    if (!ELIGIBLE_GRADES.includes(gradeLabel)) {
      gradeRestricted.value = true
      trackedStudentKey.value = studentKey
      uni.showToast({ title: t('grade.limited'), icon: 'none' })
      return
    }

    const query = { admission_no: activeAdmission }
    const [infoResponse, yearsResponse] = await Promise.all([
      gradeApi.studentInfo.get(query),
      gradeApi.studentYears.get(query)
    ])

    if (infoResponse.code !== 0 && yearsResponse.code !== 0) {
      throw new Error(infoResponse.message || yearsResponse.message || t('grade.loadError'))
    }

    if (infoResponse.data?.showName) {
      studentShowName.value = resolveStudentShowName(activeStudent, infoResponse.data.showName)
    }

    if (yearsResponse.code !== 0) {
      throw new Error(yearsResponse.message || t('grade.loadError'))
    }

    gradeYearList.value = yearsResponse.data
    trackedStudentKey.value = studentKey
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('grade.loadError')
  } finally {
    loading.value = false
  }
}

function resolveStudentKey(student: StudentItem | null): string {
  if (!student) {
    return ''
  }
  const admission = student.admission_no || student.admissonNo || ''
  return String(student.id || student.student_id || student.studentId || admission)
}

function syncStudentContext() {
  const student = currentStudent.value
  const studentKey = resolveStudentKey(student)
  if (!studentKey || studentKey === trackedStudentKey.value) {
    return
  }
  void loadGradeList()
}

onShow(() => {
  syncStudentContext()
})

watch(currentStudent, () => {
  syncStudentContext()
})
</script>

<style scoped lang="scss">
.grade-list-page {
  min-height: 100vh;
  background: #f6f7fb;

  &__content {
    min-height: calc(100vh - 88rpx);
  }

  &__user {
    padding: 0 40rpx 24rpx;
    background: #2a3f54;
  }

  &__user-name {
    display: flex;
    align-items: center;
    margin-bottom: 10rpx;
    font-size: 40rpx;
    font-weight: 500;
    line-height: 56rpx;
    color: #fff;
  }

  &__switch-icon {
    width: 44rpx;
    height: 44rpx;
    margin-left: 10rpx;
  }

  &__user-id {
    font-size: 28rpx;
    line-height: 40rpx;
    color: #b9c0c7;
  }

  &__list {
    padding: 40rpx 20rpx;
  }

  &__item {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 0 36rpx 60rpx;
  }

  &__item-left {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 6rpx;
    width: 30rpx;
  }

  &__item-track {
    position: relative;
    width: 100%;
    height: 100%;

    &::after {
      position: absolute;
      top: 0;
      bottom: 0;
      left: 50%;
      z-index: 1;
      width: 4rpx;
      content: '';
      background-color: rgba(211, 217, 222, 0.6);
      transform: translateX(-50%);
    }

    &--last::after {
      display: none;
    }
  }

  &__item-dot {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 50%;
    z-index: 2;
    width: 22rpx;
    height: 22rpx;
    background-color: #fff;
    border: 6rpx solid #d3d9de;
    border-radius: 50%;
    transform: translateX(-50%);

    &--active {
      border-color: #84aacb;
    }
  }

  &__item-card {
    flex: 1;
    padding: 24rpx 30rpx;
    background: #fff;
    border-radius: 12rpx;
    box-shadow: 0 0 5rpx rgba(0, 0, 0, 0.16);

    &--active {
      background: #84aacb;
      box-shadow: none;
    }
  }

  &__item-date {
    display: block;
    font-size: 24rpx;
    line-height: 40rpx;
    color: #666;

    &--active {
      color: rgba(255, 255, 255, 0.68);
    }
  }

  &__item-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
  }

  &__item-title {
    width: 85%;
    margin-right: 20rpx;
    font-size: 32rpx;
    font-weight: 500;
    line-height: 44rpx;
    color: #000;

    &--active {
      color: #fff;
    }
  }

  &__arrow {
    width: 48rpx;
    height: 48rpx;
  }
}
</style>
