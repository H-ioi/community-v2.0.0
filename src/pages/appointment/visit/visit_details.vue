<template>
  <view class="visit-details-page">
    <page-nav-bar title-key="nav.appointmentVisitDetailsTitle" variant="dark" />

    <auth-gate>
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('appointment.loadError')"
        :description="error"
        @retry="loadDetail" />

      <view v-else-if="detail" class="visit-details-page__body">
        <scroll-view class="visit-details-page__scroll" scroll-y :show-scrollbar="false">
          <view
            class="visit-details-page__ticket-card"
            :style="{ backgroundImage: `url(${ticketBgUrl})` }">
            <view class="visit-details-page__section">
              <text class="visit-details-page__line">
                {{ t('appointment.localeLabel') }} : {{ t('appointment.schoolKexuecheng') }}
              </text>
              <text class="visit-details-page__line">
                {{ t('appointment.timeLabel') }} : {{ detail.visitDate }} {{ detail.startTime }} -
                {{ detail.endTime }}
              </text>
              <text class="visit-details-page__line">
                {{ t('appointment.appointmentPerson') }} : {{ detail.intervieweeName || '-' }}
              </text>
            </view>

            <view class="visit-details-page__section">
              <view class="visit-details-page__tabs">
                <view
                  class="visit-details-page__tab"
                  :class="{ 'visit-details-page__tab--active': activeTab === 'entry' }"
                  @tap="activeTab = 'entry'">
                  {{ t('appointment.entryCode') }}
                  <view v-if="activeTab === 'entry'" class="visit-details-page__tab-line" />
                </view>
                <view
                  v-if="detail.personSum > 1"
                  class="visit-details-page__tab"
                  :class="{ 'visit-details-page__tab--active': activeTab === 'follow' }"
                  @tap="activeTab = 'follow'">
                  {{ t('appointment.followUpPersonnel') }}
                  <text class="visit-details-page__tab-sub">
                    ({{ detail.personSum - 1 }} {{ t('appointment.people') }})
                  </text>
                  <view v-if="activeTab === 'follow'" class="visit-details-page__tab-line" />
                </view>
              </view>

              <view v-if="activeTab === 'entry'" class="visit-details-page__qrcode-wrap">
                <entry-qrcode
                  v-if="detail.barcode"
                  :text="detail.barcode"
                  :canvas-id="`visit-entry-qrcode-${detail.id}`"
                  :size-rpx="300" />
                <empty-state v-else :title="t('appointment.noData')" />
              </view>

              <view v-else class="visit-details-page__follow-list">
                <view
                  v-for="(visitor, index) in detail.followVisitors"
                  :key="`${detail.id}-follow-${index}`"
                  class="visit-details-page__follow-card">
                  <text class="visit-details-page__line">
                    {{ t('appointment.intervieweeName') }}: {{ visitor.v_name || '-' }}
                  </text>
                  <text v-if="visitor.v_plate_number" class="visit-details-page__line">
                    {{ t('appointment.plateNumber') }}: {{ visitor.v_plate_number }}
                  </text>
                </view>
                <empty-state
                  v-if="detail.followVisitors.length === 0"
                  :title="t('appointment.noData')" />
              </view>
            </view>

            <view class="visit-details-page__section">
              <text class="visit-details-page__line">
                {{ t('appointment.mainInterviewee') }}：{{ detail.visitorName || '-' }}
              </text>
              <text class="visit-details-page__line">
                {{ t('appointment.intervieweePhone') }}：{{ detail.phone || '-' }}
              </text>
              <text class="visit-details-page__line">
                {{ t('appointment.certificateNumber') }}：{{ detail.certificateNumber || '-' }}
              </text>
              <text v-if="detail.plateNumber" class="visit-details-page__line">
                {{ t('appointment.plateNumber') }}：{{ detail.plateNumber }}
              </text>
            </view>
          </view>

          <view class="visit-details-page__scroll-spacer" />
        </scroll-view>
      </view>

      <empty-state v-else :title="t('appointment.noData')" />
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { onLoad, onShow } from '@dcloudio/uni-app'
import { appointmentApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import EntryQrcode from '@/pages/mine-sub/components/entry-qrcode.vue'
import {
  mapAppointmentVisitDetail,
  type AppointmentVisitDetailView
} from '@/types/modules/appointment'
import { getMediaUrl } from '@/utils/modules/media'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

const ticketBgUrl = getMediaUrl('ticket_bg.png')

const { t } = useI18n()

const appointmentId = ref('')
const loading = ref(true)
const error = ref('')
const detail = ref<AppointmentVisitDetailView | null>(null)
const activeTab = ref<'entry' | 'follow'>('entry')

async function loadDetail() {
  if (!appointmentId.value) {
    loading.value = false
    error.value = t('appointment.missingAppointmentId')
    detail.value = null
    return
  }

  loading.value = true
  error.value = ''
  try {
    const response = await appointmentApi.item.get(appointmentId.value)
    if (response.code !== 0 || !response.data) {
      error.value = response.message || t('appointment.loadError')
      detail.value = null
      return
    }
    detail.value = mapAppointmentVisitDetail(response.data)
    if (!detail.value) {
      error.value = t('appointment.loadError')
    }
  } catch {
    error.value = t('appointment.loadError')
    detail.value = null
  } finally {
    loading.value = false
  }
}

onLoad((options) => {
  appointmentId.value = String(options?.id ?? '').trim()
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.appointmentVisitDetailsTitle') })
  void loadDetail()
})
</script>

<style scoped lang="scss">
.visit-details-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #2a3f54;

  &__body {
    flex: 1;
    min-height: 0;
  }

  &__scroll {
    box-sizing: border-box;
    height: 100%;
    padding: 30rpx;
  }

  &__ticket-card {
    box-sizing: border-box;
    padding: 24rpx 32rpx 32rpx;
    background-repeat: repeat-y;
    background-size: 100% auto;
    border-radius: 12rpx;
  }

  &__section {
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

  &__tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 16rpx;
    margin-bottom: 24rpx;
  }

  &__tab {
    position: relative;
    padding: 8rpx 12rpx;
    font-size: 28rpx;
    color: #999;
    text-align: center;
  }

  &__tab--active {
    font-size: 34rpx;
    font-weight: 600;
    color: #000;
  }

  &__tab-sub {
    font-size: 20rpx;
  }

  &__tab-line {
    position: absolute;
    right: 12rpx;
    bottom: 0;
    left: 12rpx;
    height: 4rpx;
    background: #2a3f54;
    border-radius: 2rpx;
  }

  &__qrcode-wrap {
    display: flex;
    justify-content: center;
    padding: 20rpx 0;
  }

  &__follow-list {
    display: flex;
    flex-direction: column;
    gap: 20rpx;
  }

  &__follow-card {
    padding: 20rpx 24rpx;
    border: 1rpx solid #2a3f54;
    border-radius: 12rpx;
  }

  &__scroll-spacer {
    height: 40rpx;
  }
}
</style>
