<template>
  <view class="school-bus-result-page">
    <page-nav-bar title-key="nav.schoolBusResultTitle" variant="light" />

    <view class="school-bus-result-page__body" :class="pageEnterClass">
      <image class="school-bus-result-page__icon" :src="successIconUrl" mode="widthFix" />
      <text class="school-bus-result-page__title">{{ t('schoolBus.registerSuccessTitle') }}</text>
      <text class="school-bus-result-page__desc">{{ t('schoolBus.registerSuccessInfo') }}</text>

      <button
        class="school-bus-result-page__btn school-bus-result-page__btn--ghost motion-pressable"
        @tap="goSchoolBus">
        {{ t('schoolBus.backToSchoolBus') }}
      </button>
      <button class="school-bus-result-page__btn motion-pressable" @tap="viewApplication">
        {{ t('schoolBus.viewApplication') }}
      </button>
    </view>
  </view>
</template>

<script setup lang="ts">
import PageNavBar from '@/components/common/page-nav-bar.vue'
import { usePageEnter } from '@/composables/use-page-enter'
import { authNavigate, authNavigateBack } from '@/utils/auth-router'
import { getMediaUrl } from '@/utils/modules/media'
import { onLoad } from '@dcloudio/uni-app'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const { pageEnterClass } = usePageEnter('slide-up')

const layer = ref(0)
const orderId = ref('')
const sectionId = ref('')

const successIconUrl = getMediaUrl('tijiaochenggong.png')

function goSchoolBus() {
  authNavigateBack(1 + layer.value)
}

function viewApplication() {
  if (orderId.value) {
    authNavigate({
      url: '/pages/student/schoolBus/edit',
      requireAuth: true,
      method: 'redirectTo',
      query: {
        orderId: orderId.value,
        sectionId: sectionId.value || undefined
      }
    })
    return
  }
  authNavigateBack(1 + layer.value)
}

onLoad((options) => {
  layer.value = Number(options?.layer || 0)
  orderId.value = String(options?.orderId || '')
  sectionId.value = String(options?.sectionId || '')
})
</script>

<style scoped lang="scss">
.school-bus-result-page {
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
    margin-top: 24rpx;
    padding: 0;
    font-size: 34rpx;
    line-height: 90rpx;
    color: #fff;
    background: #2d485f;
    border: none;
    border-radius: 100rpx;

    &--ghost {
      margin-top: 80rpx;
      color: #666;
      background: #fff;
      border: 2rpx solid #666;
    }

    &::after {
      border: none;
    }
  }
}
</style>
