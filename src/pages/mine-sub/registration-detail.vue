<template>
  <view class="registration-detail-page">
    <auth-gate class="registration-detail-page__gate">
      <view class="registration-detail-page__top">
        <page-nav-bar
          title-key="nav.registrationDetailTitle"
          variant="dark"
          :fixed="false"
          :auto-back="false"
          @back="registrationContext.handleBack" />

        <registration-detail-hero />
      </view>

      <view v-if="registrationContext.loading" class="registration-detail-page__scroll">
        <view class="registration-detail-page__sheet registration-detail-page__sheet--loading">
          <page-skeleton :rows="6" />
        </view>
      </view>

      <error-state
        v-else-if="registrationContext.error && !registrationContext.detail"
        class="registration-detail-page__empty"
        :title="t('registration.detailLoadError')"
        :description="registrationContext.error"
        @retry="registrationContext.loadDetail" />

      <scroll-view
        v-else-if="registrationContext.detail"
        class="registration-detail-page__scroll"
        scroll-y
        :class="registrationContext.pageEnterClass"
        :show-scrollbar="false">
        <view class="registration-detail-page__sheet">
          <view class="registration-detail-page__tabs">
            <view
              class="registration-detail-page__tab"
              :class="{
                'registration-detail-page__tab--active':
                  registrationContext.activeTab === registrationContext.REGISTRATION_TAB.CHECKIN
              }"
              @tap="registrationContext.switchTab(registrationContext.REGISTRATION_TAB.CHECKIN)">
              {{ registrationContext.checkinTabLabel }}
            </view>
            <view
              v-if="registrationContext.shouldShowLotteryTab"
              class="registration-detail-page__tab"
              :class="{
                'registration-detail-page__tab--active':
                  registrationContext.activeTab === registrationContext.REGISTRATION_TAB.LOTTERY
              }"
              @tap="registrationContext.switchTab(registrationContext.REGISTRATION_TAB.LOTTERY)">
              {{ registrationContext.lotteryTabLabel }}
            </view>
          </view>

          <view class="registration-detail-page__tab-body">
            <registration-checkin-panel
              v-if="
                registrationContext.activeTab === registrationContext.REGISTRATION_TAB.CHECKIN
              " />
            <registration-lottery-panel
              v-else-if="
                registrationContext.activeTab === registrationContext.REGISTRATION_TAB.LOTTERY
              " />
          </view>

          <registration-participant-info />

          <view class="registration-detail-page__bottom" />
        </view>
      </scroll-view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { activityApi, registrationApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { usePageEnter } from '@/composables/use-page-enter'
import RegistrationCheckinPanel from '@/pages/mine-sub/components/registration-checkin-panel.vue'
import RegistrationDetailHero from '@/pages/mine-sub/components/registration-detail-hero.vue'
import RegistrationLotteryPanel from '@/pages/mine-sub/components/registration-lottery-panel.vue'
import RegistrationParticipantInfo from '@/pages/mine-sub/components/registration-participant-info.vue'
import { useUserStore } from '@/stores/modules/user'
import type { ActivityFeedbackCheckResult } from '@/types/modules/activity'
import {
  REGISTRATION_TAB,
  type ProgramFromCodeMeta,
  type RegistrationDetailRaw,
  type RegistrationDisplayStatus,
  type RegistrationLotteryCode,
  type RegistrationTab
} from '@/types/modules/registration'
import { authNavigate, authNavigateBack } from '@/utils/auth-router'
import { ACTIVITY_DEFAULT_COVER } from '@/utils/modules/activity-display'
import { getMediaUrl } from '@/utils/modules/media'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { computed, provide, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'

declare function getCurrentPages(): Array<{ route?: string }>

const successIconUrl = getMediaUrl('right-icon.png')

function pickLocalized(locale: string, cnValue?: string, enValue?: string): string {
  if (locale === 'zh-CN') {
    return cnValue || enValue || ''
  }
  return enValue || cnValue || ''
}

function maskPhone(phone?: string): string {
  if (!phone) {
    return '-'
  }
  const value = String(phone)
  if (value.length < 7) {
    return value
  }
  return `${value.slice(0, 4)}****${value.slice(-3)}`
}

function toTimestamp(value?: string): number {
  if (!value) {
    return 0
  }
  const timestamp = new Date(String(value).replace(/-/g, '/').replace('T', ' ')).getTime()
  return Number.isNaN(timestamp) ? 0 : timestamp
}

function isTruthyFlag(value: unknown): boolean {
  return value === true || String(value).toLowerCase() === 'true' || Number(value) === 1
}

function formatDateRange(activity?: RegistrationDetailRaw['activity']): string {
  if (!activity) {
    return ''
  }
  const startRaw = String(activity.activityStartTime || '').replace('T', ' ')
  const endRaw = String(activity.activityEndTime || '').replace('T', ' ')
  const startDate = startRaw.slice(0, 10)
  const endDate = endRaw.slice(0, 10)
  const startTime = startRaw.slice(11, 16)
  const endTime = endRaw.slice(11, 16)
  if (endDate && endDate !== startDate) {
    return `${startDate} ${startTime} - ${endDate} ${endTime}`.trim()
  }
  return `${startDate} ${startTime} - ${endTime}`.trim()
}

function formatOrderTime(value?: string): string {
  if (!value) {
    return ''
  }
  return String(value).replace('T', ' ').slice(0, 19)
}

function formatAmount(value: number, freeLabel: string): string {
  if (Number.isNaN(value) || value === 0) {
    return freeLabel
  }
  return `楼${value.toFixed(2)}`
}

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

function getActivityData(detail: RegistrationDetailRaw | null) {
  return detail?.activity || {}
}

function getRegisterMethod(detail: RegistrationDetailRaw | null): number | string | undefined {
  if (!detail) {
    return undefined
  }
  const activity = getActivityData(detail)
  return (
    detail.registerMethod ??
    activity.registerMethod ??
    activity.checkinMethod ??
    (activity as { registerMethodRaw?: number }).registerMethodRaw
  )
}

function canCheckin(detail: RegistrationDetailRaw | null): boolean {
  const activity = getActivityData(detail)
  const value = activity.can_checkin ?? activity.canCheckin
  return value == null ? true : isTruthyFlag(value)
}

function isSelfCheckinRegistration(detail: RegistrationDetailRaw | null): boolean {
  if (!detail) {
    return false
  }
  const method = getRegisterMethod(detail)
  if (method === 'PARENT-SELF-CHECKIN') {
    return true
  }
  return Number(method) === ACTIVITY_CHECKIN_MODE.SELF
}

function isActivityEndedDetail(detail: RegistrationDetailRaw | null): boolean {
  if (!detail) {
    return false
  }
  if (detail.isEnded) {
    return true
  }
  const activity = getActivityData(detail)
  const statusValue = detail.activityStatus ?? activity.activityStatus ?? activity.status
  const statusText = String(statusValue || '').toLowerCase()
  const endTimestamp = toTimestamp(activity.activityEndTime || detail.activityEndTime)
  return (
    Number(activity.activityStatus || 0) === 3 ||
    Number(activity.status || 0) === 4 ||
    statusText.includes('ended') ||
    statusText.includes('结束') ||
    (endTimestamp > 0 && Date.now() > endTimestamp)
  )
}

function isBeforeActivityStart(detail: RegistrationDetailRaw | null): boolean {
  const activity = getActivityData(detail)
  const startTimestamp = toTimestamp(activity.activityStartTime || detail?.activityStartTime)
  return startTimestamp > 0 && Date.now() < startTimestamp
}

function isCheckedInDetail(detail: RegistrationDetailRaw | null): boolean {
  if (!detail) {
    return false
  }
  return isTruthyFlag(detail.checkin) || isTruthyFlag(detail.firstTicket?.checkin)
}

function isOrderFullyCheckedInDetail(detail: RegistrationDetailRaw | null): boolean {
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
      return isCheckedInDetail(detail)
    }
    return total > 0 && already >= total
  }
  return isCheckedInDetail(detail)
}

function getRegistrationStatus(
  detail: RegistrationDetailRaw | null,
  feedbackMeta: { isEnded?: boolean } = {}
): RegistrationStatusKey | '' {
  if (!detail) {
    return ''
  }
  if (isTruthyFlag(detail.cancelled)) {
    return REGISTRATION_STATUS.CANCELLED
  }
  if (feedbackMeta.isEnded || isActivityEndedDetail(detail)) {
    return REGISTRATION_STATUS.ENDED
  }
  if (isOrderFullyCheckedInDetail(detail)) {
    return REGISTRATION_STATUS.CHECKIN_SUCCESS
  }
  if (Number(getRegisterMethod(detail)) === ACTIVITY_CHECKIN_MODE.NONE) {
    return REGISTRATION_STATUS.NO_CHECKIN
  }
  if (!canCheckin(detail)) {
    return isBeforeActivityStart(detail)
      ? REGISTRATION_STATUS.CHECKIN_NOT_STARTED
      : REGISTRATION_STATUS.CHECKIN_NOT_OPEN
  }
  return REGISTRATION_STATUS.CHECKIN_PENDING
}

function isLotteryCodeShown(code?: RegistrationLotteryCode): boolean {
  if (!code) {
    return false
  }
  const flag = code.isShowCode
  if (flag === undefined || flag === null) {
    return true
  }
  return Number(flag) === 1 || flag === true
}

function useRegistrationDetail() {
  const { t, locale } = useI18n()
  const userStore = useUserStore()

  const registrationId = ref('')
  const activityId = ref('')
  const activeTab = ref<RegistrationTab>(REGISTRATION_TAB.CHECKIN)
  const detail = ref<RegistrationDetailRaw | null>(null)
  const fromCode = ref<ProgramFromCodeMeta | null>(null)
  const feedbackMeta = ref<ActivityFeedbackCheckResult | null>(null)
  const specialImage = ref('')
  const loading = ref(false)
  const error = ref('')

  let loadSeq = 0

  const coverUrl = computed(
    () => detail.value?.activity?.imageUrl || ACTIVITY_DEFAULT_COVER
  )
  const loginPhone = computed(
    () => userStore.profile?.phone_number || userStore.profile?.phone || ''
  )

  const displayActivityTitle = computed(() => {
    const activity = detail.value?.activity
    if (!activity) {
      return ''
    }
    return pickLocalized(locale.value, activity.activityCnName, activity.activityEnName)
  })

  const displayActivityLocation = computed(() => {
    const activity = detail.value?.activity
    if (!activity) {
      return ''
    }
    return pickLocalized(locale.value, activity.addressCn, activity.addressEn)
  })

  const displayDateRange = computed(() => formatDateRange(detail.value?.activity))
  const displayOrderTime = computed(() => formatOrderTime(detail.value?.registerTime))

  const ticketPrice = computed(() => Number(detail.value?.activity?.ticketPrice || 0))

  const totalPerson = computed(() => {
    const value = detail.value?.totalPerson ?? detail.value?.peopleCount ?? 0
    const count = Number(value)
    return Number.isNaN(count) ? 0 : count
  })

  const alreadyCheckinCount = computed(() => {
    const raw = detail.value?.alreadyCheckinCount
    if (raw === undefined || raw === null || String(raw).trim() === '') {
      return 0
    }
    const count = Number(raw)
    return Number.isNaN(count) ? 0 : count
  })

  const shouldShowOrderCheckinHint = computed(
    () => totalPerson.value > 1 && detail.value?.alreadyCheckinCount !== undefined
  )

  const actualPayment = computed(() => {
    const paid = Number(detail.value?.paidAmount || 0)
    if (!Number.isNaN(paid) && paid > 0) {
      return paid
    }
    return ticketPrice.value * totalPerson.value
  })

  const displayPaidAmount = computed(() =>
    formatAmount(actualPayment.value, t('activity.priceFree'))
  )

  // 对齐旧 registration_details：Hero 区展示实付总额，非单价/张
  const displayHeroPrice = computed(() => {
    if (ticketPrice.value === 0) {
      return t('activity.priceFree')
    }
    return displayPaidAmount.value
  })

  const isEndedFromFeedback = computed(() =>
    isTruthyFlag(feedbackMeta.value?.isEnded ?? feedbackMeta.value?.is_ended)
  )

  const isAnnualMeeting = computed(() => {
    const activity = detail.value?.activity
    if (!activity) {
      return false
    }
    return isTruthyFlag(activity.isAnnualMeeting) || isTruthyFlag(activity.is_annual_meeting)
  })

  const isSelfCheckin = computed(() => isSelfCheckinRegistration(detail.value))

  const isActivityEnded = computed(
    () =>
      isActivityEndedDetail(detail.value) ||
      isTruthyFlag(feedbackMeta.value?.isEnded ?? feedbackMeta.value?.is_ended)
  )

  const isOrderFullyCheckedIn = computed(() => isOrderFullyCheckedInDetail(detail.value))

  const lotteryCodes = computed(() => {
    const codes = detail.value?.codes
    if (!Array.isArray(codes)) {
      return []
    }
    const participating = codes.filter((item) => isTruthyFlag(item.participateLottery))
    return participating.length > 0 ? participating : codes
  })

  const visibleLotteryCodes = computed(() => lotteryCodes.value.filter(isLotteryCodeShown))

  const shouldShowLotteryTab = computed(() => Boolean(fromCode.value?.lottery?.has))

  const registrationStatus = computed(() =>
    getRegistrationStatus(detail.value, {
      isEnded: isTruthyFlag(feedbackMeta.value?.isEnded ?? feedbackMeta.value?.is_ended)
    })
  )

  const displayStatus = computed<RegistrationDisplayStatus>(() => {
    const status = registrationStatus.value
    if (status === REGISTRATION_STATUS.CANCELLED) {
      return 'cancelled'
    }
    if (status === REGISTRATION_STATUS.ENDED) {
      return 'ended'
    }
    if (status === REGISTRATION_STATUS.CHECKIN_SUCCESS) {
      return 'check_in_success'
    }
    if (status === REGISTRATION_STATUS.NO_CHECKIN) {
      return 'no_checkin'
    }
    if (status === REGISTRATION_STATUS.CHECKIN_NOT_STARTED) {
      return 'not_time_to_enter'
    }
    if (status === REGISTRATION_STATUS.CHECKIN_NOT_OPEN) {
      return 'checkin_not_open'
    }
    return 'not_checked_in'
  })

  const entryQrcodeText = computed(() => String(detail.value?.qrcode || '').trim())

  const canShowQrCode = computed(
    () =>
      Boolean(entryQrcodeText.value) &&
      !isSelfCheckin.value &&
      !isOrderFullyCheckedIn.value &&
      !isActivityEnded.value &&
      !isTruthyFlag(detail.value?.cancelled)
  )

  const showProgramVotingEntry = computed(() => Boolean(fromCode.value?.voting?.has))
  const showBlessingEntry = computed(() => Boolean(fromCode.value?.blessing?.has))

  const showTopFeedbackButton = computed(() => {
    const meta = feedbackMeta.value
    if (!meta) {
      return Boolean(detail.value?.allowComments)
    }
    const alreadyFeedback = isTruthyFlag(meta.isAlreadyFeedback ?? meta.is_already_feedback)
    const ended = isTruthyFlag(meta.isEnded ?? meta.is_ended) || isActivityEndedDetail(detail.value)
    const needFeedback = isTruthyFlag(meta.need_feedback)
    return !alreadyFeedback && ended && needFeedback
  })

  const isAlreadyFeedback = computed(() =>
    isTruthyFlag(feedbackMeta.value?.isAlreadyFeedback ?? feedbackMeta.value?.is_already_feedback)
  )

  const checkinTabLabel = computed(() =>
    isSelfCheckin.value ? t('registration.signIn') : t('registration.entryCode')
  )

  const lotteryTabLabel = computed(
    () =>
      `${t('registration.luckyDrawNo')}(${visibleLotteryCodes.value.length}${t('registration.group')})`
  )

  const stateTheme = computed(() => {
    if (displayStatus.value === 'check_in_success') {
      return 'success'
    }
    if (
      displayStatus.value === 'not_checked_in' &&
      isSelfCheckin.value &&
      registrationStatus.value === REGISTRATION_STATUS.CHECKIN_PENDING
    ) {
      return 'active'
    }
    return 'muted'
  })

  const stateText = computed(() => {
    const status = displayStatus.value
    if (status === 'cancelled') {
      return t('registration.cancelled')
    }
    if (status === 'not_checked_in' && isSelfCheckin.value) {
      return t('registration.clickToCheckIn')
    }
    const keyMap: Record<RegistrationDisplayStatus, string> = {
      cancelled: 'registration.cancelled',
      ended: 'registration.activityEnded',
      not_time_to_enter: 'registration.notTimeToEnter',
      checkin_not_open: 'registration.checkinNotOpen',
      check_in_success: 'registration.checkInSuccess',
      no_checkin: 'registration.noCheckin',
      not_checked_in: 'registration.notCheckedIn'
    }
    return t(keyMap[status])
  })

  function getWinItemTitle(winItem?: RegistrationLotteryCode['win_item']): string {
    if (!winItem) {
      return ''
    }
    return pickLocalized(
      locale.value,
      winItem.cn_title || winItem.cnPrizeName,
      winItem.en_title || winItem.enPrizeName
    )
  }

  function initialize(query?: Record<string, string | undefined>) {
    registrationId.value = query?.id || ''
    activityId.value = query?.activity_id || ''
    const tab = Number(query?.type || REGISTRATION_TAB.CHECKIN)
    activeTab.value =
      tab === REGISTRATION_TAB.LOTTERY ? REGISTRATION_TAB.LOTTERY : REGISTRATION_TAB.CHECKIN
  }

  async function loadSpecialAnswer(parentId: string | number, seq: number) {
    if (!activityId.value) {
      return
    }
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

  async function loadDetail() {
    const seq = ++loadSeq
    loading.value = true
    error.value = ''
    specialImage.value = ''
    try {
      const parentId = userStore.profile?.id
      if (!parentId) {
        throw new Error(t('mine.pleaseSignIn'))
      }

      let response
      if (registrationId.value) {
        response = await registrationApi.detail.get({
          id: registrationId.value,
          activityId: activityId.value || undefined,
          parentId
        })
      } else if (activityId.value) {
        response = await registrationApi.findEntranceByActivity.get(activityId.value, parentId)
      } else {
        throw new Error(t('registration.detailMissingId'))
      }

      if (seq !== loadSeq) {
        return
      }
      if (response.code !== 0 || !response.data) {
        throw new Error(response.message || t('registration.detailLoadError'))
      }

      detail.value = response.data
      if (!registrationId.value && response.data.id) {
        registrationId.value = String(response.data.id)
      }
      if (!activityId.value && response.data.activity?.id) {
        activityId.value = String(response.data.activity.id)
      }

      const programActivityId = activityId.value
      const [codeResponse, feedbackResponse] = await Promise.all([
        programActivityId
          ? activityApi.programFromCode.get(programActivityId)
          : Promise.resolve(null),
        programActivityId
          ? activityApi.feedbackCheck.get({
              activity_id: programActivityId,
              parent_id: parentId,
              phone_number: loginPhone.value
            })
          : Promise.resolve(null),
        loadSpecialAnswer(parentId, seq)
      ])

      if (seq !== loadSeq) {
        return
      }
      fromCode.value = codeResponse && codeResponse.code === 0 ? codeResponse.data : null
      feedbackMeta.value =
        feedbackResponse && feedbackResponse.code === 0 ? feedbackResponse.data : null

      if (activeTab.value === REGISTRATION_TAB.LOTTERY && !shouldShowLotteryTab.value) {
        activeTab.value = REGISTRATION_TAB.CHECKIN
      }
    } catch (loadError) {
      if (seq !== loadSeq) {
        return
      }
      detail.value = null
      fromCode.value = null
      feedbackMeta.value = null
      error.value =
        loadError instanceof Error ? loadError.message : t('registration.detailLoadError')
    } finally {
      if (seq === loadSeq) {
        loading.value = false
      }
    }
  }

  function handleBack() {
    if (getCurrentPages().length > 1) {
      authNavigateBack()
      return
    }
    authNavigate({
      url: '/pages/mine-sub/my-registration',
      query: activityId.value ? { activity_id: activityId.value } : undefined,
      method: 'redirectTo',
      requireAuth: true
    })
  }

  function switchTab(tab: RegistrationTab) {
    activeTab.value = tab
  }

  function getTicketId(): string | number | undefined {
    return detail.value?.firstTicket?.ticketId
  }

  function getVotingProgramId(): string | number | undefined {
    const current = detail.value
    if (!current) {
      return undefined
    }
    if (current.votingProgramId || current.voting_program_id) {
      return current.votingProgramId || current.voting_program_id
    }
    const vote = current.votes?.[0]
    if (vote && typeof vote === 'object') {
      return vote.programId || vote.program_id || vote.id
    }
    if (typeof vote === 'string' || typeof vote === 'number') {
      return vote
    }
    return undefined
  }

  function getBlessingProgramId(): string | number | undefined {
    const current = detail.value
    if (!current) {
      return undefined
    }
    return (
      current.blessingProgramId ||
      current.blessing_program_id ||
      current.activity?.blessingProgramId ||
      current.activity?.blessing_program_id
    )
  }

  async function refreshProgramMeta() {
    if (!activityId.value) {
      return fromCode.value
    }
    const response = await activityApi.programFromCode.get(activityId.value)
    fromCode.value = response.code === 0 ? response.data : null
    return fromCode.value
  }

  async function handleStateAction() {
    if (!isSelfCheckin.value || registrationStatus.value !== REGISTRATION_STATUS.CHECKIN_PENDING) {
      return
    }
    const ticketId = getTicketId()
    const parentId = userStore.profile?.id
    if (!ticketId || !parentId) {
      return
    }
    uni.showLoading({ title: t('activity.orderSubmitting'), mask: true })
    try {
      const response = await activityApi.selfCheckin.post({
        ticket_id: ticketId,
        parent_id: parentId
      })
      if (response.code !== 0) {
        throw new Error(response.message || t('activity.orderFailed'))
      }
      await loadDetail()
      uni.showToast({ title: t('activity.checkinSuccess'), icon: 'success' })
    } catch (checkinError) {
      uni.showToast({
        title: checkinError instanceof Error ? checkinError.message : t('activity.orderFailed'),
        icon: 'none'
      })
    } finally {
      uni.hideLoading()
    }
  }

  async function openProgramVoting() {
    const ticketId = getTicketId()
    uni.showLoading({ mask: true })
    const meta = await refreshProgramMeta()
    uni.hideLoading()
    const programId = meta?.voting?.id || getVotingProgramId()
    if (!meta?.voting?.has || !programId || !ticketId || !activityId.value) {
      uni.showToast({ title: t('activity.projectCancelled'), icon: 'none' })
      return
    }
    authNavigate({
      url: '/pages/activity/program-voting',
      query: {
        activity_id: activityId.value,
        ticket_id: ticketId,
        program_id: programId
      },
      requireAuth: true
    })
  }

  async function openLeaveComments() {
    const ticketId = getTicketId()
    uni.showLoading({ mask: true })
    const meta = await refreshProgramMeta()
    uni.hideLoading()
    const programId = meta?.blessing?.id || getBlessingProgramId()
    if (!meta?.blessing?.has || !programId || !ticketId) {
      uni.showToast({ title: t('activity.projectCancelled'), icon: 'none' })
      return
    }
    authNavigate({
      url: '/pages/activity/leave-comments',
      query: {
        ticket_id: ticketId,
        program_id: programId
      },
      requireAuth: true
    })
  }

  function openActivityFeedback() {
    if (!activityId.value) {
      return
    }
    authNavigate({
      url: '/pages/activity/activity-feedback',
      query: { activity_id: activityId.value },
      requireAuth: true
    })
  }

  const contentReady = computed(() => !loading.value && Boolean(detail.value))
  const { pageEnterClass } = usePageEnter('slide-right', contentReady)

  function refreshOnShow() {
    if (detail.value || registrationId.value || activityId.value) {
      void loadDetail()
    }
  }

  return {
    registrationId,
    activityId,
    activeTab,
    detail,
    loading,
    error,
    coverUrl,
    loginPhone,
    displayActivityTitle,
    displayActivityLocation,
    displayDateRange,
    displayOrderTime,
    displayPaidAmount,
    displayHeroPrice,
    isAnnualMeeting,
    shouldShowOrderCheckinHint,
    alreadyCheckinCount,
    totalPerson,
    shouldShowLotteryTab,
    checkinTabLabel,
    lotteryTabLabel,
    canShowQrCode,
    entryQrcodeText,
    displayStatus,
    stateTheme,
    stateText,
    specialImage,
    successIconUrl,
    showProgramVotingEntry,
    showBlessingEntry,
    isEndedFromFeedback,
    isAlreadyFeedback,
    showTopFeedbackButton,
    visibleLotteryCodes,
    pageEnterClass,
    REGISTRATION_TAB,
    handleBack,
    switchTab,
    loadDetail,
    handleStateAction,
    openProgramVoting,
    openLeaveComments,
    openActivityFeedback,
    getWinItemTitle,
    maskPhone,
    initialize,
    refreshOnShow
  }
}



const { t } = useI18n()
const registrationContext = reactive(useRegistrationDetail())
provide('mineSubRegistrationDetail', registrationContext)

onLoad((query) => {
  registrationContext.initialize(query as Record<string, string | undefined>)
  void registrationContext.loadDetail()
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.registrationDetailTitle') })
  registrationContext.refreshOnShow()
})
</script>

<style lang="scss">
/* 报名详情子面板共用样式 */
.registration-detail-page {
  &__hero {
    padding: 16rpx 32rpx 44rpx;
    color: #fff;
  }

  &__feedback-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 72rpx;
    margin-bottom: 28rpx;
    font-size: 28rpx;
    color: rgb(255 255 255 / 92%);
    border: 1rpx solid rgb(255 255 255 / 24%);
    border-radius: 12rpx;
  }

  &__hero-title {
    font-size: 30rpx;
    font-weight: 700;
    line-height: 44rpx;
  }

  &__hero-divider {
    height: 0;
    margin: 18rpx 0 24rpx;
    border-bottom: 1rpx dashed rgb(255 255 255 / 28%);
  }

  &__hero-body {
    display: flex;
    gap: 24rpx;
  }

  &__hero-info {
    flex: 1;
    min-width: 0;
  }

  &__hero-meta {
    font-size: 25rpx;
    line-height: 38rpx;
    display: block;
    color: rgb(255 255 255 / 84%);

    &--location {
      margin-top: 8rpx;
      overflow-wrap: break-word;
      white-space: pre-wrap;
    }
  }

  &__hero-price {
    margin-top: 24rpx;
    font-size: 38rpx;
    font-weight: 600;
    line-height: 1;
    color: #d7ad84;
  }

  &__hero-image {
    flex-shrink: 0;
    width: 228rpx;
    height: 156rpx;
    border-radius: 12rpx;
  }

  &__panel,
  &__lottery-list {
    padding-top: 24rpx;
  }

  &__stage {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 380rpx;
    padding: 0 8rpx;
    box-sizing: border-box;
  }

  &__qrcode-wrap {
    box-sizing: border-box;
    background: #fff;
  }

  &__state-circle {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 320rpx;
    height: 320rpx;
    padding: 40rpx;
    text-align: center;
    border-radius: 50%;
    box-shadow: 0 10rpx 24rpx rgb(0 0 0 / 8%);
    box-sizing: border-box;

    &--success {
      color: #fff;
      background: #9dd6a0;
    }

    &--active {
      color: #fff;
      background: #ddb186;
    }

    &--muted {
      color: #fff;
      background: #d9d9d9;
    }
  }

  &__success-icon {
    width: 40%;
    margin-bottom: 18rpx;
  }

  &__state-text {
    font-size: 36rpx;
    line-height: 50rpx;
    white-space: pre-wrap;
  }

  &__special-image-wrap {
    display: flex;
    flex-direction: column;
    gap: 18rpx;
    align-items: center;
    justify-content: center;
    width: 100%;
    text-align: center;
  }

  &__special-image {
    width: 320rpx;
  }

  &__action-group {
    position: relative;
    z-index: 1;
    display: flex;
    gap: 0;
    align-items: center;
    justify-content: center;
    margin-top: 18rpx;
  }

  &__action-pill {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 252rpx;
    height: 76rpx;
    overflow: hidden;
    font-size: 30rpx;
    font-weight: 500;
    line-height: 42rpx;

    &--vote {
      padding-right: 8rpx;
      color: #4b657f;
      background: #cfe0f2;
      border-radius: 38rpx 0 0 38rpx;
    }

    &--blessing {
      padding-left: 8rpx;
      color: #d6a36f;
      background: #f5dcc0;
      border-radius: 0 38rpx 38rpx 0;
    }

    &--solo {
      padding-right: 8rpx;
      padding-left: 8rpx;
      border-radius: 38rpx;
    }
  }

  &__action-cut {
    position: relative;
    z-index: 3;
    flex-shrink: 0;
    width: 18rpx;
    height: 84rpx;
    margin: 0 -10rpx;
    background: #fff;
    transform: skewX(-18deg);
  }

  &__secondary-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 280rpx;
    height: 76rpx;
    margin: 24rpx auto 0;
    font-size: 30rpx;
    color: #355272;
    border: 1rpx solid #355272;
    border-radius: 38rpx;
  }

  &__lottery-card {
    padding: 24rpx;
    margin-bottom: 18rpx;
    background: #fff;
    border: 1rpx solid #364d65;
    border-radius: 12rpx;

    &--winner {
      background: #fffaf3;
      border-color: #ebc79e;
    }
  }

  &__lottery-number {
    font-size: 28rpx;
    line-height: 40rpx;
    color: #666;
  }

  &__lottery-card--winner &__lottery-number {
    color: #d3ac85;
  }

  &__lottery-prize {
    margin-top: 10rpx;
    font-size: 28rpx;
    line-height: 40rpx;
    color: #d3ac85;
  }

  &__info-section {
    padding-top: 30rpx;
  }

  &__divider {
    height: 0;
    margin: 28rpx 0 20rpx;
    border-bottom: 1rpx solid #eee;
  }

  &__payment-row {
    display: flex;
    gap: 20rpx;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10rpx;
  }

  &__payment-meta {
    display: flex;
    flex-shrink: 0;
    flex-direction: column;
    gap: 4rpx;
    align-items: flex-end;
  }

  &__section-title {
    margin-bottom: 18rpx;
    font-size: 32rpx;
    font-weight: 700;
    line-height: 44rpx;
    color: #000;
  }

  &__info-row {
    display: flex;
    gap: 20rpx;
    align-items: flex-start;
    justify-content: space-between;
    margin-top: 20rpx;
  }

  &__info-label {
    font-size: 28rpx;
    line-height: 40rpx;
    color: #999;
  }

  &__info-value {
    flex: 1;
    font-size: 28rpx;
    line-height: 40rpx;
    color: #111;
    text-align: right;
    overflow-wrap: break-word;
  }

  &__payment-checkin-hint {
    font-size: 22rpx;
    line-height: 32rpx;
    color: #888;
    white-space: nowrap;
  }

  &__payment-title,
  &__payment-count {
    font-size: 32rpx;
    font-weight: 700;
    line-height: 44rpx;
    color: #000;
  }

  &__payment-amount {
    color: #d8a26f;
  }
}

</style>

<style scoped lang="scss">
page {
  height: 100vh;
  overflow: hidden;
  background: #2f4358;
}

.registration-detail-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
  background: #2f4358;

  &__gate {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }

  &__top {
    flex-shrink: 0;
  }

  &__scroll {
    flex: 1;
    height: 0;
    min-height: 0;
    overflow: hidden;
    background: #fff;
    border-radius: 36rpx 36rpx 0 0;
  }

  &__sheet {
    box-sizing: border-box;
    min-height: 100%;
    padding: 0 40rpx calc(env(safe-area-inset-bottom) + 40rpx);

    &--loading {
      padding-top: 28rpx;
    }
  }

  &__empty {
    flex: 1;
    height: 0;
    min-height: 0;
    padding-top: 80rpx;
    background: #fff;
    border-radius: 36rpx 36rpx 0 0;
  }

  &__tabs {
    display: flex;
    gap: 34rpx;
    padding-top: 28rpx;
  }

  &__tab {
    position: relative;
    padding-bottom: 20rpx;
    font-size: 32rpx;
    line-height: 44rpx;
    color: #7b828c;

    &--active {
      font-weight: 700;
      color: #000;

      &::after {
        position: absolute;
        bottom: 0;
        left: 0;
        width: 44rpx;
        height: 4rpx;
        content: '';
        background: #d8a26f;
        border-radius: 4rpx;
      }
    }
  }

  &__tab-body {
    min-height: 0;
  }

  &__bottom {
    height: 40rpx;
  }
}

</style>
