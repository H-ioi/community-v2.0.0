<template>
  <view class="qrcode-scen-page">
    <page-nav-bar title-key="nav.qrcodeScenTitle" variant="dark" />

    <page-skeleton v-if="loading" :rows="6" />

    <error-state v-else-if="error" :title="error" @retry="verifyMagicNo" />

    <view v-else class="qrcode-scen-page__body" :class="pageEnterClass">
      <empty-state
        v-if="!ticket"
        class="qrcode-scen-page__empty"
        :title="t('activity.staffScanEmptyTitle')"
        :description="t('activity.staffScanEmptyDescription')"
        :action-text="t('activity.staffScanCode')"
        :animated="false"
        @action="scanCode" />

      <view v-else class="qrcode-scen-page__card" :style="ticketCardBgStyle">
        <view class="qrcode-scen-page__title">{{ displayTitle }}</view>
        <view class="qrcode-scen-page__divider" />

        <view class="qrcode-scen-page__summary">
          <view class="qrcode-scen-page__summary-main">
            <text class="qrcode-scen-page__meta">{{ displayDate }}</text>
            <text class="qrcode-scen-page__meta">{{ displayTime }}</text>
            <text class="qrcode-scen-page__meta qrcode-scen-page__meta--location">
              {{ displayLocation }}
            </text>
            <text class="qrcode-scen-page__price">{{ displayPrice }}</text>
          </view>
          <image class="qrcode-scen-page__cover" :src="displayCover" mode="aspectFill" />
        </view>

        <view class="qrcode-scen-page__divider" />

        <view class="qrcode-scen-page__ticket-count">
          {{
            t('activity.staffNumberOfTicketsSummary', {
              checked: alreadyCheckinCount,
              total: totalPerson
            })
          }}
        </view>

        <view v-if="canSignin" class="qrcode-scen-page__signin-wrap">
          <view class="qrcode-scen-page__stepper">
            <view
              class="qrcode-scen-page__stepper-btn"
              :class="{ 'qrcode-scen-page__stepper-btn--disabled': ticketsNum <= 1 }"
              @tap="decreaseTickets">
              -
            </view>
            <text class="qrcode-scen-page__stepper-value">{{ ticketsNum }}</text>
            <view
              class="qrcode-scen-page__stepper-btn"
              :class="{ 'qrcode-scen-page__stepper-btn--disabled': ticketsNum >= maxTickets }"
              @tap="increaseTickets">
              +
            </view>
          </view>
          <view class="qrcode-scen-page__action-btn" @tap="confirmSignin">
            {{ t('activity.staffSignin') }}
          </view>
        </view>
        <view v-else class="qrcode-scen-page__signin-wrap">
          <view class="qrcode-scen-page__action-btn qrcode-scen-page__action-btn--disabled">
            {{ t('activity.staffNoSignin') }}
          </view>
        </view>

        <view class="qrcode-scen-page__divider" />

        <view class="qrcode-scen-page__amount-row">
          <text class="qrcode-scen-page__block-title">
            {{ t('activity.actualPaymentAmount', { amount: displayPaidAmount }) }}
          </text>
          <text class="qrcode-scen-page__block-title">
            {{ t('registration.ticketCount', { count: totalPerson }) }}
          </text>
        </view>
        <view class="qrcode-scen-page__row">
          <text class="qrcode-scen-page__label">{{ t('activity.intervieweeName') }}</text>
          <text class="qrcode-scen-page__value">{{ firstTicketName }}</text>
        </view>
        <view class="qrcode-scen-page__row">
          <text class="qrcode-scen-page__label">{{ t('activity.orderNo') }}</text>
          <text class="qrcode-scen-page__value">{{ orderNo }}</text>
        </view>
        <view class="qrcode-scen-page__row">
          <text class="qrcode-scen-page__label">{{ t('activity.orderTime') }}</text>
          <text class="qrcode-scen-page__value">{{ orderTime }}</text>
        </view>
        <view class="qrcode-scen-page__row">
          <text class="qrcode-scen-page__label">{{ t('activity.phoneNo') }}</text>
          <text class="qrcode-scen-page__value">{{ maskPhone(firstTicketPhone) }}</text>
        </view>
      </view>
    </view>

    <view v-if="!loading && !error" class="qrcode-scen-page__footer">
      <view class="qrcode-scen-page__scan-btn" @tap="scanCode">
        {{ t('activity.staffScanCode') }}
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onLoad, onShow } from '@dcloudio/uni-app'
import { activityApi } from '@/api'
import { ACTIVITY_DEFAULT_COVER } from '@/utils/modules/activity-display'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { usePageEnter } from '@/composables/use-page-enter'
import type { StaffScanTicket } from '@/types/modules/activity'
import { getMediaUrl } from '@/utils/modules/media'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const ticketBgUrl = getMediaUrl('ticket_bg.png')
const ticketCardBgStyle = { backgroundImage: `url(${ticketBgUrl})` }

const { t, locale } = useI18n()

const magicNo = ref('')
const ticket = ref<StaffScanTicket | null>(null)
const qrCode = ref('')
const ticketsNum = ref(1)
const scanning = ref(false)
const signing = ref(false)
const loading = ref(true)
const error = ref('')

const contentReady = computed(() => !loading.value && !error.value)
const { pageEnterClass } = usePageEnter('slide-right', contentReady)

const activity = computed(() => ticket.value?.activity)
const firstTicket = computed(() => ticket.value?.first_ticket)
const alreadyCheckinCount = computed(() => Number(ticket.value?.already_checkin_count || 0))
const totalPerson = computed(() => Number(ticket.value?.total_person || 0))
const maxTickets = computed(() => Math.max(1, totalPerson.value - alreadyCheckinCount.value))
const canSignin = computed(() => alreadyCheckinCount.value < totalPerson.value)
const firstTicketName = computed(() => firstTicket.value?.name || '-')
const firstTicketPhone = computed(() => firstTicket.value?.phone || '')
const orderNo = computed(() => firstTicket.value?.outer_id || '-')

const orderTime = computed(() => {
  const createdAt = String(ticket.value?.created_at || '')
  if (!createdAt) {
    return '-'
  }
  return createdAt.replace('T', ' ').slice(0, 19)
})

function pickLocalized(cnValue?: string, enValue?: string): string {
  const cnText = cnValue || ''
  const enText = enValue || cnText
  return locale.value === 'zh-CN' ? cnText || enText : enText || cnText
}

const displayTitle = computed(() => pickLocalized(activity.value?.cn_name, activity.value?.en_name))

const displayLocation = computed(() =>
  pickLocalized(activity.value?.cn_location, activity.value?.en_location)
)

const displayDate = computed(() => activity.value?.start_date || '')

const displayTime = computed(() => {
  const start = String(activity.value?.start_time || '').slice(0, 5)
  const end = String(activity.value?.end_time || '').slice(0, 5)
  if (!start && !end) {
    return ''
  }
  return `${start}-${end}`
})

const unitPrice = computed(() => Number(activity.value?.ticket_price || 0))

const displayPrice = computed(() => {
  if (unitPrice.value === 0) {
    return t('activity.priceFree')
  }
  return `${unitPrice.value} ${t('activity.perTicket')}`
})

const displayCover = computed(() => activity.value?.image || ACTIVITY_DEFAULT_COVER)

const displayPaidAmount = computed(() => {
  const paid = totalPerson.value * unitPrice.value
  if (paid === 0) {
    return t('activity.priceFree')
  }
  return `${paid} ${t('activity.rmb')}`
})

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

function resetTicketState() {
  ticketsNum.value = 1
  ticket.value = null
  qrCode.value = ''
}

function decreaseTickets() {
  if (ticketsNum.value <= 1) {
    return
  }
  ticketsNum.value -= 1
}

function increaseTickets() {
  if (ticketsNum.value >= maxTickets.value) {
    return
  }
  ticketsNum.value += 1
}

async function verifyMagicNo() {
  if (!magicNo.value) {
    error.value = t('activity.staffMagicNoMissing')
    loading.value = false
    return
  }

  loading.value = true
  error.value = ''
  try {
    const response = await activityApi.verifyMagicNo.get(magicNo.value)
    const verified = Boolean(
      response.data && typeof response.data === 'object' && 'result' in response.data
        ? response.data.result
        : response.data
    )
    if (!verified) {
      error.value = t('mine.magicNoInvalid')
    }
  } catch (verifyError) {
    error.value = verifyError instanceof Error ? verifyError.message : t('mine.magicNoInvalid')
  } finally {
    loading.value = false
  }
}

async function findTicketByQrCode(code: string) {
  const response = await activityApi.findTicketByQrCode.get({
    qrcode: code,
    magic_no: magicNo.value
  })
  if (response.code !== 0 || !response.data) {
    resetTicketState()
    uni.showModal({
      title: t('activity.staffQrcodeError'),
      showCancel: false
    })
    return
  }
  ticket.value = response.data
  qrCode.value = code
  ticketsNum.value = 1
}

function scanCode() {
  if (scanning.value || loading.value || error.value) {
    return
  }
  scanning.value = true
  uni.scanCode({
    onlyFromCamera: true,
    scanType: ['qrCode'],
    success: (result) => {
      const code = String(result.result || '').trim()
      if (!code) {
        return
      }
      void findTicketByQrCode(code)
    },
    complete: () => {
      scanning.value = false
    }
  })
}

async function staffScanCheckin() {
  const response = await activityApi.staffScanCheckin.post({
    qrcode: qrCode.value,
    person_count: ticketsNum.value,
    magic_no: magicNo.value
  })
  return response.code === 0 && response.data?.status === 'OK'
}

function confirmSignin() {
  if (!canSignin.value || signing.value || !qrCode.value) {
    return
  }
  uni.showModal({
    title: t('activity.staffSignedInPersons', { count: ticketsNum.value }),
    success: async (result) => {
      if (!result.confirm) {
        return
      }
      signing.value = true
      try {
        const isSuccess = await staffScanCheckin()
        if (isSuccess) {
          uni.showModal({
            title: t('activity.staffSigninSuccess'),
            showCancel: false,
            success: () => {
              resetTicketState()
            }
          })
          return
        }
        uni.showModal({
          title: t('activity.staffSigninError'),
          showCancel: false
        })
      } finally {
        signing.value = false
      }
    }
  })
}

onLoad((query) => {
  const code = typeof query?.magicNo === 'string' ? query.magicNo.trim() : ''
  if (!code) {
    uni.navigateBack({
      fail: () => {
        uni.reLaunch({ url: '/pages/mine/index' })
      }
    })
    return
  }
  magicNo.value = code
  void verifyMagicNo()
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.qrcodeScenTitle') })
})
</script>

<style scoped lang="scss">
page {
  background: #2a3f54;
}

.qrcode-scen-page {
  min-height: 100vh;
  padding-bottom: calc(160rpx + env(safe-area-inset-bottom));
  background: #2a3f54;

  &__body {
    padding: 24rpx;
  }

  &__empty {
    margin-top: 48rpx;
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

  &__ticket-count {
    font-size: 34rpx;
    line-height: 48rpx;
    color: #1f1f1f;
    text-align: center;
  }

  &__signin-wrap {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20rpx;
    margin: 20rpx 0;
  }

  &__stepper {
    display: flex;
    align-items: center;
    gap: 24rpx;
  }

  &__stepper-btn {
    width: 64rpx;
    height: 64rpx;
    font-size: 36rpx;
    line-height: 64rpx;
    color: #355272;
    text-align: center;
    border: 2rpx solid #8fa1b3;
    border-radius: 8rpx;

    &--disabled {
      color: #bcc2cc;
      border-color: #d6d6d6;
    }
  }

  &__stepper-value {
    min-width: 48rpx;
    font-size: 32rpx;
    color: #1f1f1f;
    text-align: center;
  }

  &__action-btn {
    width: 100%;
    max-width: 420rpx;
    height: 80rpx;
    font-size: 30rpx;
    line-height: 80rpx;
    color: #fff;
    text-align: center;
    background: #355272;
    border-radius: 40rpx;

    &--disabled {
      background: #666;
    }
  }

  &__amount-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12rpx;
  }

  &__block-title {
    font-size: 32rpx;
    font-weight: 600;
    color: #1f1f1f;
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

  &__footer {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    padding: 24rpx 48rpx calc(24rpx + env(safe-area-inset-bottom));
    background: #2a3f54;
  }

  &__scan-btn {
    height: 88rpx;
    font-size: 32rpx;
    line-height: 88rpx;
    color: #fff;
    text-align: center;
    background: #355272;
    border-radius: 44rpx;
  }
}
</style>
