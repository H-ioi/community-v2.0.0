<template>
  <view class="clinic-page">
    <page-nav-bar title-key="nav.clinicTitle" variant="dark" />

    <auth-gate>
      <page-skeleton v-if="loading && dayGroups.length === 0" />

      <error-state
        v-else-if="error && dayGroups.length === 0"
        :title="t('clinic.loadError')"
        :description="error"
        @retry="refreshClinicList" />

      <view v-else class="clinic-page__body">
        <view class="clinic-page__infocard">
          <view class="clinic-page__rules-row motion-pressable" @tap="openMedicalRules">
            <text class="clinic-page__rules-tag">{{ t('clinic.healthRules') }}</text>
            <text class="clinic-page__school-name">{{ schoolName }}</text>
            <view class="clinic-page__rules-arrow">
              <text class="clinic-page__rules-arrow-icon">›</text>
            </view>
          </view>
          <view class="clinic-page__student-row">
            <text class="clinic-page__student-name">{{ studentName }}</text>
            <view class="clinic-page__baseinfo-btn motion-pressable" @tap="openStudentBaseInfo">
              {{ t('clinic.healthBaseInfo') }}
            </view>
          </view>
        </view>

        <view class="clinic-page__timeline-wrap">
          <view v-if="dayGroups.length > 0" class="clinic-page__timeline-list">
            <view v-for="group in dayGroups" :key="group.dayStr" class="clinic-page__day-card">
              <text class="clinic-page__day-title">{{ group.day }} {{ group.week }}</text>
              <view
                v-for="item in group.content"
                :key="String(item.id)"
                class="clinic-page__timeline-item">
                <image class="clinic-page__timeline-icon" :src="timelineIconUrl" mode="widthFix" />
                <view class="clinic-page__timeline-body">
                  <text class="clinic-page__timeline-time">
                    {{ formatMomentTime(item.createdAt) }}
                  </text>
                  <rich-text
                    class="clinic-page__timeline-content"
                    :nodes="formatMomentContent(item.content)" />
                  <view v-if="item.images.length > 0" class="clinic-page__timeline-images">
                    <image
                      v-for="(image, index) in item.images"
                      :key="`${item.id}-${index}`"
                      class="clinic-page__timeline-image"
                      :class="{
                        'clinic-page__timeline-image--single': item.images.length === 1
                      }"
                      :src="image.url"
                      :mode="item.images.length === 1 ? 'widthFix' : 'aspectFill'"
                      @tap="previewImages(item.images, index)" />
                  </view>
                </view>
              </view>
            </view>
          </view>

          <view v-else class="clinic-page__empty">
            <image class="clinic-page__empty-image" :src="emptyListImageUrl" mode="widthFix" />
            <text class="clinic-page__empty-text">{{ t('clinic.noData') }}</text>
          </view>
        </view>
      </view>

      <view class="clinic-page__report-fab motion-pressable" @tap="openHealthReport">
        <image class="clinic-page__report-image" :src="healthReportImageUrl" mode="widthFix" />
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { clinicApi } from '@/api'
import { contentApi } from '@/api'
import { userApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useAuth } from '@/composables/use-auth'
import { useStudentContext } from '@/composables/use-student-context'
import { useUserStore } from '@/stores/modules/user'
import type { ClinicDayGroup } from '@/types/modules/clinic'
import type { SchoolMomentItem } from '@/types/modules/school'
import type { StudentItem } from '@/types/modules/user'
import { getMediaUrl } from '@/utils/modules/media'
import { sanitizeHtml } from '@/utils/sanitize-html'
import { authNavigate } from '@/utils/auth-router'
import { onReachBottom, onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const MEDICAL_MOMENT_TYPE = 1
const PAGE_SIZE = 20

const { t, tm, locale } = useI18n()
const { restoreSession } = useAuth()
const { currentStudent, fetchStudents } = useStudentContext()
const userStore = useUserStore()

const loading = ref(false)
const loadingMore = ref(false)
const error = ref('')
const dayGroups = ref<ClinicDayGroup[]>([])
const currentPage = ref(1)
const finished = ref(false)

const timelineIconUrl = getMediaUrl('foot_home_on.png')
const emptyListImageUrl = getMediaUrl('null_list.png')

const healthReportImageUrl = computed(() =>
  locale.value === 'zh-CN' ? getMediaUrl('healthReport_ch.png') : getMediaUrl('healthReport_en.png')
)

const studentName = computed(() => pickStudentName(currentStudent.value))
const schoolName = computed(() => pickSchoolName(locale.value, currentStudent.value))

function pickStudentName(student: StudentItem | null): string {
  if (!student) {
    return ''
  }
  return student.en_name || student.cn_name || student.ch_name || student.name || ''
}

function pickSchoolName(currentLocale: string, student: StudentItem | null): string {
  const school = student?.school
  if (!school) {
    return ''
  }
  if (currentLocale === 'zh-CN') {
    return school.cn_name || school.en_name || school.name || ''
  }
  return school.en_name || school.cn_name || school.name || ''
}

function formatMomentTime(createdAt: string): string {
  if (!createdAt) {
    return ''
  }
  const normalized = createdAt.replace('T', ' ')
  return normalized.length >= 16 ? normalized.slice(11, 16) : normalized.slice(0, 5)
}

function formatMomentContent(content: string): string {
  return sanitizeHtml(content).replace(/\n/g, '<br/>')
}

const weekLabels = computed((): string[] => {
  const labels = tm('clinic.weekLabels') as unknown
  if (!labels || typeof labels !== 'object' || Array.isArray(labels)) {
    return []
  }
  const map = labels as Record<string, string>
  return Array.from({ length: 7 }, (_, index) => map[String(index)] ?? '')
})

function formatDayLabel(dayStr: string): { day: string; week: string } {
  const [year = '', month = '', day = ''] = dayStr.split('-')
  const date = new Date(dayStr)
  const weekIndex = Number.isNaN(date.getTime()) ? 0 : date.getDay()
  return {
    day: `${year}${t('clinic.dateYear')}${month}${t('clinic.dateMonth')}${day}${t('clinic.dateDay')}`,
    week: weekLabels.value[weekIndex] || ''
  }
}

function mergeMomentsIntoDayGroups(
  groups: ClinicDayGroup[],
  moments: SchoolMomentItem[]
): ClinicDayGroup[] {
  const nextGroups = [...groups]
  for (const moment of moments) {
    const createdAt = moment.createdAt || ''
    const dayStr = createdAt.length >= 10 ? createdAt.slice(0, 10) : ''
    if (!dayStr) {
      continue
    }
    const existing = nextGroups.find((group) => group.dayStr === dayStr)
    if (!existing) {
      const labels = formatDayLabel(dayStr)
      nextGroups.push({
        dayStr,
        day: labels.day,
        week: labels.week,
        content: [moment]
      })
      continue
    }
    existing.content.push(moment)
  }
  return nextGroups
}

async function ensureMasterAccount(): Promise<boolean> {
  const phone = userStore.profile?.phone || userStore.profile?.phone_number || ''
  if (!phone) {
    uni.showToast({ title: t('clinic.masterOnly'), icon: 'none' })
    return false
  }
  uni.showLoading({ title: '', mask: true })
  try {
    const response = await userApi.isMaster.get(phone)
    if (response.data === true) {
      return true
    }
    uni.showToast({ title: t('clinic.masterOnly'), icon: 'none' })
    return false
  } finally {
    uni.hideLoading()
  }
}

async function loadClinicList(reset = false) {
  const student = currentStudent.value
  if (!student) {
    dayGroups.value = []
    return
  }

  if (reset) {
    currentPage.value = 1
    finished.value = false
    dayGroups.value = []
    error.value = ''
  }
  if (finished.value) {
    return
  }

  const isFirstPage = currentPage.value === 1
  if (isFirstPage) {
    loading.value = true
  } else {
    loadingMore.value = true
  }

  try {
    const response = await contentApi.momentList.get({
      type: MEDICAL_MOMENT_TYPE,
      admissionNo: student.admission_no || student.admissonNo,
      externId: student.school?.extern_id,
      current: currentPage.value,
      size: PAGE_SIZE
    })
    if (response.code !== 0) {
      throw new Error(response.message || t('clinic.loadError'))
    }
    const list = response.data || []
    dayGroups.value = mergeMomentsIntoDayGroups(dayGroups.value, list)
    if (list.length < PAGE_SIZE) {
      finished.value = true
    } else {
      currentPage.value += 1
    }
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('clinic.loadError')
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

function refreshClinicList() {
  return loadClinicList(true)
}

function openMedicalRules() {
  authNavigate({ url: '/pages/student/medical/list', requireAuth: true })
}

async function openStudentBaseInfo() {
  if (!(await ensureMasterAccount())) {
    return
  }
  authNavigate({ url: '/pages/student/clinic/base/info' })
}

async function openHealthReport() {
  if (!(await ensureMasterAccount())) {
    return
  }
  authNavigate({ url: '/pages/student/clinic/report/type/index' })
}

function previewImages(images: SchoolMomentItem['images'], index: number) {
  const urls = images.map((image) => image.url)
  uni.previewImage({
    current: urls[index],
    urls
  })
}

onShow(async () => {
  await restoreSession().catch(() => undefined)
  await fetchStudents().catch(() => undefined)
  const student = currentStudent.value
  if (!student) {
    dayGroups.value = []
    return
  }
  await clinicApi.healthInfo
    .get(student.admission_no || student.admissonNo || '')
    .catch(() => undefined)
  await refreshClinicList()
})

onReachBottom(() => {
  if (!loading.value && !loadingMore.value) {
    loadClinicList()
  }
})
</script>

<style scoped lang="scss">
.clinic-page {
  min-height: 100vh;
  background: #fff;

  &__body {
    padding-bottom: 180rpx;
  }

  &__infocard {
    box-sizing: border-box;
    padding: 30rpx 20rpx;
    background: #2a3f54;
  }

  &__rules-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 40rpx;
    padding: 12rpx;
    background: #edf5fd;
    border-radius: 12rpx;
  }

  &__rules-tag {
    flex-shrink: 0;
    padding: 12rpx 30rpx 18rpx 20rpx;
    font-size: 26rpx;
    color: #ecf6ff;
    white-space: nowrap;
    background: linear-gradient(62deg, #54738d 0%, #2a3f54 100%);
    border-radius: 60rpx 20rpx 100rpx 60rpx;
  }

  &__school-name {
    flex: 1;
    padding: 0 10rpx;
    overflow: hidden;
    font-size: 30rpx;
    color: #2a3f54;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__rules-arrow {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 46rpx;
    height: 46rpx;
    background: linear-gradient(62deg, #54738d 0%, #2a3f54 100%);
    border-radius: 50%;
  }

  &__rules-arrow-icon {
    font-size: 28rpx;
    line-height: 1;
    color: #fff;
  }

  &__student-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    color: #fff;
  }

  &__student-name {
    font-size: 40rpx;
    font-weight: 500;
  }

  &__baseinfo-btn {
    padding: 10rpx 16rpx;
    font-size: 30rpx;
    border: 1px solid #fff;
    border-radius: 50rpx;
  }

  &__timeline-wrap {
    padding: 0 20rpx;
  }

  &__day-card {
    padding: 30rpx 0;
    margin-top: 30rpx;
    background: #f7f7f7;
    border-radius: 10rpx;
  }

  &__day-title {
    display: block;
    margin: 0 20rpx 20rpx;
    font-size: 28rpx;
    color: #666;
  }

  &__timeline-item {
    display: flex;
    align-items: flex-start;
    margin: 0 20rpx 20rpx;
  }

  &__timeline-icon {
    flex-shrink: 0;
    width: 48rpx;
    margin-right: 16rpx;
  }

  &__timeline-body {
    flex: 1;
    min-width: 0;
  }

  &__timeline-time {
    font-size: 36rpx;
    color: #333;
  }

  &__timeline-content {
    display: block;
    margin: 10rpx 0 20rpx;
    font-size: 32rpx;
    line-height: 1.5;
    color: #333;
  }

  &__timeline-images {
    display: flex;
    flex-wrap: wrap;
    gap: 10rpx;
  }

  &__timeline-image {
    width: 150rpx;
    height: 150rpx;
    border-radius: 20rpx;

    &--single {
      width: 60%;
      height: auto;
    }
  }

  &__empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 60rpx 0;
  }

  &__empty-image {
    width: 320rpx;
  }

  &__empty-text {
    margin-top: 20rpx;
    font-size: 28rpx;
    color: #999;
  }

  &__report-fab {
    position: fixed;
    right: 4%;
    bottom: 10%;
    z-index: 10;
  }

  &__report-image {
    width: 150rpx;
    filter: drop-shadow(0 2rpx 20rpx #ecf6ff);
  }
}
</style>
