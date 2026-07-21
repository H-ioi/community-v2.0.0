<template>
  <view class="registration-detail-page__info-section">
    <view class="registration-detail-page__section-title">
      {{ t('registration.participantInfo') }}
    </view>
    <view class="registration-detail-page__info-row">
      <view class="registration-detail-page__info-label">
        {{ t('registration.intervieweeName') }}
      </view>
      <view class="registration-detail-page__info-value">
        {{ ctx.detail?.firstTicket?.name || '-' }}
      </view>
    </view>
    <view class="registration-detail-page__info-row">
      <view class="registration-detail-page__info-label">
        {{ t('registration.phoneNo') }}
      </view>
      <view class="registration-detail-page__info-value">
        {{ ctx.maskPhone(ctx.detail?.firstTicket?.phone) }}
      </view>
    </view>
    <view v-if="ctx.isAnnualMeeting" class="registration-detail-page__info-row">
      <view class="registration-detail-page__info-label">
        {{ t('activity.emailLabel') }}
      </view>
      <view class="registration-detail-page__info-value">
        {{ ctx.detail?.firstTicket?.email || '-' }}
      </view>
    </view>

    <view class="registration-detail-page__divider" />

    <view class="registration-detail-page__payment-row">
      <view class="registration-detail-page__payment-title">
        {{ t('registration.actualPayment') }}:
        <text class="registration-detail-page__payment-amount">
          {{ ctx.displayPaidAmount }}
        </text>
      </view>
      <view class="registration-detail-page__payment-meta">
        <text
          v-if="ctx.shouldShowOrderCheckinHint"
          class="registration-detail-page__payment-checkin-hint">
          {{ t('registration.alreadyCheckinPrefix') }} {{ ctx.alreadyCheckinCount }}
        </text>
        <text class="registration-detail-page__payment-count">
          {{ ctx.totalPerson }}{{ t('registration.ticket') }}
        </text>
      </view>
    </view>

    <view class="registration-detail-page__info-row">
      <view class="registration-detail-page__info-label">
        {{ t('registration.orderTime') }}
      </view>
      <view class="registration-detail-page__info-value">{{ ctx.displayOrderTime }}</view>
    </view>
    <view class="registration-detail-page__info-row">
      <view class="registration-detail-page__info-label">
        {{ t('registration.phoneNo') }}
      </view>
      <view class="registration-detail-page__info-value">{{ ctx.maskPhone(ctx.loginPhone) }}</view>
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
