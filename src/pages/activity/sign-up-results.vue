<template>
  <view class="activity-sign-up-results-page">
    <page-nav-bar
      title-key="nav.activitySignUpResultsTitle"
      variant="dark"
      :fixed="false"
      :auto-back="false"
      @back="handleBack" />

    <view :class="pageEnterClass">
      <view class="activity-sign-up-results-page__hero">
        <image class="activity-sign-up-results-page__icon" :src="successIconUrl" mode="widthFix" />
        <text class="activity-sign-up-results-page__title">
          {{ t('activity.signUpSuccessTitle') }}!
        </text>
        <text v-if="displayActivityName" class="activity-sign-up-results-page__name">
          {{ displayActivityName }}
        </text>
        <text v-if="displayPersonCount > 0" class="activity-sign-up-results-page__count">
          ({{ displayPersonCount }}{{ t('registration.ticket') }})
        </text>
      </view>

      <view class="activity-sign-up-results-page__card">
        <text class="activity-sign-up-results-page__info">
          {{ t('activity.signUpResultInfo1') }}
        </text>
        <text class="activity-sign-up-results-page__info">
          {{ t('activity.signUpResultInfo2') }}
        </text>

        <view
          class="activity-sign-up-results-page__detail-btn motion-pressable"
          @tap="handleViewRegistration">
          <text>{{ t('activity.signUpResultDetailBtn') }}</text>
          <text class="activity-sign-up-results-page__detail-arrow">›</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { registrationApi } from '@/api'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import { useAuth } from '@/composables/use-auth'
import { usePageEnter } from '@/composables/use-page-enter'
import { useUserStore } from '@/stores/modules/user'
import type { ActivitySignUpResultInfo } from '@/types/modules/activity'
import { REGISTRATION_TAB } from '@/types/modules/registration'
import { authNavigate, authNavigateBack } from '@/utils/auth-router'
import { pickLocalized } from '@/utils/modules/locale-text'
import { getMediaUrl } from '@/utils/modules/media'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const SUCCESS_ICON_URL = getMediaUrl('successful.png')

function getDefaultInfo(): ActivitySignUpResultInfo {
  return {
    activity_id: '',
    en_name: '',
    cn_name: '',
    person: 0
  }
}

function normalizeSignUpResultInfo(raw: ActivitySignUpResultInfo): ActivitySignUpResultInfo {
  const activityId = raw.activity_id ?? raw.activityId ?? ''
  const enName = raw.en_name || raw.enName || raw.activityEnName || ''
  const cnName = raw.cn_name || raw.cnName || raw.activityCnName || ''
  const person = Number(raw.person || 0)
  return {
    activity_id: activityId,
    en_name: enName,
    cn_name: cnName,
    person: Number.isFinite(person) ? person : 0
  }
}

function parseSignUpResultInfo(
  rawInfo?: string | ActivitySignUpResultInfo
): ActivitySignUpResultInfo {
  if (!rawInfo) {
    return getDefaultInfo()
  }
  if (typeof rawInfo === 'object') {
    return normalizeSignUpResultInfo(rawInfo)
  }
  if (typeof rawInfo !== 'string') {
    return getDefaultInfo()
  }

  const candidates = [rawInfo]
  try {
    candidates.push(decodeURIComponent(rawInfo))
  } catch {
    // ignore decode errors
  }

  // 兼容未编码与 encodeURIComponent 两种路由传参
  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate) as ActivitySignUpResultInfo
      if (parsed && typeof parsed === 'object') {
        return normalizeSignUpResultInfo(parsed)
      }
    } catch {
      // try next candidate
    }
  }
  return getDefaultInfo()
}

const { t, locale } = useI18n()
const { restoreSession } = useAuth()
const userStore = useUserStore()
const info = ref<ActivitySignUpResultInfo>(getDefaultInfo())

const successIconUrl = SUCCESS_ICON_URL
const displayActivityName = computed(() =>
  pickLocalized(locale.value, info.value.cn_name, info.value.en_name)
)
const displayPersonCount = computed(() => {
  const count = Number(info.value.person || 0)
  return Number.isFinite(count) && count > 0 ? count : 0
})

function initialize(query?: Record<string, string | undefined>) {
  info.value = parseSignUpResultInfo(query?.info)
}

function handleBack() {
  authNavigateBack()
}

async function handleViewRegistration() {
  const activityId = info.value.activity_id
  if (!activityId) {
    authNavigate({
      url: '/pages/mine-sub/my-registration',
      method: 'redirectTo',
      requireAuth: true
    })
    return
  }

  await restoreSession().catch(() => undefined)
  const parentId = userStore.profile?.id
  if (parentId) {
    const response = await registrationApi.findEntranceByActivity.get(activityId, parentId)
    const registrationId = response.data?.id
    if (response.code === 0 && registrationId) {
      authNavigate({
        url: '/pages/mine-sub/registration-detail',
        query: {
          id: String(registrationId),
          activity_id: String(activityId),
          type: String(REGISTRATION_TAB.CHECKIN)
        },
        method: 'redirectTo',
        requireAuth: true
      })
      return
    }
  }

  authNavigate({
    url: '/pages/mine-sub/my-registration',
    query: { activity_id: String(activityId) },
    method: 'redirectTo',
    requireAuth: true
  })
}

const { pageEnterClass } = usePageEnter('slide-right')

onLoad((query) => {
  initialize(query as Record<string, string | undefined>)
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.activitySignUpResultsTitle') })
})
</script>

<style scoped lang="scss">
.activity-sign-up-results-page {
  min-height: 100vh;
  background: linear-gradient(180deg, #2a3f54 0, #2a3f54 520rpx, #edf1f7 520rpx);

  &__hero {
    padding: 36rpx 40rpx 200rpx;
    color: #fff;
    text-align: center;
    background: #2a3f54;
  }

  &__icon {
    display: block;
    width: 270rpx;
    margin: 0 auto 22rpx;
  }

  &__title {
    display: block;
    margin: 10rpx 0 20rpx;
    font-size: 48rpx;
    font-weight: 700;
    line-height: 66rpx;
  }

  &__name,
  &__count {
    display: block;
    font-size: 28rpx;
    line-height: 40rpx;
    color: #fff;
  }

  &__card {
    padding: 46rpx 34rpx 34rpx;
    margin: -128rpx 40rpx 0;
    text-align: center;
    background: #fff;
    border-radius: 28rpx;
    box-shadow: 0 10rpx 28rpx rgb(26 42 63 / 12%);
  }

  &__info {
    display: block;
    font-size: 28rpx;
    line-height: 48rpx;
    color: #333;
    letter-spacing: 1rpx;
  }

  &__detail-btn {
    display: flex;
    gap: 8rpx;
    align-items: center;
    justify-content: center;
    width: 510rpx;
    height: 88rpx;
    margin: 46rpx auto 0;
    font-size: 30rpx;
    font-weight: 500;
    color: #fff;
    background: #355272;
    border-radius: 44rpx;
  }

  &__detail-arrow {
    font-size: 34rpx;
    line-height: 1;
  }
}
</style>
