<template>
  <view class="activity-detail-page">
    <page-skeleton v-if="loading && !activity" />

    <error-state
      v-else-if="error && !activity"
      :title="t('activity.detailLoadError')"
      :description="error"
      @retry="loadDetail" />

    <template v-else-if="activity">
      <view class="activity-detail-page__top">
        <view class="activity-detail-page__hero">
          <image
            class="activity-detail-page__cover"
            :src="coverUrl"
            mode="aspectFill"
            :alt="displayTitle" />

          <view class="activity-detail-page__hero-nav">
            <page-nav-bar
              title=""
              variant="dark"
              :fixed="false"
              :show-back="true"
              :auto-back="false"
              @back="handleBack" />
          </view>

          <view class="activity-detail-page__hero-card">
            <view class="activity-detail-page__hero-top">
              <text class="activity-detail-page__title">{{ displayTitle }}</text>
              <text class="activity-detail-page__price">{{ displayPrice }}</text>
            </view>

            <view v-if="displayDesc" class="activity-detail-page__desc">
              <image
                class="activity-detail-page__desc-icon"
                :src="flowerIconUrl"
                mode="widthFix"
                alt="" />
              <text>{{ displayDesc }}</text>
            </view>

            <view class="activity-detail-page__divider" />
            <text class="activity-detail-page__meta">{{ displayDate }}</text>
            <text
              v-if="displayLocation"
              class="activity-detail-page__meta activity-detail-page__meta--location">
              {{ displayLocation }}
            </text>
          </view>
        </view>
      </view>

      <scroll-view
        class="activity-detail-page__content"
        scroll-y
        :class="pageEnterClass"
        :show-scrollbar="false">
        <view class="activity-detail-page__info">
          <view v-if="noticeItems.length > 0" class="activity-detail-page__section">
            <view class="activity-detail-page__section-header">
              <text class="activity-detail-page__section-title">
                {{ t('activity.instructions') }}
              </text>
              <button
                class="activity-detail-page__fold motion-pressable"
                type="button"
                @tap="isShowInstructions = !isShowInstructions">
                <text>{{ isShowInstructions ? t('activity.fold') : t('activity.unfold') }}</text>
                <text class="activity-detail-page__fold-icon">
                  {{ isShowInstructions ? '▲' : '▼' }}
                </text>
              </button>
            </view>

            <view
              class="activity-detail-page__notice"
              :class="{ 'activity-detail-page__notice--collapsed': !isShowInstructions }">
              <view
                v-for="(item, index) in noticeItems"
                :key="`${item.title}-${index}`"
                class="activity-detail-page__notice-item">
                <view class="activity-detail-page__notice-icon">•</view>
                <view class="activity-detail-page__notice-body">
                  <text class="activity-detail-page__notice-title">{{ item.title }}</text>
                  <text v-if="item.content" class="activity-detail-page__notice-text">
                    {{ item.content }}
                  </text>
                </view>
              </view>
            </view>
          </view>

          <view v-if="detailHtml" class="activity-detail-page__section">
            <text class="activity-detail-page__section-title">{{ t('activity.detailTitle') }}</text>
            <view class="activity-detail-page__detail">
              <rich-text :nodes="detailHtml" />
            </view>
          </view>

          <view class="activity-detail-page__spacer" />
        </view>
      </scroll-view>

      <view class="activity-detail-page__footer">
        <view class="activity-detail-page__footer-inner">
          <button class="activity-detail-page__home motion-pressable" type="button" @tap="goHome">
            <image
              class="activity-detail-page__home-icon"
              :src="homeIconUrl"
              mode="widthFix"
              alt="" />
            <text class="activity-detail-page__home-text">{{ t('activity.home') }}</text>
          </button>
          <button
            class="activity-detail-page__register motion-pressable"
            type="button"
            :class="{ 'activity-detail-page__register--disabled': !canRegister }"
            @tap="handleRegisterTap">
            {{ registerButtonText }}
          </button>
        </view>
      </view>
    </template>
  </view>
</template>

<script setup lang="ts">
import { onLoad, onShareAppMessage, onShareTimeline, onShow, onUnload } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import type { ActivityDetailRaw, ActivityNoticeItem } from '@/types/modules/activity'

import {
  HOME_PAGE,
  LOGIN_PAGE,
  authNavigate,
  authReLaunch,
  getCurrentPagePath
} from '@/utils/auth-router'
import { pickLocalized } from '@/utils/modules/locale-text'
import { getMediaUrl } from '@/utils/modules/media'
import { sanitizeHtml } from '@/utils/sanitize-html'
import { getToken } from '@/utils/storage'

import { activityApi } from '@/api'
import { ACTIVITY_DEFAULT_COVER } from '@/utils/modules/activity-display'

import { useAuth } from '@/composables/use-auth'
import { usePageEnter } from '@/composables/use-page-enter'
import { usePageReturn } from '@/composables/use-page-return'

import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'

function stripHtml(value?: string): string {
  if (!value) {
    return ''
  }
  return String(value)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\n\s*\n/g, '\n')
    .trim()
}

function getTimestamp(value?: string): number {
  if (!value) {
    return 0
  }
  const timestamp = new Date(String(value).replace(/-/g, '/')).getTime()
  return Number.isNaN(timestamp) ? 0 : timestamp
}

function getLocalizedMailboxField(
  item: Record<string, unknown> | undefined,
  fieldNames: string[]
): string {
  if (!item) {
    return ''
  }
  for (const key of fieldNames) {
    const value = item[key]
    if (typeof value === 'string' && value) {
      return value
    }
  }
  return ''
}

function formatTicketPrice(value: number | string | undefined, freeLabel: string): string {
  const amount = Number(value || 0)
  if (Number.isNaN(amount) || amount === 0) {
    return freeLabel
  }
  return `¥${amount.toFixed(2)}`
}

const { t, locale } = useI18n()
const { isLoggedIn } = useAuth()

const activityId = ref('')
const activity = ref<ActivityDetailRaw | null>(null)
const loading = ref(false)
const error = ref('')
const isShowInstructions = ref(false)

let loadSeq = 0

const coverUrl = computed(() => activity.value?.imageUrl || ACTIVITY_DEFAULT_COVER)
const flowerIconUrl = getMediaUrl('icon_flower.png')
const homeIconUrl = getMediaUrl('active_home.png')

const displayTitle = computed(() => {
  if (!activity.value) {
    return ''
  }
  return pickLocalized(locale.value, activity.value.activityCnName, activity.value.activityEnName)
})

const displayLocation = computed(() => {
  if (!activity.value) {
    return ''
  }
  return pickLocalized(locale.value, activity.value.addressCn, activity.value.addressEn)
})

const displayDesc = computed(() => {
  if (!activity.value) {
    return ''
  }
  return pickLocalized(locale.value, activity.value.introCn, activity.value.introEn)
})

const displayPrice = computed(() =>
  formatTicketPrice(activity.value?.ticketPrice, t('activity.priceFree'))
)

const displayDate = computed(() => {
  if (!activity.value) {
    return ''
  }
  const startRaw = String(activity.value.activityStartTime || '').replace('T', ' ')
  const endRaw = String(activity.value.activityEndTime || '').replace('T', ' ')
  const startDate = startRaw.slice(0, 10).replace(/-/g, '.')
  const endDate = endRaw.slice(0, 10).replace(/-/g, '.')
  const startTime = startRaw.slice(11, 16)
  const endTime = endRaw.slice(11, 16)
  if (endDate && endDate !== startDate) {
    return `${startDate} - ${endDate}`
  }
  if (startTime && endTime) {
    return `${startDate} ${startTime}-${endTime}`
  }
  return startDate
})

const detailHtml = computed(() => {
  if (!activity.value) {
    return ''
  }
  const raw = pickLocalized(locale.value, activity.value.detailCn, activity.value.detailEn)
  return sanitizeHtml(raw)
})

const registrationFullStatus = computed(() => {
  if (!activity.value) {
    return null
  }
  const raw = activity.value.registrationFullStatus ?? activity.value.registration_full_status
  if (raw === undefined || raw === null || raw === '') {
    return null
  }
  const numeric = Number(raw)
  return Number.isFinite(numeric) ? numeric : null
})

const isRegistrationCapacityFull = computed(() => registrationFullStatus.value === 1)

const isEnded = computed(() => {
  if (!activity.value) {
    return false
  }
  const endTimestamp = getTimestamp(
    activity.value.activityEndTime || activity.value.activityStartTime
  )
  return endTimestamp > 0 && Date.now() > endTimestamp
})

const isRegistrationNotStarted = computed(() => {
  if (!activity.value) {
    return false
  }
  const startTimestamp = getTimestamp(activity.value.registrationStartTime)
  return startTimestamp > 0 && Date.now() < startTimestamp
})

const isRegistrationOpen = computed(() => {
  if (!activity.value) {
    return false
  }
  const now = Date.now()
  const startTimestamp = getTimestamp(activity.value.registrationStartTime)
  const endTimestamp = getTimestamp(activity.value.registrationEndTime)
  const inWindow =
    (startTimestamp === 0 || now >= startTimestamp) && (endTimestamp === 0 || now <= endTimestamp)
  const registrationLimit = Number(activity.value.registrationLimit || 0)
  const registrationCount = Number(activity.value.registrationCount || 0)
  const hasQuota = registrationLimit <= 0 || registrationCount < registrationLimit
  if (isRegistrationCapacityFull.value) {
    return false
  }
  return inWindow && hasQuota
})

const canRegister = computed(
  () => Boolean(activity.value) && isRegistrationOpen.value && !isEnded.value
)

const registerButtonText = computed(() => {
  if (canRegister.value) {
    return t('activity.signUpNow')
  }
  if (isEnded.value) {
    return t('activity.eventClosed')
  }
  if (isRegistrationNotStarted.value) {
    return t('activity.registrationNotStarted')
  }
  if (isRegistrationCapacityFull.value) {
    return t('activity.registrationQuotaFull')
  }
  return t('activity.registrationClosed')
})

const noticeItems = computed<ActivityNoticeItem[]>(() => {
  if (!activity.value) {
    return []
  }
  const mailboxes = activity.value.notifyMailboxes
  if (Array.isArray(mailboxes) && mailboxes.length > 0) {
    const list = mailboxes
      .map((item) => {
        const record = item as Record<string, unknown>
        const title = pickLocalized(
          locale.value,
          getLocalizedMailboxField(record, ['cn_title', 'cn_name', 'cn_label', 'title', 'name']),
          getLocalizedMailboxField(record, ['en_title', 'en_name', 'en_label', 'title', 'name'])
        )
        const content = pickLocalized(
          locale.value,
          getLocalizedMailboxField(record, [
            'cn_content',
            'cn_desc',
            'cn_description',
            'content',
            'description'
          ]),
          getLocalizedMailboxField(record, [
            'en_content',
            'en_desc',
            'en_description',
            'content',
            'description'
          ])
        )
        return {
          title: stripHtml(title),
          content: stripHtml(content)
        }
      })
      .filter((item) => item.title || item.content)
    if (list.length > 0) {
      return list
    }
  }

  const tipsHtml = pickLocalized(locale.value, activity.value.tipsCn, activity.value.tipsEn)
  const text = stripHtml(tipsHtml)
  if (!text) {
    return []
  }
  const lines = text
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean)
  const parsed: ActivityNoticeItem[] = []
  for (let index = 0; index < lines.length; index += 2) {
    parsed.push({
      title: lines[index] || '',
      content: lines[index + 1] || ''
    })
  }
  return parsed.filter((item) => item.title || item.content)
})

async function loadDetail() {
  if (!activityId.value) {
    error.value = t('activity.detailMissingId')
    activity.value = null
    return
  }
  const seq = ++loadSeq
  loading.value = true
  error.value = ''
  try {
    const response = await activityApi.detail.get(activityId.value)
    if (seq !== loadSeq) {
      return
    }
    if (response.code !== 0 || !response.data) {
      throw new Error(response.message || t('activity.detailLoadError'))
    }
    activity.value = response.data
  } catch (loadError) {
    if (seq !== loadSeq) {
      return
    }
    activity.value = null
    error.value = loadError instanceof Error ? loadError.message : t('activity.detailLoadError')
  } finally {
    if (seq === loadSeq) {
      loading.value = false
    }
  }
}

function initialize(query?: Record<string, string | undefined>) {
  activityId.value = typeof query?.id === 'string' ? query.id : ''
  return loadDetail()
}

function goHome() {
  authReLaunch(HOME_PAGE)
}

function handleRegisterTap() {
  if (!getToken() && !isLoggedIn.value) {
    const redirect = getCurrentPagePath({ id: activityId.value })
    authNavigate({
      url: LOGIN_PAGE,
      query: redirect ? { redirect, pageFrom: 'activity_details' } : undefined
    })
    return
  }
  if (isEnded.value) {
    uni.showToast({ title: t('activity.eventHasEnded'), icon: 'none' })
    return
  }
  if (isRegistrationCapacityFull.value) {
    uni.showToast({ title: t('activity.registrationQuotaFull'), icon: 'none' })
    return
  }
  if (!isRegistrationOpen.value) {
    uni.showToast({
      title: isRegistrationNotStarted.value
        ? t('activity.registrationNotStarted')
        : t('activity.registrationHasBeenClosed'),
      icon: 'none'
    })
    return
  }
  authNavigate({
    url: '/pages/activity/order',
    query: {
      id: activityId.value,
      ticketsNum: 1
    }
  })
}

const contentReady = computed(() => Boolean(activity.value) && !loading.value)
const { pageEnterClass } = usePageEnter('slide-right', contentReady)
const { goBack: handleBack } = usePageReturn()

onLoad((query) => {
  void initialize(query as Record<string, string | undefined>)
})

onUnload(() => {
  loadSeq += 1
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.activityDetailTitle') })
})

onShareAppMessage(() => {
  if (!activity.value) {
    return {}
  }
  return {
    title: activity.value.activityEnName || activity.value.activityCnName || '',
    path: `/pages/activity/detail?id=${activity.value.id}&share=1`,
    imageUrl: activity.value.imageUrl || ''
  }
})

onShareTimeline(() => {
  if (!activity.value) {
    return {}
  }
  return {
    title: activity.value.activityEnName || activity.value.activityCnName || '',
    query: `id=${activity.value.id}&share=1`,
    imageUrl: activity.value.imageUrl || ''
  }
})
</script>

<style scoped lang="scss">
.activity-detail-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
  background: #344c65;

  &__top {
    flex-shrink: 0;
  }

  &__hero {
    position: relative;
    width: 100%;
    padding-bottom: 36rpx;
    background: #344c65;
  }

  &__cover {
    display: block;
    width: 100%;
    height: 420rpx;
  }

  &__hero-nav {
    position: absolute;
    top: 0;
    right: 0;
    left: 0;
    z-index: 10;

    :deep(.page-nav-bar__bar--dark) {
      background: transparent;
    }

    :deep(.page-nav-bar__back) {
      justify-content: center;
      align-items: center;
      width: 64rpx;
      min-width: 64rpx;
      height: 64rpx;
      padding: 0;
      margin-top: 4rpx;
      background: rgb(0 0 0 / 32%);
      border-radius: 50%;
    }
  }

  &__hero-card {
    position: relative;
    z-index: 1;
    margin: -84rpx 28rpx 0;
    padding: 24rpx 26rpx 22rpx;
    background: #2a3f54;
    border-radius: 26rpx;
    box-shadow: 0 10rpx 30rpx rgb(24 42 67 / 18%);
  }

  &__hero-top {
    display: flex;
    gap: 24rpx;
    align-items: flex-start;
    justify-content: space-between;
  }

  &__title {
    flex: 1;
    font-size: 36rpx;
    font-weight: 500;
    line-height: 50rpx;
    color: #fff;
  }

  &__price {
    flex-shrink: 0;
    padding-top: 4rpx;
    font-size: 28rpx;
    line-height: 34rpx;
    color: #d8b18e;
    text-align: right;
    white-space: nowrap;
  }

  &__desc {
    display: flex;
    align-items: flex-start;
    margin-top: 14rpx;
    font-size: 22rpx;
    line-height: 32rpx;
    color: #d7b79b;
  }

  &__desc-icon {
    flex-shrink: 0;
    width: 24rpx;
    margin-top: 4rpx;
    margin-right: 10rpx;
  }

  &__divider {
    height: 1rpx;
    margin: 16rpx 0 18rpx;
    background: rgb(255 255 255 / 12%);
  }

  &__meta {
    display: block;
    font-size: 24rpx;
    line-height: 34rpx;
    color: rgb(255 255 255 / 90%);

    &--location {
      margin-top: 6rpx;
    }
  }

  &__content {
    flex: 1;
    min-height: 0;
    background: #fff;
    border-radius: 40rpx 40rpx 0 0;
  }

  &__info {
    padding: 42rpx 28rpx 0;
  }

  &__section {
    margin-bottom: 36rpx;
  }

  &__section-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 24rpx;
  }

  &__section-title {
    display: block;
    margin-bottom: 30rpx;
    font-size: 32rpx;
    font-weight: 600;
    line-height: 44rpx;
    color: #333;
  }

  &__section-header &__section-title {
    margin-bottom: 0;
  }

  &__fold {
    display: flex;
    align-items: center;
    padding: 0;
    margin: 0;
    font-size: 24rpx;
    line-height: inherit;
    color: #ff9839;
    background: transparent;
    border: none;

    &::after {
      border: none;
    }
  }

  &__fold-icon {
    margin-left: 8rpx;
    font-size: 20rpx;
  }

  &__notice {
    background: #fff;
    border-radius: 20rpx;

    &--collapsed {
      max-height: 220rpx;
      overflow: hidden;
      mask-image: linear-gradient(to top, transparent, #000);
    }
  }

  &__notice-item {
    display: flex;
    align-items: flex-start;

    & + & {
      margin-top: 28rpx;
    }
  }

  &__notice-icon {
    flex-shrink: 0;
    width: 34rpx;
    padding-top: 4rpx;
    font-size: 28rpx;
    line-height: 1;
    color: #7f7f7f;
    text-align: center;
  }

  &__notice-body {
    flex: 1;
    min-width: 0;
  }

  &__notice-title {
    display: block;
    font-size: 28rpx;
    font-weight: 600;
    line-height: 40rpx;
    color: #3a3a3a;
  }

  &__notice-text {
    display: block;
    margin-top: 6rpx;
    font-size: 24rpx;
    line-height: 36rpx;
    color: #9b9b9b;
  }

  &__detail {
    font-size: 26rpx;
    line-height: 40rpx;
    color: #333;
  }

  &__spacer {
    height: 140rpx;
  }

  &__footer {
    flex-shrink: 0;
    padding: 14rpx 24rpx calc(env(safe-area-inset-bottom) + 14rpx);
    background: #fff;
    box-shadow: 0 -8rpx 24rpx rgb(0 0 0 / 5%);
  }

  &__footer-inner {
    display: flex;
    gap: 20rpx;
    align-items: center;
  }

  &__home {
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    align-items: center;
    width: 64rpx;
    padding: 0;
    margin: 0;
    line-height: inherit;
    background: transparent;
    border: none;

    &::after {
      border: none;
    }
  }

  &__home-icon {
    width: 40rpx;
    margin-bottom: 6rpx;
  }

  &__home-text {
    font-size: 20rpx;
    font-weight: 300;
    line-height: 28rpx;
    color: #000;
  }

  &__register {
    flex: 1;
    height: 76rpx;
    padding: 0;
    margin: 0;
    font-size: 30rpx;
    line-height: 76rpx;
    color: #fff;
    text-align: center;
    background: #2a3f54;
    border: none;
    border-radius: 38rpx;

    &::after {
      border: none;
    }

    &--disabled {
      color: #666;
      background: #ebebeb;
    }
  }
}
</style>
