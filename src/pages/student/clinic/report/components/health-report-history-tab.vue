<template>
  <scroll-view
    class="health-report-history"
    scroll-y
    :show-scrollbar="false"
    @scrolltolower="emit('loadMore')">
    <view
      v-for="item in historyList"
      :key="String(item.id)"
      class="health-report-history__card motion-pressable"
      @tap="emit('openDetail', item)">
      <view class="health-report-history__head">
        <text>{{ item.createdTime || '--' }}</text>
        <text>{{ historyStatusLabel(item.status) }}</text>
      </view>
      <view class="health-report-history__row">
        <text class="health-report-history__label">
          {{ t('clinic.bodyCondition') }}
        </text>
        <text class="health-report-history__value">
          {{ item.diseaseName || '--' }}
        </text>
      </view>
      <view class="health-report-history__row">
        <text class="health-report-history__label">
          {{ t('clinic.otherSymptoms') }}
        </text>
        <text class="health-report-history__value">
          {{ item.symptomDetails || '--' }}
        </text>
      </view>
      <view class="health-report-history__row health-report-history__row--last">
        <text class="health-report-history__label">
          {{ t('clinic.allowingMedicine') }}
        </text>
        <text class="health-report-history__value">
          {{ pickClinicColumnLabel(item.applyMedication, applicationColumns) }}
        </text>
      </view>
    </view>
    <empty-state v-if="historyLoaded && historyList.length === 0" :title="t('clinic.noData')" />
    <view class="health-report-history__spacer" />
  </scroll-view>
</template>

<script setup lang="ts">
import EmptyState from '@/components/common/empty-state.vue'
import {
  type ClinicMedicationApplication,
  type ClinicPickerColumn,
  pickClinicColumnLabel
} from '@/types/modules/clinic'
import { useI18n } from 'vue-i18n'

defineProps<{
  historyList: Array<ClinicMedicationApplication & { createdTime?: string; diseaseName?: string }>
  historyLoaded: boolean
  applicationColumns: ClinicPickerColumn[]
}>()

const emit = defineEmits<{
  loadMore: []
  openDetail: [item: ClinicMedicationApplication]
}>()

const { t } = useI18n()

function historyStatusLabel(status?: number) {
  switch (status) {
    case 0:
      return t('clinic.pendingApproval')
    case 1:
      return t('clinic.pendingMedication')
    case 2:
      return t('clinic.medicationInProgress')
    case 3:
      return t('clinic.medicationRefused')
    case 4:
      return t('clinic.reportEnded')
    case 5:
      return t('clinic.reportWithdrawn')
    default:
      return '--'
  }
}
</script>

<style scoped lang="scss">
.health-report-history {
  height: 100%;
  width: 100%;
  padding: 24rpx 32rpx 0;
  box-sizing: border-box;

  &__card {
    margin-bottom: 24rpx;
    padding: 30rpx 32rpx;
    background: #fff;
    border-radius: 32rpx;
    box-shadow: 0 2rpx 8rpx rgba(25, 28, 29, 0.04);
    box-sizing: border-box;
  }

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 20rpx;
    font-size: 30rpx;
    color: #111;
  }

  &__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    min-height: 96rpx;
    padding: 24rpx 0;
    border-bottom: 1rpx solid #eee;
    box-sizing: border-box;

    &--last {
      border-bottom: none;
    }
  }

  &__label {
    flex-shrink: 0;
    font-size: 30rpx;
    line-height: 42rpx;
    color: #333;
  }

  &__value {
    flex: 1;
    min-width: 0;
    margin-left: 24rpx;
    font-size: 28rpx;
    line-height: 40rpx;
    color: #333;
    text-align: right;
  }

  &__spacer {
    height: calc(32rpx + env(safe-area-inset-bottom));
  }
}
</style>
