<template>
  <view class="activity-checkin-page">
    <auth-gate>
      <page-nav-bar title-key="nav.activityCheckinTitle" variant="dark" />

      <page-skeleton v-if="loading" :rows="6" />

      <error-state v-else-if="error" :title="error" @retry="loadPage" />

      <view v-else-if="ticket" class="activity-checkin-page__body" :class="pageEnterClass">
        <view class="activity-checkin-page__card" :style="ticketCardBgStyle">
          <view class="activity-checkin-page__title">{{ displayTitle }}</view>
          <view class="activity-checkin-page__divider" />

          <view class="activity-checkin-page__summary">
            <view class="activity-checkin-page__summary-main">
              <text class="activity-checkin-page__meta">{{ displayDate }}</text>
              <text class="activity-checkin-page__meta activity-checkin-page__meta--location">
                {{ displayLocation }}
              </text>
              <text class="activity-checkin-page__price">{{ displayPrice }}</text>
            </view>
            <image class="activity-checkin-page__cover" :src="displayCover" mode="aspectFill" />
          </view>

          <view class="activity-checkin-page__divider" />

          <view class="activity-checkin-page__section-title">{{ t('activity.entryCode') }}</view>

          <view class="activity-checkin-page__status-wrap">
            <view v-if="statusKey === 'checkin_success'" class="activity-checkin-page__status">
              <image
                v-if="specialImage"
                class="activity-checkin-page__special-image"
                :src="specialImage"
                mode="widthFix" />
              <template v-else>
                <image
                  class="activity-checkin-page__success-icon"
                  :src="successIconUrl"
                  mode="widthFix" />
              </template>
              <text class="activity-checkin-page__status-text">{{ statusText }}</text>
            </view>
            <view
              v-else
              class="activity-checkin-page__circle"
              :class="`activity-checkin-page__circle--${statusKey}`"
              @tap="handleCheckIn">
              {{ statusText }}
            </view>
          </view>

          <view
            v-if="fromCode && (fromCode.blessing?.has || fromCode.voting?.has)"
            class="activity-checkin-page__actions">
            <view
              v-if="fromCode.blessing?.has"
              class="activity-checkin-page__action-btn"
              @tap="openBlessing">
              {{ t('activity.leaveComments') }}
            </view>
            <view
              v-if="fromCode.voting?.has"
              class="activity-checkin-page__action-btn"
              @tap="openVoting">
              {{ t('activity.programVoting') }}
            </view>
          </view>

          <view class="activity-checkin-page__divider" />
          <view class="activity-checkin-page__block-title">
            {{ t('activity.participantInfo') }}
          </view>
          <view class="activity-checkin-page__row">
            <text class="activity-checkin-page__label">{{ t('activity.intervieweeName') }}</text>
            <text class="activity-checkin-page__value">{{ firstTicket.name || '-' }}</text>
          </view>
          <view class="activity-checkin-page__row">
            <text class="activity-checkin-page__label">{{ t('activity.phoneNo') }}</text>
            <text class="activity-checkin-page__value">{{ maskPhone(firstTicket.phone) }}</text>
          </view>
          <view v-if="isAnnualMeeting" class="activity-checkin-page__row">
            <text class="activity-checkin-page__label">{{ t('activity.emailLabel') }}</text>
            <text class="activity-checkin-page__value">{{ firstTicket.email || '-' }}</text>
          </view>

          <view class="activity-checkin-page__divider" />
          <view class="activity-checkin-page__amount-row">
            <text class="activity-checkin-page__block-title">
              {{ t('activity.actualPaymentAmount', { amount: displayPaidAmount }) }}
            </text>
            <text class="activity-checkin-page__block-title">
              {{ totalPerson }}{{ t('registration.ticket') }}
            </text>
          </view>
          <view class="activity-checkin-page__row">
            <text class="activity-checkin-page__label">{{ t('activity.orderNo') }}</text>
            <text class="activity-checkin-page__value">{{ orderNo }}</text>
          </view>
          <view class="activity-checkin-page__row">
            <text class="activity-checkin-page__label">{{ t('activity.orderTime') }}</text>
            <text class="activity-checkin-page__value">{{ orderTime }}</text>
          </view>
          <view class="activity-checkin-page__row">
            <text class="activity-checkin-page__label">{{ t('activity.phoneNo') }}</text>
            <text class="activity-checkin-page__value">{{ maskPhone(loginPhone) }}</text>
          </view>
        </view>
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { onLoad, onShow, onUnload } from '@dcloudio/uni-app'
import { activityApi } from '@/api'
import { ACTIVITY_DEFAULT_COVER } from '@/utils/modules/activity-display'
import { registrationApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { usePageEnter } from '@/composables/use-page-enter'
import type {
  RegistrationDetailRaw,
  RegistrationEntranceDetail,
  ProgramFromCodeMeta
} from '@/types/modules/registration'
import { authNavigate } from '@/utils/auth-router'
import { pickLocalized } from '@/utils/modules/locale-text'
import { getMediaUrl } from '@/utils/modules/media'
import { useUserStore } from '@/stores/modules/user'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const ACTIVITY_CHECKIN_MODE = {
  SELF: 0,
  STAFF_SCAN: 1,
  NONE: 2
} as const

const REGISTRATION_STATUS = {
  CANCELLED: 'cancelled',
  ENDED: 'ended',
  CHECKIN_SUCCESS: 'checkin_success',
  NO_CHECKIN: 'no_checkin',
  CHECKIN_NOT_STARTED: 'checkin_not_started',
  CHECKIN_NOT_OPEN: 'checkin_not_open',
  CHECKIN_PENDING: 'checkin_pending'
} as const

type RegistrationStatusKey = (typeof REGISTRATION_STATUS)[keyof typeof REGISTRATION_STATUS]

type RegistrationStatusDetail = RegistrationEntranceDetail | RegistrationDetailRaw | null

function toBooleanValue(value: unknown): boolean {
  return value === true || String(value).toLowerCase() === 'true' || Number(value) === 1
}

function getActivityData(detail: RegistrationStatusDetail) {
  return detail?.activity || {}
}

function getRegisterMethod(detail: RegistrationStatusDetail): number | string | undefined {
  if (!detail) {
    return undefined
  }
  const activity = getActivityData(detail)
  return detail.registerMethod ?? activity.checkinMethod ?? activity.registerMethod
}

function getTimestamp(value?: string): number {
  if (!value) {
    return 0
  }
  const normalized = String(value).replace(/-/g, '/').replace('T', ' ')
  const timestamp = new Date(normalized).getTime()
  return Number.isNaN(timestamp) ? 0 : timestamp
}

function isActivityEnded(detail: RegistrationStatusDetail): boolean {
  const activity = getActivityData(detail)
  const statusValue = activity.activityStatus ?? activity.status
  const statusText = String(statusValue || '').toLowerCase()
  const endTime = getTimestamp(activity.activityEndTime || detail?.activityEndTime)
  return (
    Number(activity.activityStatus || 0) === 3 ||
    Number(activity.status || 0) === 4 ||
    statusText.includes('ended') ||
    statusText.includes('结束') ||
    (endTime > 0 && Date.now() > endTime)
  )
}

function isCheckedIn(detail: RegistrationStatusDetail): boolean {
  return toBooleanValue(detail?.checkin)
}

function isOrderFullyCheckedIn(detail: RegistrationStatusDetail): boolean {
  if (!detail) {
    return false
  }
  const total = Number(detail.totalPerson ?? detail.peopleCount ?? 0)
  const alreadyRaw = detail.alreadyCheckinCount
  const hasMultiProgress =
    total > 1 && alreadyRaw !== undefined && alreadyRaw !== null && String(alreadyRaw).trim() !== ''
  if (hasMultiProgress) {
    const already = Number(alreadyRaw)
    if (Number.isNaN(already)) {
      return isCheckedIn(detail)
    }
    return total > 0 && already >= total
  }
  return isCheckedIn(detail)
}

function canCheckin(detail: RegistrationStatusDetail): boolean {
  const activity = getActivityData(detail)
  const value = activity.can_checkin ?? activity.canCheckin
  return value == null ? true : toBooleanValue(value)
}

function isSelfCheckinRegistration(detail: RegistrationStatusDetail): boolean {
  if (!detail) {
    return false
  }
  const method = getRegisterMethod(detail)
  if (method === 'PARENT-SELF-CHECKIN') {
    return true
  }
  return Number(method) === ACTIVITY_CHECKIN_MODE.SELF
}

function getRegistrationStatus(
  detail: RegistrationStatusDetail,
  feedbackMeta: { isEnded?: boolean } = {}
): RegistrationStatusKey | '' {
  if (!detail) {
    return ''
  }
  if (feedbackMeta.isEnded || isActivityEnded(detail)) {
    return REGISTRATION_STATUS.ENDED
  }
  if (isOrderFullyCheckedIn(detail)) {
    return REGISTRATION_STATUS.CHECKIN_SUCCESS
  }
  if (Number(getRegisterMethod(detail)) === ACTIVITY_CHECKIN_MODE.NONE) {
    return REGISTRATION_STATUS.NO_CHECKIN
  }
  if (!canCheckin(detail)) {
    // 对齐旧 getStatus：can_checkin=false 一律「未到签到时间」灰态，不可点
    return REGISTRATION_STATUS.CHECKIN_NOT_STARTED
  }
  return REGISTRATION_STATUS.CHECKIN_PENDING
}

const ticketBgUrl = getMediaUrl('ticket_bg.png')
const ticketCardBgStyle = { backgroundImage: `url(${ticketBgUrl})` }
const successIconUrl = getMediaUrl('right-icon.png')

const { t, locale } = useI18n()
const userStore = useUserStore()

const activityId = ref('')
const ticket = ref<RegistrationDetailRaw | null>(null)
const fromCode = ref<ProgramFromCodeMeta | null>(null)
const specialImage = ref('')
const loading = ref(true)
const error = ref('')
const checkinLock = ref(false)

let loadSeq = 0

const contentReady = computed(() => !loading.value && Boolean(ticket.value))
const { pageEnterClass } = usePageEnter('slide-right', contentReady)

const firstTicket = computed(() => ticket.value?.firstTicket || {})
const loginPhone = computed(() => userStore.profile?.phone_number || userStore.profile?.phone || '')

const isAnnualMeeting = computed(() => {
  const activity = ticket.value?.activity
  if (!activity) {
    return false
  }
  const nested = activity.is_annual_meeting
  if (nested && typeof nested === 'object' && 'type' in nested) {
    return (nested as { type?: number }).type === 0
  }
  return (
    activity.isAnnualMeeting === true ||
    Number(activity.isAnnualMeeting) === 1 ||
    activity.is_annual_meeting === true ||
    Number(activity.is_annual_meeting) === 1
  )
})

const statusKey = computed(() => {
  const status = getRegistrationStatus(ticket.value)
  if (status === REGISTRATION_STATUS.ENDED) {
    return 'ended'
  }
  if (status === REGISTRATION_STATUS.CHECKIN_NOT_STARTED) {
    return 'not_started'
  }
  if (status === REGISTRATION_STATUS.CHECKIN_SUCCESS) {
    return 'checkin_success'
  }
  return 'pending'
})

const statusText = computed(() => {
  if (statusKey.value === 'ended') {
    return t('activity.checkinEnded')
  }
  if (statusKey.value === 'not_started') {
    return t('activity.checkinNotStarted')
  }
  if (statusKey.value === 'checkin_success') {
    return t('activity.checkinSuccess')
  }
  return t('activity.checkinClick')
})

const displayTitle = computed(() => {
  const activity = ticket.value?.activity
  if (!activity) {
    return ''
  }
  return pickLocalized(locale.value, activity.activityCnName, activity.activityEnName)
})

const displayLocation = computed(() => {
  const activity = ticket.value?.activity
  if (!activity) {
    return ''
  }
  return pickLocalized(locale.value, activity.addressCn, activity.addressEn)
})

const displayDate = computed(() => {
  const activity = ticket.value?.activity
  if (!activity) {
    return ''
  }
  const start = String(activity.activityStartTime || '')
    .replace('T', ' ')
    .slice(0, 16)
  const end = String(activity.activityEndTime || '')
    .replace('T', ' ')
    .slice(11, 16)
  return `${start} - ${end}`.trim()
})

const displayCover = computed(
  () => ticket.value?.activity?.imageUrl || ACTIVITY_DEFAULT_COVER
)

const unitPrice = computed(() => Number(ticket.value?.activity?.ticketPrice || 0))

const displayPrice = computed(() => {
  if (unitPrice.value === 0) {
    return t('activity.priceFree')
  }
  return `¥${unitPrice.value}${t('activity.perTicket')}`
})

const totalPerson = computed(() =>
  Number(ticket.value?.totalPerson ?? ticket.value?.peopleCount ?? 0)
)

const displayPaidAmount = computed(() => {
  const paid = Number(ticket.value?.paidAmount || totalPerson.value * unitPrice.value || 0)
  if (paid === 0) {
    return t('activity.priceFree')
  }
  return `¥${paid.toFixed(2)}${t('activity.rmb')}`
})

const orderNo = computed(() => ticket.value?.orderNo || firstTicket.value.orderNo || '-')

const orderTime = computed(() =>
  String(ticket.value?.registerTime || '')
    .replace('T', ' ')
    .slice(0, 19)
)

function maskPhone(value?: string): string {
  if (!value) {
    return '-'
  }
  const text = String(value)
  if (text.length < 7) {
    return text
  }
  return `${text.slice(0, 4)}****${text.slice(-3)}`
}

async function loadSpecialAnswer(parentId: string | number, seq: number) {
  const response = await activityApi.specialAnswer.get({
    parent_id: parentId,
    activity_id: activityId.value
  })
  if (seq !== loadSeq) {
    return
  }
  if (response.code === 0 && Array.isArray(response.data) && response.data[0]?.special_image) {
    specialImage.value = response.data[0].special_image
  }
}

async function loadPage() {
  if (!activityId.value) {
    error.value = t('activity.checkinMissingId')
    loading.value = false
    return
  }

  const seq = ++loadSeq
  loading.value = true
  error.value = ''
  try {
    const parentId = userStore.profile?.id
    if (!parentId) {
      throw new Error(t('publicGate.authRequiredTitle'))
    }

    const detailResponse = await registrationApi.findEntranceByActivity.get(
      activityId.value,
      parentId
    )
    if (seq !== loadSeq) {
      return
    }
    if (detailResponse.code !== 0 || !detailResponse.data) {
      // 未查到报名入口时回退拉活动详情；活动不存在则提示已结束并回活动列表，否则带 id 跳转校园活动页
      const activityResponse = await activityApi.detail.get(activityId.value)
      if (seq !== loadSeq) {
        return
      }
      if (!activityResponse.data) {
        uni.showModal({
          title: t('activity.checkinEnded'),
          showCancel: false,
          success: () => {
            uni.reLaunch({ url: '/pages/campus-activities/index' })
          }
        })
        return
      }
      uni.reLaunch({
        url: `/pages/campus-activities/index?id=${activityId.value}`
      })
      return
    }

    if (!isSelfCheckinRegistration(detailResponse.data)) {
      // 非自助签到（checkinMethod≠0）不在本页处理，提示不支持并回首页
      uni.showModal({
        title: t('activity.checkinUnsupported'),
        showCancel: false,
        success: () => {
          uni.reLaunch({ url: '/pages/home/index' })
        }
      })
      return
    }

    ticket.value = detailResponse.data
    const [codeResponse] = await Promise.all([
      activityApi.programFromCode.get(activityId.value),
      loadSpecialAnswer(parentId, seq)
    ])
    if (seq !== loadSeq) {
      return
    }
    fromCode.value = codeResponse.code === 0 ? codeResponse.data : null
  } catch (loadError) {
    if (seq !== loadSeq) {
      return
    }
    error.value = loadError instanceof Error ? loadError.message : t('activity.detailLoadError')
  } finally {
    if (seq === loadSeq) {
      loading.value = false
    }
  }
}

async function handleCheckIn() {
  if (statusKey.value !== 'pending' || checkinLock.value || !ticket.value) {
    return
  }
  const ticketId = firstTicket.value.ticketId
  const parentId = userStore.profile?.id
  if (!ticketId || !parentId) {
    return
  }

  checkinLock.value = true
  uni.showLoading({ title: t('activity.orderSubmitting'), mask: true })
  try {
    const response = await activityApi.selfCheckin.post({
      ticket_id: ticketId,
      parent_id: parentId
    })
    if (response.code !== 0) {
      throw new Error(response.message || t('activity.orderFailed'))
    }
    const tips =
      isAnnualMeeting.value && response.data
        ? locale.value === 'zh-CN'
          ? response.data.cnTips
          : response.data.enTips || response.data.cnTips
        : ''
    uni.showModal({
      title: tips || t('activity.checkinSuccess'),
      showCancel: false,
      success: () => {
        uni.reLaunch({
          url: `/pages/mine-sub/my-registration?activity_id=${activityId.value}`
        })
      }
    })
  } catch (checkinError) {
    checkinLock.value = false
    uni.showToast({
      title: checkinError instanceof Error ? checkinError.message : t('activity.orderFailed'),
      icon: 'none'
    })
  } finally {
    uni.hideLoading()
  }
}

async function refreshFromCode() {
  const response = await activityApi.programFromCode.get(activityId.value)
  fromCode.value = response.code === 0 ? response.data : null
  return fromCode.value
}

async function openBlessing() {
  uni.showLoading({ mask: true })
  const meta = await refreshFromCode()
  uni.hideLoading()
  if (!meta?.blessing?.has) {
    uni.showToast({ title: t('activity.projectCancelled'), icon: 'none' })
    return
  }
  authNavigate({
    url: '/pages/activity/leave-comments',
    query: {
      ticket_id: firstTicket.value.ticketId,
      program_id: meta.blessing.id
    }
  })
}

async function openVoting() {
  uni.showLoading({ mask: true })
  const meta = await refreshFromCode()
  uni.hideLoading()
  if (!meta?.voting?.has) {
    uni.showToast({ title: t('activity.projectCancelled'), icon: 'none' })
    return
  }
  authNavigate({
    url: '/pages/activity/program-voting',
    query: {
      activity_id: activityId.value,
      ticket_id: firstTicket.value.ticketId,
      program_id: meta.voting.id
    }
  })
}

onLoad((query) => {
  activityId.value = typeof query?.id === 'string' ? query.id : ''
  void loadPage()
})

onUnload(() => {
  loadSeq += 1
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.activityCheckinTitle') })
})
</script>

<style scoped lang="scss">
page {
  background: #2a3f54;
}

.activity-checkin-page {
  min-height: 100vh;
  background: #2a3f54;

  &__body {
    padding: 24rpx;
  }

  &__card {
    padding: 28rpx;
    background: #fff;
    border-radius: 20rpx;
    background-repeat: repeat-y;
    background-size: 100% auto;
  }

  &__title {
    font-size: 36rpx;
    font-weight: 600;
    line-height: 48rpx;
    color: #1f1f1f;
  }

  &__divider {
    height: 2rpx;
    margin: 24rpx 0;
    background: #eceff3;
  }

  &__summary {
    display: flex;
    gap: 20rpx;
    align-items: flex-start;
  }

  &__summary-main {
    flex: 1;
    min-width: 0;
  }

  &__meta {
    display: block;
    font-size: 24rpx;
    line-height: 34rpx;
    color: #666;

    &--location {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  &__price {
    display: block;
    margin-top: 16rpx;
    font-size: 28rpx;
    font-weight: 600;
    color: #666;
  }

  &__cover {
    flex-shrink: 0;
    width: 180rpx;
    height: 136rpx;
    border-radius: 12rpx;
    background: #f0f0f0;
  }

  &__section-title {
    margin-bottom: 20rpx;
    font-size: 34rpx;
    font-weight: 600;
    color: #1f1f1f;
    text-align: center;
  }

  &__status-wrap {
    display: flex;
    justify-content: center;
    padding: 12rpx 0 28rpx;
  }

  &__status {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 320rpx;
    min-height: 320rpx;
    color: #fff;
    background: #9cd1a0;
    border-radius: 50%;
  }

  &__success-icon {
    width: 40%;
    margin-top: 40rpx;
  }

  &__special-image {
    width: 70%;
  }

  &__status-text {
    margin-top: 12rpx;
    font-size: 30rpx;
    line-height: 42rpx;
    color: #999;
    text-align: center;
  }

  &__circle {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 320rpx;
    height: 320rpx;
    font-size: 32rpx;
    color: #fff;
    text-align: center;
    border-radius: 50%;

    &--pending {
      background: #9cd1a0;
    }

    &--not_started {
      line-height: 320rpx;
      background: #bcc2cc;
    }

    &--ended {
      line-height: 320rpx;
      background: #d6d6d6;
    }
  }

  &__actions {
    display: flex;
    gap: 20rpx;
    justify-content: center;
    margin-bottom: 8rpx;
  }

  &__action-btn {
    flex: 1;
    max-width: 45%;
    height: 72rpx;
    font-size: 28rpx;
    line-height: 72rpx;
    color: #355272;
    text-align: center;
    border: 2rpx solid #8fa1b3;
    border-radius: 36rpx;
  }

  &__block-title {
    margin-bottom: 12rpx;
    font-size: 32rpx;
    font-weight: 600;
    color: #1f1f1f;
  }

  &__amount-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12rpx;
  }

  &__row {
    display: flex;
    gap: 16rpx;
    align-items: flex-start;
    justify-content: space-between;
    margin-top: 16rpx;
  }

  &__label {
    flex-shrink: 0;
    font-size: 28rpx;
    color: #999;
  }

  &__value {
    flex: 1;
    font-size: 28rpx;
    color: #1f1f1f;
    text-align: right;
    word-break: break-all;
  }
}
</style>
