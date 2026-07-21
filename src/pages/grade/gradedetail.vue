<template>
  <view class="grade-detail-page">
    <page-nav-bar title-key="nav.gradeDetailTitle" variant="light" />

    <auth-gate>
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('grade.loadError')"
        :description="error"
        @retry="loadGradeDetail" />

      <view v-else class="grade-detail-page__content">
        <view class="grade-detail-page__scale">
          <view class="grade-detail-page__scale-btn motion-pressable" @tap="openGradingScale">
            <text>{{ t('grade.gradingScale') }}</text>
            <view class="grade-detail-page__scale-link">
              <text>{{ t('grade.view') }}</text>
              <image
                class="grade-detail-page__scale-arrow"
                :src="arrowRightLineIconUrl"
                mode="widthFix" />
            </view>
          </view>
        </view>

        <view v-if="showGradeTypeTabs" class="grade-detail-page__tabs">
          <view
            class="grade-detail-page__tab"
            :class="{ 'grade-detail-page__tab--active': currentGradeType === 'Year' }"
            @tap="changeGradeType('Year')">
            {{ t('grade.yearGrade') }}
          </view>
          <view
            class="grade-detail-page__tab"
            :class="{ 'grade-detail-page__tab--active': currentGradeType === 'Semester' }"
            @tap="changeGradeType('Semester')">
            {{ t('grade.semesterGrade') }}
          </view>
        </view>

        <view v-if="gradeList.length > 0" class="grade-detail-page__list">
          <view
            v-for="(item, index) in gradeList"
            :key="`${item.gradeType}-${item.academicYearName}-${item.academicTermName}-${index}`"
            class="grade-detail-page__card">
            <view class="grade-detail-page__card-title">
              <text v-if="item.gradeTypeName" class="grade-detail-page__card-type">
                {{ item.gradeTypeName }}
              </text>
              <text>{{ item.academicYearName }} {{ item.academicTermName }}</text>
            </view>
            <view
              v-for="classItem in item.data || []"
              :key="String(classItem.classId)"
              class="grade-detail-page__row">
              <text class="grade-detail-page__row-name">
                {{ classItem.classShowName || classItem.className }}
              </text>
              <text class="grade-detail-page__row-score">
                {{
                  classItem.classGrade == null || classItem.classGrade === ''
                    ? '--'
                    : classItem.classGrade
                }}
              </text>
            </view>
          </view>
          <text class="grade-detail-page__footnote">{{ t('grade.errorGrade') }}</text>
        </view>

        <empty-state v-else :title="t('grade.noGrade')" />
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
import type { GradeDetailQuery, GradeRecordGroup, GradeViewType } from '@/types/modules/grade'
import { authNavigate } from '@/utils/auth-router'
import { getMediaUrl } from '@/utils/modules/media'
import { onLoad } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const YEAR_GRADE_TYPE = 5
// 后端 gradeType=5 为学年总评，其余为学期成绩

const { t } = useI18n()

const loading = ref(false)
const error = ref('')
const academicQuery = ref<GradeDetailQuery | null>(null)
const routeGradeType = ref<GradeViewType | ''>('')
const currentGradeType = ref<GradeViewType>('Year')
const gradeYearList = ref<GradeRecordGroup[]>([])
const gradeTermList = ref<GradeRecordGroup[]>([])

const arrowRightLineIconUrl = getMediaUrl('arrow_right_line.png')

const showGradeTypeTabs = computed(
  () => routeGradeType.value === 'Year' || routeGradeType.value === 'Semester'
)

const gradeList = computed(() =>
  currentGradeType.value === 'Year' ? gradeYearList.value : gradeTermList.value
)

function parseAcademicQuery(raw: string): GradeDetailQuery | null {
  try {
    const parsed = JSON.parse(raw) as GradeDetailQuery
    if (!parsed?.admission_no || parsed.academic_id === undefined || parsed.academic_id === '') {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

function changeGradeType(type: GradeViewType) {
  currentGradeType.value = type
}

function openGradingScale() {
  authNavigate({
    url: '/pages/grade/gradingscale'
  })
}

async function loadGradeDetail() {
  const query = academicQuery.value
  if (!query) {
    error.value = t('grade.detailInvalid')
    return
  }

  loading.value = true
  error.value = ''
  gradeYearList.value = []
  gradeTermList.value = []

  try {
    const response = await gradeApi.studentGrades.get(query)
    if (response.code !== 0) {
      throw new Error(response.message || t('grade.loadError'))
    }

    const studentGrades = response.data?.studentGrades ?? []
    gradeYearList.value = studentGrades.filter((item) => item.gradeType === YEAR_GRADE_TYPE)
    gradeTermList.value = studentGrades.filter((item) => item.gradeType !== YEAR_GRADE_TYPE)

    if (routeGradeType.value === 'Year' || routeGradeType.value === 'Semester') {
      currentGradeType.value = routeGradeType.value
    }
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('grade.loadError')
  } finally {
    loading.value = false
  }
}

onLoad((query) => {
  const academicDataRaw = typeof query?.academicData === 'string' ? query.academicData : ''
  const type = typeof query?.type === 'string' ? query.type : ''

  if (type === 'Year' || type === 'Semester') {
    routeGradeType.value = type
    currentGradeType.value = type
  }

  if (!academicDataRaw) {
    error.value = t('grade.detailInvalid')
    return
  }

  academicQuery.value = parseAcademicQuery(academicDataRaw)
  if (!academicQuery.value) {
    error.value = t('grade.detailInvalid')
    return
  }

  void loadGradeDetail()
})
</script>

<style scoped lang="scss">
.grade-detail-page {
  min-height: 100vh;
  background: #f6f7fb;

  &__content {
    min-height: calc(100vh - 88rpx);
  }

  &__scale {
    padding: 40rpx;
    background: #fff;
  }

  &__scale-btn {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 32rpx 40rpx;
    font-size: 30rpx;
    line-height: 42rpx;
    color: #2a3f54;
    background: #edf5fd;
    border-radius: 12rpx;
  }

  &__scale-link {
    display: flex;
    align-items: center;
    font-size: 30rpx;
    line-height: 42rpx;
    color: #2a3f54;
  }

  &__scale-arrow {
    width: 14rpx;
    height: 24rpx;
    margin-left: 20rpx;
  }

  &__tabs {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: #fff;
  }

  &__tab {
    position: relative;
    width: 50%;
    padding: 20rpx 20rpx 40rpx;
    font-size: 30rpx;
    line-height: 42rpx;
    color: #666;
    text-align: center;

    &--active {
      font-weight: 600;
      color: #2a3f54;

      &::before {
        position: absolute;
        right: 0;
        bottom: 0;
        left: 0;
        height: 4rpx;
        content: '';
        background-color: #2a3f54;
      }
    }
  }

  &__list {
    margin: 40rpx;
    border-radius: 12rpx;
  }

  &__card {
    padding: 40rpx;
    margin-bottom: 30rpx;
    background: #fff;
  }

  &__card-title {
    margin-bottom: 20rpx;
    font-size: 34rpx;
    font-weight: 500;
    line-height: 42rpx;
    color: #000;
  }

  &__card-type {
    display: inline-block;
    padding: 6rpx 10rpx;
    margin-right: 10rpx;
    font-size: 24rpx;
    font-weight: 400;
    line-height: 34rpx;
    color: #ecf6ff;
    background: linear-gradient(62deg, #54738d 0%, #2a3f54 100%);
    border-radius: 6rpx;
  }

  &__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 26rpx 6rpx;
    font-size: 30rpx;
    line-height: 42rpx;
    border-bottom: 1rpx solid #ececec;

    &:last-child {
      border-bottom: none;
    }
  }

  &__row-name {
    margin-right: 10rpx;
    color: #333;
  }

  &__row-score {
    color: #000;
    white-space: nowrap;
  }

  &__footnote {
    display: block;
    padding: 0 40rpx 40rpx;
    font-size: 24rpx;
    line-height: 34rpx;
    color: #333;
  }
}
</style>
