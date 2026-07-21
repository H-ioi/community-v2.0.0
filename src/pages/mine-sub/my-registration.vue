<template>
  <view class="my-registration-page">
    <page-nav-bar
      title-key="nav.myRegistrationTitle"
      variant="surface"
      :show-back="true"
      :auto-back="false"
      @back="handleBack" />

    <auth-gate>
      <page-skeleton v-if="loading && list.length === 0" :rows="4" />

      <error-state
        v-else-if="error && list.length === 0"
        :title="t('registration.loadError')"
        :description="error"
        @retry="refreshList" />

      <view v-else-if="list.length > 0" class="my-registration-page__list">
        <view
          v-for="order in list"
          :key="getOrderKey(order)"
          class="my-registration-page__card motion-pressable"
          @tap="openCheckin(order)">
          <view class="my-registration-page__body">
            <image
              class="my-registration-page__cover"
              :src="getOrderImage(order)"
              mode="aspectFill" />
            <view class="my-registration-page__info">
              <view class="my-registration-page__title">{{ getOrderTitle(order) }}</view>
              <view class="my-registration-page__meta">{{ formatActivityDate(order) }}</view>
              <view class="my-registration-page__meta my-registration-page__meta--location">
                {{ getOrderLocation(order) }}
              </view>
              <view class="my-registration-page__footer">
                <view class="my-registration-page__total">
                  {{ t('registration.total') }}:
                  <text class="my-registration-page__amount">{{ formatOrderAmount(order) }}</text>
                </view>
                <view class="my-registration-page__count">
                  {{ getOrderCount(order) }}{{ t('registration.ticket') }}
                </view>
              </view>
            </view>
          </view>

          <view
            v-if="showRegistrationActions(order)"
            class="my-registration-page__actions"
            @tap.stop>
            <view
              v-if="hasLottery(order)"
              class="my-registration-page__btn my-registration-page__btn--ghost"
              @tap.stop="openLottery(order)">
              {{ t('registration.luckyDrawNo') }}
            </view>
            <view
              class="my-registration-page__btn my-registration-page__btn--primary"
              @tap.stop="openCheckin(order)">
              {{ t('registration.signInEntry') }}
            </view>
          </view>
        </view>

        <view v-if="finished" class="my-registration-page__no-more">
          {{ t('registration.noMore') }}
        </view>
      </view>

      <view v-else class="my-registration-page__empty">
        <image
          class="my-registration-page__empty-image"
          :src="emptyOrdersImageUrl"
          mode="widthFix" />
        <text class="my-registration-page__empty-text">
          {{ t('registration.noTicketsOrders') }}
        </text>
      </view>

      <view class="my-registration-page__bottom-spacer" />
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { onLoad, onReachBottom, onShow } from '@dcloudio/uni-app'
import { registrationApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useAuth } from '@/composables/use-auth'
import { usePagination } from '@/composables/use-pagination'
import {
  REGISTRATION_TAB,
  type RegistrationListItem,
  type RegistrationTab
} from '@/types/modules/registration'
import { useUserStore } from '@/stores/modules/user'
import { authNavigate, authNavigateBack, authSwitchTab } from '@/utils/auth-router'
import { ACTIVITY_DEFAULT_COVER } from '@/utils/modules/activity-display'
import { pickLocalized } from '@/utils/modules/locale-text'
import { getMediaUrl } from '@/utils/modules/media'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

const PAGE_SIZE = 10
const MINE_TAB_PAGE = '/pages/mine/index'
const emptyOrdersImageUrl = getMediaUrl('null_list.png')

declare function getCurrentPages(): Array<{ route?: string }>

const { t, locale } = useI18n()
const { isLoggedIn, restoreSession } = useAuth()
const userStore = useUserStore()

const { list, loading, finished, error, loadPage, refresh } = usePagination<RegistrationListItem>({
  pageSize: PAGE_SIZE
})

const pendingActivityId = ref('')
let hasHandledActivityRedirect = false

function getParentId(): string | number | undefined {
  return userStore.profile?.id
}

function getOrderKey(order: RegistrationListItem): string {
  return String(order.id || order.orderNo || order.ticketId || order.orderId || '')
}

function getOrderImage(order: RegistrationListItem): string {
  return order.activityImage || order.activity?.imageUrl || ACTIVITY_DEFAULT_COVER
}

function getOrderTitle(order: RegistrationListItem): string {
  return pickLocalized(
    locale.value,
    order.activityName || order.activity?.activityCnName,
    order.activityEnName || order.activity?.activityEnName
  )
}

function getOrderLocation(order: RegistrationListItem): string {
  return pickLocalized(
    locale.value,
    order.activityAddress || order.activity?.addressCn,
    order.activityAddressEn || order.activity?.addressEn
  )
}

function formatActivityDate(order: RegistrationListItem): string {
  const startRaw = String(order.activityStartTime || order.activity?.activityStartTime || '')
    .replace('T', ' ')
    .trim()
  if (!startRaw) {
    return ''
  }
  const endRaw = String(order.activityEndTime || order.activity?.activityEndTime || '')
    .replace('T', ' ')
    .trim()
  const startDate = startRaw.slice(0, 10)
  const startTime = startRaw.slice(11, 16)
  const endTime = endRaw.slice(11, 16)
  if (startTime && endTime) {
    return `${startDate} ${startTime} - ${endTime}`
  }
  return startDate
}

function getOrderTotalAmount(order: RegistrationListItem): number {
  return Number(order.totalPrice ?? order.fee ?? 0)
}

function formatOrderAmount(order: RegistrationListItem): string {
  const amount = getOrderTotalAmount(order)
  if (Number.isNaN(amount) || amount === 0) {
    return t('activity.priceFree')
  }
  return `¥${amount.toFixed(2)}`
}

function getOrderCount(order: RegistrationListItem): number {
  return Number(order.ticketCount ?? order.totalPerson ?? order.peopleCount ?? 0)
}

function toTimestamp(value?: string): number {
  if (!value) {
    return 0
  }
  const timestamp = new Date(String(value).replace(/-/g, '/').replace('T', ' ')).getTime()
  return Number.isNaN(timestamp) ? 0 : timestamp
}

function isActivityEnded(order: RegistrationListItem): boolean {
  const activity = order.activity
  const statusValue = order.activityStatus ?? activity?.activityStatus ?? activity?.status
  const statusText = String(statusValue || '').toLowerCase()
  const endTimestamp = toTimestamp(order.activityEndTime || activity?.activityEndTime)
  return (
    Number(activity?.activityStatus || 0) === 3 ||
    Number(activity?.status || 0) === 4 ||
    statusText.includes('ended') ||
    statusText.includes('结束') ||
    (endTimestamp > 0 && Date.now() > endTimestamp)
  )
}

function showRegistrationActions(order: RegistrationListItem): boolean {
  return Boolean(order.id) && !isActivityEnded(order)
}

function hasLottery(order: RegistrationListItem): boolean {
  return Boolean(
    (order.lottery && order.lottery.has) ||
    order.hasLottery === true ||
    Number(order.hasLottery) === 1
  )
}

function handleBack() {
  if (getCurrentPages().length > 1) {
    authNavigateBack()
    return
  }
  authSwitchTab(MINE_TAB_PAGE)
}

function openRegistrationDetail(
  order: RegistrationListItem,
  tab: RegistrationTab = REGISTRATION_TAB.CHECKIN
) {
  const registrationId = order.id
  const activityId = order.activityId ?? order.activity_id
  if (!registrationId) {
    uni.showToast({ title: t('registration.detailMissingId'), icon: 'none' })
    return
  }
  authNavigate({
    url: '/pages/mine-sub/registration-detail',
    query: {
      id: String(registrationId),
      activity_id: activityId ? String(activityId) : undefined,
      type: String(tab)
    },
    requireAuth: true
  })
}

function openCheckin(order: RegistrationListItem) {
  openRegistrationDetail(order, REGISTRATION_TAB.CHECKIN)
}

function openLottery(order: RegistrationListItem) {
  openRegistrationDetail(order, REGISTRATION_TAB.LOTTERY)
}

async function fetchRegistrationPage(page: number, pageSize: number) {
  const parentId = getParentId()
  if (!parentId) {
    throw new Error(t('mine.pleaseSignIn'))
  }
  const response = await registrationApi.listPage.get({
    parentId,
    current: page,
    size: pageSize
  })
  if (response.code !== 0 || !response.data) {
    throw new Error(response.message || t('registration.loadError'))
  }
  return {
    list: response.data.data,
    total: response.data.total
  }
}

async function refreshList() {
  if (!isLoggedIn.value) {
    return
  }
  await refresh(fetchRegistrationPage)
}

async function loadMore() {
  await loadPage(fetchRegistrationPage)
}

async function resolveActivityRedirect() {
  if (!pendingActivityId.value || hasHandledActivityRedirect) {
    return
  }
  await restoreSession().catch(() => undefined)
  const parentId = getParentId()
  if (!parentId) {
    return
  }
  hasHandledActivityRedirect = true
  const response = await registrationApi.listPage.get({
    parentId,
    activityId: pendingActivityId.value,
    current: 1,
    size: 1
  })
  if (response.code !== 0 || !response.data?.data.length) {
    return
  }
  openRegistrationDetail(response.data.data[0])
}

onLoad((query) => {
  if (typeof query?.activity_id === 'string' && query.activity_id) {
    pendingActivityId.value = query.activity_id
  }
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.myRegistrationTitle') })
  if (!isLoggedIn.value) {
    return
  }
  void (async () => {
    await restoreSession().catch(() => undefined)
    await refreshList()
    await resolveActivityRedirect()
  })()
})

onReachBottom(() => {
  if (!loading.value && !finished.value) {
    void loadMore()
  }
})
</script>

<style scoped lang="scss">
.my-registration-page {
  min-height: 100vh;
  background: #f4f5f7;

  &__list {
    padding: 20rpx 24rpx 0;
  }

  &__card {
    padding: 22rpx 24rpx 24rpx;
    margin-bottom: 20rpx;
    background: #fff;
    border-radius: 24rpx;
    box-shadow: 0 8rpx 24rpx rgb(17 24 39 / 4%);
  }

  &__body {
    display: flex;
    gap: 20rpx;
    align-items: flex-start;
  }

  &__cover {
    flex-shrink: 0;
    width: 184rpx;
    height: 138rpx;
    background: #f0f0f0;
    border-radius: 16rpx;
  }

  &__info {
    flex: 1;
    min-width: 0;
  }

  &__title {
    display: -webkit-box;
    overflow: hidden;
    font-size: 34rpx;
    font-weight: 600;
    line-height: 46rpx;
    color: #1f1f1f;
    text-overflow: ellipsis;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
  }

  &__meta {
    margin-top: 8rpx;
    font-size: 24rpx;
    line-height: 34rpx;
    color: #8f8f8f;

    &--location {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  &__footer {
    display: flex;
    gap: 16rpx;
    align-items: center;
    justify-content: space-between;
    margin-top: 12rpx;
    font-size: 24rpx;
    color: #666;
  }

  &__total {
    flex: 1;
    min-width: 0;
  }

  &__amount {
    margin-left: 6rpx;
    font-size: 32rpx;
    font-weight: 600;
    color: #d8a26f;
  }

  &__count {
    flex-shrink: 0;
  }

  &__actions {
    display: flex;
    gap: 18rpx;
    justify-content: flex-end;
    margin-top: 24rpx;
  }

  &__btn {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 176rpx;
    height: 68rpx;
    font-size: 28rpx;
    border-radius: 34rpx;

    &--ghost {
      color: #355272;
      background: #fff;
      border: 2rpx solid #8fa1b3;
    }

    &--primary {
      color: #fff;
      background: #355272;
    }
  }

  &__empty {
    padding: 140rpx 24rpx 0;
    text-align: center;
  }

  &__empty-image {
    width: 320rpx;
  }

  &__empty-text {
    display: block;
    margin-top: 20rpx;
    font-size: 28rpx;
    color: #8a8a8a;
  }

  &__no-more {
    padding: 18rpx 0 6rpx;
    font-size: 24rpx;
    color: #9b9b9b;
    text-align: center;
  }

  &__bottom-spacer {
    height: calc(40rpx + env(safe-area-inset-bottom));
  }
}
</style>
