<template>
  <view key="registration-lottery-panel" class="registration-detail-page__lottery-list">
    <view
      v-for="item in ctx.visibleLotteryCodes"
      :key="String(item.id || item.code)"
      class="registration-detail-page__lottery-card"
      :class="{ 'registration-detail-page__lottery-card--winner': item.win_item }">
      <view class="registration-detail-page__lottery-number">
        {{ t('registration.luckyDrawNo') }}：{{ item.code }}
      </view>
      <view v-if="item.win_item" class="registration-detail-page__lottery-prize">
        {{ ctx.getWinItemTitle(item.win_item) }}
      </view>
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
