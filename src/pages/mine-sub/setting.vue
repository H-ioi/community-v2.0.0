<template>
  <view class="setting-page">
    <auth-gate>
      <page-nav-bar title-key="nav.settingTitle" variant="dark" />
      <view class="setting-page__content" :class="pageEnterClass">
        <view class="setting-page__menu">
          <view
            v-for="item in menuItems"
            :key="item.id"
            class="setting-page__menu-row motion-pressable"
            @tap="handleItemTap(item)">
            <text class="setting-page__menu-label">{{ item.label }}</text>
            <image class="setting-page__menu-arrow" :src="menuMoreIconUrl" mode="widthFix" />
          </view>
        </view>
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app'
import AuthGate from '@/components/common/auth-gate.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import { usePageEnter } from '@/composables/use-page-enter'
import { authNavigate } from '@/utils/auth-router'
import { getMediaUrl } from '@/utils/modules/media'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

type SettingMenuId = 'change_email' | 'change_number' | 'change_password'

interface SettingMenuItem {
  id: SettingMenuId
  label: string
}

const menuMoreIconUrl = getMediaUrl('my_more.png')

const { t } = useI18n()
const { pageEnterClass } = usePageEnter('slide-right')

const menuItems = computed<SettingMenuItem[]>(() => [
  { id: 'change_email', label: t('setting.changeEmail') },
  { id: 'change_number', label: t('setting.changeNumber') },
  { id: 'change_password', label: t('setting.changePassword') }
])

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.settingTitle') })
})

function handleItemTap(item: SettingMenuItem) {
  switch (item.id) {
    case 'change_email':
      authNavigate({
        url: '/pages/mine-sub/change-email',
        requireAuth: true
      })
      return
    case 'change_number':
      authNavigate({
        url: '/pages/mine-sub/change-number',
        requireAuth: true
      })
      return
    case 'change_password':
      // type=change_password：已登录用户改密（非找回密码流程）
      authNavigate({
        url: '/pages/auth/retrieve-password',
        query: { type: 'change_password' },
        requireAuth: true
      })
  }
}
</script>

<style scoped lang="scss">
.setting-page {
  min-height: 100vh;
  background: #1f3041;

  &__content {
    padding-top: 20rpx;
  }

  &__menu {
    box-sizing: border-box;
    width: calc(100% - 64rpx);
    margin: 20rpx auto 280rpx;
    padding: 20rpx 40rpx;
    background: #44607b;
    border-radius: 14rpx;
  }

  &__menu-row {
    display: flex;
    align-items: center;
    justify-content: space-between;

    &:active {
      background: #2c3d53;
    }
  }

  &__menu-label {
    margin: 20rpx 0;
    font-size: 28rpx;
    line-height: 32rpx;
    color: #fff;
  }

  &__menu-arrow {
    flex-shrink: 0;
    width: 14rpx;
    margin: 20rpx 0;
  }
}
</style>
