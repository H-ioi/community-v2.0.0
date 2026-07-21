<template>
  <view class="catering-page">
    <page-nav-bar title-key="nav.cateringTitle" />

    <auth-gate>
      <page-skeleton v-if="loading && dayGroups.length === 0" />

      <error-state
        v-else-if="error"
        :title="t('catering.loadError')"
        :description="error"
        @retry="refreshList" />

      <empty-state v-else-if="missingStudent" :title="t('catering.noStudent')" />

      <scroll-view
        v-else
        class="catering-page__scroll"
        scroll-y
        :show-scrollbar="false"
        @scrolltolower="loadMore">
        <image
          class="catering-page__banner motion-pressable"
          :src="weeklyMenuBannerUrl"
          mode="widthFix"
          @tap="openWeeklyMenu" />

        <view v-if="dayGroups.length > 0">
          <view v-for="group in dayGroups" :key="group.dayStr" class="catering-page__group">
            <text class="catering-page__group-date">{{ group.day }} {{ group.week }}</text>
            <view
              v-for="item in group.content"
              :key="String(item.id ?? item.createdAt)"
              class="catering-page__timeline-item">
              <image class="catering-page__timeline-icon" :src="timelineIconUrl" mode="widthFix" />
              <view class="catering-page__timeline-body">
                <text class="catering-page__timeline-time">
                  {{ formatMomentTime(item.createdAt) }}
                </text>
                <rich-text
                  class="catering-page__timeline-content"
                  :nodes="formatMomentContent(item.content)" />
                <view v-if="item.images.length > 0" class="catering-page__timeline-images">
                  <image
                    v-for="(image, index) in item.images"
                    :key="`${item.id}-${index}`"
                    class="catering-page__timeline-image"
                    :class="{
                      'catering-page__timeline-image--single': item.images.length === 1
                    }"
                    :src="image.url"
                    :mode="item.images.length === 1 ? 'widthFix' : 'aspectFill'"
                    @tap="previewImages(item.images, index)" />
                </view>
              </view>
            </view>
          </view>
        </view>

        <empty-state v-else :title="t('catering.noData')" />

        <view class="catering-page__spacer" />
      </scroll-view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { cateringApi, contentApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useStudentContext } from '@/composables/use-student-context'
import type { CateringDayGroup } from '@/types/modules/catering'
import type { SchoolMomentItem } from '@/types/modules/school'
import type { StudentItem } from '@/types/modules/user'
import { authNavigate } from '@/utils/auth-router'
import { getMediaUrl } from '@/utils/modules/media'
import { sanitizeHtml } from '@/utils/sanitize-html'
import { onReachBottom, onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const MOMENT_TYPE_FOOD = 3
const PAGE_SIZE = 10
const WEEK_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const

const { t } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const loading = ref(false)
const error = ref('')
const dayGroups = ref<CateringDayGroup[]>([])
const currentPage = ref(1)
const finished = ref(false)

const timelineIconUrl = getMediaUrl('foot_home_on.png')
const weeklyMenuBannerUrl = computed(() => getMediaUrl(t('catering.weeklyMenuBanner')))

/** 对齐旧 time_line：`created_at.substr(11, 5)`，兼容 ISO / 空格分隔 / 纯时间 */
function formatMomentTime(createdAt: string): string {
  if (!createdAt) {
    return ''
  }
  const normalized = createdAt.trim().replace('T', ' ')
  if (normalized.length >= 16) {
    return normalized.slice(11, 16)
  }
  const match = normalized.match(/\b(\d{1,2}:\d{2})\b/)
  if (match) {
    const [hours, minutes] = match[1].split(':')
    return `${hours.padStart(2, '0')}:${minutes}`
  }
  return normalized.slice(0, 5)
}

function formatMomentContent(content: string): string {
  return sanitizeHtml(content).replace(/\n/g, '<br/>')
}

function previewImages(images: SchoolMomentItem['images'], index: number) {
  const urls = images.map((image) => image.url)
  uni.previewImage({
    current: urls[index],
    urls
  })
}

const missingStudent = computed(() => !resolveStudent(currentStudent.value))

function resolveStudent(student: StudentItem | null) {
  if (!student) {
    return null
  }
  const admissionNo = student.admission_no || student.admissonNo || ''
  const externId = student.school?.extern_id || student.school?.externId || ''
  if (!admissionNo || !externId) {
    return null
  }
  return { admissionNo, externId }
}

function formatDayLabel(createdAt: string): { dayStr: string; day: string; week: string } {
  const year = createdAt.slice(0, 4)
  const month = createdAt.slice(5, 7)
  const day = createdAt.slice(8, 10)
  const dayStr = `${year}-${month}-${day}`
  const date = new Date(dayStr)
  const week = t(`boarding.weeks.${WEEK_KEYS[date.getDay()]}`)
  return {
    dayStr,
    day: `${year}${t('boarding.dyear')}${month}${t('boarding.dmonth')}${day}${t('boarding.dday')}`,
    week
  }
}

function mergeMoments(list: CateringDayGroup[], items: SchoolMomentItem[]) {
  for (const item of items) {
    const { dayStr, day, week } = formatDayLabel(item.createdAt)
    const existing = list.find((group) => group.dayStr === dayStr)
    if (!existing) {
      list.push({
        dayStr,
        day,
        week,
        content: [item]
      })
      continue
    }
    existing.content.push(item)
  }
}

async function fetchPage(reset = false) {
  let student = currentStudent.value
  if (!student) {
    await fetchStudents().catch(() => undefined)
    student = currentStudent.value
  }

  const query = resolveStudent(student)
  if (!query) {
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

  loading.value = true
  try {
    const response = await contentApi.momentList.get({
      type: MOMENT_TYPE_FOOD,
      admissionNo: query.admissionNo,
      externId: query.externId,
      current: currentPage.value,
      size: PAGE_SIZE
    })
    if (response.code !== 0) {
      throw new Error(response.message || t('catering.loadError'))
    }

    const items = response.data || []
    if (items.length < PAGE_SIZE) {
      finished.value = true
    } else {
      currentPage.value += 1
    }

    const nextGroups = reset ? [] : [...dayGroups.value]
    mergeMoments(nextGroups, items)
    dayGroups.value = nextGroups
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('catering.loadError')
  } finally {
    loading.value = false
  }
}

function refreshList() {
  void fetchPage(true)
}

function loadMore() {
  void fetchPage(false)
}

/** 对齐旧 readWeekFood：有 wechat_url 走 web-view，否则进 weeklymenu 富文本页 */
async function openWeeklyMenu() {
  let student = currentStudent.value
  if (!student) {
    await fetchStudents().catch(() => undefined)
    student = currentStudent.value
  }
  const externId = student?.school?.extern_id || student?.school?.externId || ''
  if (!externId) {
    uni.showToast({ title: t('catering.noData'), icon: 'none' })
    return
  }

  try {
    const response = await cateringApi.weeklyMenu.get(externId)
    if (response.code !== 0 || !response.data) {
      uni.showToast({ title: t('catering.noData'), icon: 'none' })
      return
    }
    const wechatUrl = String(response.data.wechat_url || '').trim()
    if (wechatUrl) {
      authNavigate({
        url: '/pages/common/web-view',
        query: { url: wechatUrl },
        requireAuth: true
      })
      return
    }
    authNavigate({
      url: '/pages/student/catering/weeklymenu',
      requireAuth: true
    })
  } catch {
    uni.showToast({ title: t('catering.loadError'), icon: 'none' })
  }
}

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.cateringTitle') })
  void fetchPage(true)
})

onReachBottom(() => {
  void fetchPage(false)
})
</script>

<style scoped lang="scss">
.catering-page {
  min-height: 100vh;
  background: #fff;

  &__scroll {
    height: calc(100vh - 88rpx);
    padding: 0 30rpx;
    box-sizing: border-box;
  }

  &__banner {
    display: block;
    width: 100%;
    margin: 20rpx 0;
  }

  &__group {
    padding: 30rpx 0;
    margin-bottom: 20rpx;
    background: #f7f7f7;
    border-radius: 10rpx;
  }

  &__group-date {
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
    width: 98rpx;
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

  &__spacer {
    height: 40rpx;
  }
}
</style>
