<template>
  <view class="home-login-prompt motion-sheet-up" :class="{ 'motion-overlay-active': enterActive }">
    <image class="home-login-prompt__icon" :src="loginPromptIconUrl" mode="widthFix" />
    <view class="home-login-prompt__text">
      <text class="home-login-prompt__title">{{ t('home.pleaseLogin') }}</text>
      <text class="home-login-prompt__desc">{{ t('home.loginToSee') }}</text>
    </view>
    <view class="home-login-prompt__button motion-pressable" @tap="emit('login')">
      {{ t('home.login') }}
    </view>
  </view>
</template>

<script setup lang="ts">
import { getMediaUrl } from '@/utils/modules/media'
import { nextTick, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const loginPromptIconUrl = getMediaUrl('foot_home_on.png')

const emit = defineEmits<{
  login: []
}>()

const { t } = useI18n()
const enterActive = ref(false)

onMounted(() => {
  void nextTick(() => {
    enterActive.value = true
  })
})
</script>

<style scoped lang="scss">
.home-login-prompt {
  position: fixed;
  right: 0;
  bottom: calc(100rpx + env(safe-area-inset-bottom));
  left: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  padding: 16rpx 24rpx;
  background: #fff;
  border-top: 1rpx solid #eee;

  &__icon {
    width: 48rpx;
    margin-right: 16rpx;
  }

  &__text {
    flex: 1;
    min-width: 0;
  }

  &__title {
    display: block;
    overflow: hidden;
    font-size: 28rpx;
    font-weight: 600;
    color: #000;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__desc {
    display: block;
    overflow: hidden;
    font-size: 20rpx;
    color: #999;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__button {
    flex-shrink: 0;
    padding: 10rpx 28rpx;
    font-size: 28rpx;
    color: #fff;
    background: #2a3f54;
    border-radius: 999rpx;
  }
}
</style>
