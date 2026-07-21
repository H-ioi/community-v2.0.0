<template>
  <view class="appointment-home-page">
    <page-nav-bar title-key="nav.appointmentHomeTitle" variant="light" />

    <auth-gate>
      <scroll-view class="appointment-home-page__scroll" scroll-y :show-scrollbar="false">
        <view
          v-for="item in dispatchItems"
          :key="item.id"
          class="appointment-home-page__card motion-pressable"
          @tap="handleDispatchTap(item.id)">
          <image class="appointment-home-page__banner" :src="item.image" mode="widthFix" />
        </view>
        <view class="appointment-home-page__bottom-spacer" />
      </scroll-view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import AuthGate from '@/components/common/auth-gate.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import { authNavigate } from '@/utils/auth-router'
import { getMediaUrl } from '@/utils/modules/media'
import { onShow } from '@dcloudio/uni-app'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

type AppointmentDispatchId = 'visit_us' | 'join_the_event'

const { t, locale } = useI18n()

const dispatchItems = computed(() => {
  const isZh = locale.value === 'zh-CN'
  return [
    {
      id: 'visit_us' as AppointmentDispatchId,
      image: getMediaUrl(isZh ? 'visit_us_ch.png' : 'visit_us_en.png')
    },
    {
      id: 'join_the_event' as AppointmentDispatchId,
      image: getMediaUrl(isZh ? 'join_the_event_ch.png' : 'join_the_event_en.png')
    }
  ]
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.appointmentHomeTitle') })
})

function handleDispatchTap(id: AppointmentDispatchId) {
  if (id === 'visit_us') {
    authNavigate({
      url: '/pages/appointment/visit/campus',
      requireAuth: true
    })
    return
  }

  authNavigate({
    url: '/pages/campus-activities/index',
    method: 'switchTab',
    requireAuth: true
  })
}
</script>

<style scoped lang="scss">
.appointment-home-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #f5f7fb;

  &__scroll {
    flex: 1;
    box-sizing: border-box;
    padding: 40rpx 30rpx 0;
  }

  &__card {
    margin-bottom: 30rpx;
    overflow: hidden;
    border-radius: 12rpx;
  }

  &__banner {
    display: block;
    width: 100%;
  }

  &__bottom-spacer {
    height: 40rpx;
  }
}
</style>
