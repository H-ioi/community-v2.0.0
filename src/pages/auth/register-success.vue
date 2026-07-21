<template>
  <view class="register-success-page">
    <page-nav-bar title-key="nav.registerSuccessTitle" variant="light" :show-back="false" />
    <view class="register-success-page__content" :class="pageEnterClass">
      <view class="register-success-page__icon">
        <image class="register-success-page__hook" :src="hookIconUrl" mode="widthFix" />
      </view>
      <view class="register-success-page__message">{{ t('auth.registerSuccessMessage') }}</view>
      <view class="register-success-page__actions">
        <button class="register-success-page__button motion-pressable" @tap="goAddStudent">
          {{ t('auth.bindStudents') }}
        </button>
        <button
          class="register-success-page__button register-success-page__button--secondary motion-pressable"
          @tap="goHome">
          {{ t('auth.goToHome') }}
        </button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onLoad, onShow } from '@dcloudio/uni-app'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import { usePageEnter } from '@/composables/use-page-enter'
import { HOME_PAGE, authNavigateTo, authReLaunch, buildUrl } from '@/utils/auth-router'
import { getMediaUrl } from '@/utils/modules/media'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

const hookIconUrl = getMediaUrl('hook.png')

const { t } = useI18n()
const { pageEnterClass } = usePageEnter('slide-up')
const pageFrom = ref('')

onLoad((query) => {
  pageFrom.value = typeof query?.pageFrom === 'string' ? query.pageFrom : ''
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.registerSuccessTitle') })
})

function goAddStudent() {
  const query: Record<string, string> = { from: 'register-success' }
  if (pageFrom.value) {
    query.pageFrom = pageFrom.value
  }
  authNavigateTo(buildUrl('/pages/auth/add-student', query))
}

function goHome() {
  authReLaunch(HOME_PAGE)
}
</script>

<style scoped lang="scss">
.register-success-page {
  box-sizing: border-box;
  min-height: 100vh;
  padding: 20% 40rpx 40rpx;
  background: #fff;

  &__content {
    flex: 1;
  }

  &__icon {
    text-align: center;
  }

  &__hook {
    width: 35%;
  }

  &__message {
    padding-top: 5%;
    font-size: 64rpx;
    font-weight: 600;
    line-height: 1.4;
    color: #333;
    text-align: center;
  }

  &__actions {
    display: flex;
    flex-direction: column;
    gap: 24rpx;
    padding-top: 25%;
  }

  &__button {
    box-sizing: border-box;
    width: 100%;
    height: 90rpx;
    margin: 0;
    padding: 0;
    font-size: 34rpx;
    font-weight: 500;
    line-height: 90rpx;
    color: #fff;
    background: #2a3f54;
    border: none;
    border-radius: 100rpx;

    &::after {
      border: none;
    }

    &--secondary {
      color: #2a3f54;
      background: #fff;
      border: 2rpx solid #2a3f54;
    }
  }
}
</style>
