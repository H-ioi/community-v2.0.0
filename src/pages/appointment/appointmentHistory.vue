<template>
  <view class="appointment-history-page">
    <page-nav-bar title-key="nav.appointmentHistoryTitle" variant="dark" />

    <auth-gate>
      <page-skeleton v-if="loading && list.length === 0" />

      <error-state
        v-else-if="error && list.length === 0"
        :title="t('appointment.loadError')"
        :description="error"
        @retry="loadList" />

      <view v-else class="appointment-history-page__body">
        <scroll-view class="appointment-history-page__scroll" scroll-y :show-scrollbar="false">
          <view v-for="item in list" :key="item.id" class="appointment-history-page__ticket">
            <view
              class="appointment-history-page__ticket-card"
              :style="{ backgroundImage: `url(${ticketBgUrl})` }">
              <view class="appointment-history-page__ticket-header">
                <text class="appointment-history-page__status">
                  {{ statusLabel(item.statusNo) }}
                </text>
              </view>

              <view class="appointment-history-page__ticket-section">
                <text class="appointment-history-page__line">
                  {{ t('appointment.localeLabel') }} : {{ t('appointment.schoolKexuecheng') }}
                </text>
                <text class="appointment-history-page__line">
                  {{ t('appointment.timeLabel') }} : {{ item.visitDate }} {{ item.startTime }} -
                  {{ item.endTime }}
                </text>
                <text class="appointment-history-page__line">
                  {{ t('appointment.appointmentPerson') }} : {{ item.intervieweeName || '-' }}
                </text>
                <text class="appointment-history-page__person-sum">
                  <text class="appointment-history-page__person-count">{{ item.personSum }}</text>
                  {{ t('appointment.people') }}
                </text>
              </view>

              <view v-if="item.canShowEntryCode" class="appointment-history-page__action-wrap">
                <button
                  class="appointment-history-page__entry-btn motion-pressable"
                  @tap="openVisitDetails(item.id)">
                  {{ t('appointment.entryCode') }}
                </button>
              </view>
            </view>
          </view>

          <view v-if="list.length === 0" class="appointment-history-page__empty">
            <image
              class="appointment-history-page__empty-image"
              :src="emptyListImageUrl"
              mode="widthFix" />
            <text class="appointment-history-page__empty-text">{{ t('appointment.noData') }}</text>
          </view>

          <view class="appointment-history-page__scroll-spacer" />
        </scroll-view>

        <view class="appointment-history-page__footer">
          <button class="appointment-history-page__footer-btn motion-pressable" @tap="openNewVisit">
            {{ t('appointment.newVisit') }}
          </button>
        </view>
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { appointmentApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useUserStore } from '@/stores/modules/user'
import {
  mapAppointmentHistoryItem,
  type AppointmentHistoryListItem
} from '@/types/modules/appointment'
import { authNavigate } from '@/utils/auth-router'
import { getMediaUrl } from '@/utils/modules/media'
import { onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const ticketBgUrl = getMediaUrl('ticket_bg.png')
const emptyListImageUrl = getMediaUrl('null_list.png')

const { t } = useI18n()
const userStore = useUserStore()

const loading = ref(false)
const error = ref('')
const list = ref<AppointmentHistoryListItem[]>([])

const parentId = computed(() => userStore.profile?.id)

function statusLabel(statusNo: number): string {
  const labels = t('appointment.qrcodeStatus', { returnObjects: true }) as unknown
  if (!Array.isArray(labels)) {
    return String(statusNo)
  }
  return String(labels[statusNo] ?? '-')
}

async function loadList() {
  const id = parentId.value
  if (!id) {
    list.value = []
    error.value = t('appointment.parentRequired')
    return
  }

  loading.value = true
  error.value = ''
  try {
    const response = await appointmentApi.list.get(id)
    if (response.code !== 0) {
      error.value = response.message || t('appointment.loadError')
      list.value = []
      return
    }
    list.value = response.data
      .map((item) => mapAppointmentHistoryItem(item))
      .filter((item): item is AppointmentHistoryListItem => item != null)
  } catch {
    error.value = t('appointment.loadError')
    list.value = []
  } finally {
    loading.value = false
  }
}

function openVisitDetails(id: string) {
  authNavigate({
    url: `/pages/appointment/visit/visit_details?id=${encodeURIComponent(id)}`,
    requireAuth: true
  })
}

function openNewVisit() {
  authNavigate({
    url: '/pages/appointment/visit/science-city',
    requireAuth: true
  })
}

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.appointmentHistoryTitle') })
  void loadList()
})
</script>

<style scoped lang="scss">
.appointment-history-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #2a3f54;

  &__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }

  &__scroll {
    flex: 1;
    box-sizing: border-box;
    padding: 30rpx 30rpx 0;
  }

  &__ticket {
    margin-bottom: 30rpx;
  }

  &__ticket-card {
    box-sizing: border-box;
    padding: 24rpx 32rpx 32rpx;
    background-repeat: repeat-y;
    background-size: 100% auto;
    border-radius: 12rpx;
  }

  &__ticket-header {
    padding: 20rpx 0;
    border-bottom: 1rpx solid rgba(42, 63, 84, 0.12);
  }

  &__status {
    display: block;
    font-size: 34rpx;
    font-weight: 600;
    color: #2a3f54;
    text-align: right;
  }

  &__ticket-section {
    padding: 24rpx 0;
    border-bottom: 1rpx solid rgba(42, 63, 84, 0.12);
  }

  &__line {
    display: block;
    margin-bottom: 8rpx;
    font-size: 28rpx;
    line-height: 1.5;
    color: #2a3f54;
  }

  &__person-sum {
    display: block;
    margin-top: 8rpx;
    font-size: 28rpx;
    color: #2a3f54;
    text-align: right;
  }

  &__person-count {
    color: #e53935;
  }

  &__action-wrap {
    display: flex;
    justify-content: center;
    padding-top: 24rpx;
  }

  &__entry-btn {
    min-width: 280rpx;
    height: 72rpx;
    padding: 0 32rpx;
    font-size: 28rpx;
    line-height: 72rpx;
    color: #fff;
    background: #2a3f54;
    border: none;
    border-radius: 36rpx;
  }

  &__scroll-spacer {
    height: 40rpx;
  }

  &__empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 40rpx 0 80rpx;
  }

  &__empty-image {
    width: 320rpx;
  }

  &__empty-text {
    margin-top: 24rpx;
    font-size: 28rpx;
    color: #fff;
  }

  &__footer {
    flex-shrink: 0;
    padding: 20rpx 30rpx calc(20rpx + env(safe-area-inset-bottom));
    background: #2a3f54;
    box-shadow: 0 -4rpx 12rpx rgba(0, 0, 0, 0.12);
  }

  &__footer-btn {
    width: 100%;
    height: 88rpx;
    font-size: 30rpx;
    line-height: 88rpx;
    color: #2a3f54;
    background: #fff;
    border: none;
    border-radius: 12rpx;
  }
}
</style>
