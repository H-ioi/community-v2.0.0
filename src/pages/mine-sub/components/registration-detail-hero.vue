<template>
  <view v-if="ctx.detail" class="registration-detail-page__hero">
    <view
      v-if="ctx.showTopFeedbackButton"
      class="registration-detail-page__feedback-btn motion-pressable"
      @tap="ctx.openActivityFeedback">
      {{ t('registration.fillActivityFeedback') }}
    </view>

    <view class="registration-detail-page__hero-title">
      {{ ctx.displayActivityTitle }}
    </view>
    <view class="registration-detail-page__hero-divider" />

    <view class="registration-detail-page__hero-body">
      <view class="registration-detail-page__hero-info">
        <view class="registration-detail-page__hero-meta">{{ ctx.displayDateRange }}</view>
        <view
          class="registration-detail-page__hero-meta registration-detail-page__hero-meta--location">
          {{ ctx.displayActivityLocation }}
        </view>
        <view class="registration-detail-page__hero-price">{{ ctx.displayHeroPrice }}</view>
      </view>
      <image class="registration-detail-page__hero-image" :src="ctx.coverUrl" mode="aspectFill" />
    </view>
  </view>
</template>

<script setup lang="ts">
import { inject, type UnwrapNestedRefs } from 'vue'
import { useI18n } from 'vue-i18n'
import type { RegistrationDetailProvide } from '@/types/modules/registration'
const ctx = inject('mineSubRegistrationDetail') as UnwrapNestedRefs<RegistrationDetailProvide>
const { t } = useI18n()
</script>
