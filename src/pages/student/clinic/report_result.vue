<template>
  <view class="clinic-report-result-page">
    <page-nav-bar title-key="nav.clinicReportResultTitle" variant="light" />

    <view class="clinic-report-result-page__body" :class="pageEnterClass">
      <image class="clinic-report-result-page__icon" :src="successIconUrl" mode="widthFix" />
      <text class="clinic-report-result-page__title">{{ t('clinic.successfullyReported') }}</text>
      <text class="clinic-report-result-page__desc">{{ t('clinic.successfullyInfo') }}</text>
      <button class="clinic-report-result-page__btn motion-pressable" @tap="goBack">
        {{ t('clinic.backToClinic') }}
      </button>
    </view>
  </view>
</template>

<script setup lang="ts">
import PageNavBar from '@/components/common/page-nav-bar.vue'
import { usePageEnter } from '@/composables/use-page-enter'
import { authNavigateBack } from '@/utils/auth-router'
import { getMediaUrl } from '@/utils/modules/media'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const { pageEnterClass } = usePageEnter('slide-up')

const successIconUrl = getMediaUrl('tijiaochenggong.png')

function goBack() {
  authNavigateBack(2)
}
</script>

<style scoped lang="scss">
.clinic-report-result-page {
  min-height: 100vh;
  background: #fff;

  &__body {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 120rpx 48rpx 48rpx;
  }

  &__icon {
    width: 160rpx;
    margin-bottom: 40rpx;
  }

  &__title {
    font-size: 38rpx;
    font-weight: 600;
    color: #333;
    text-align: center;
  }

  &__desc {
    margin-top: 24rpx;
    font-size: 28rpx;
    line-height: 1.6;
    color: #666;
    text-align: center;
  }

  &__btn {
    width: 100%;
    height: 90rpx;
    margin-top: 80rpx;
    padding: 0;
    font-size: 34rpx;
    line-height: 90rpx;
    color: #fff;
    background: #2d485f;
    border: none;
    border-radius: 100rpx;

    &::after {
      border: none;
    }
  }
}
</style>
