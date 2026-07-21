<template>
  <view key="registration-checkin-panel" class="registration-detail-page__panel">
    <view class="registration-detail-page__stage">
      <view v-if="ctx.canShowQrCode" class="registration-detail-page__qrcode-wrap">
        <entry-qrcode
          :text="ctx.entryQrcodeText"
          :canvas-id="`registration-qrcode-${ctx.registrationId}`" />
      </view>

      <view
        v-else-if="ctx.displayStatus === 'check_in_success' && ctx.specialImage"
        class="registration-detail-page__special-image-wrap">
        <image
          class="registration-detail-page__special-image"
          :src="ctx.specialImage"
          mode="widthFix" />
        <text class="registration-detail-page__state-text">{{ ctx.stateText }}</text>
      </view>

      <view
        v-else-if="ctx.displayStatus === 'check_in_success'"
        class="registration-detail-page__state-circle registration-detail-page__state-circle--success">
        <image
          class="registration-detail-page__success-icon"
          :src="ctx.successIconUrl"
          mode="widthFix" />
        <text class="registration-detail-page__state-text">{{ ctx.stateText }}</text>
      </view>

      <view
        v-else
        class="registration-detail-page__state-circle"
        :class="`registration-detail-page__state-circle--${ctx.stateTheme}`"
        @tap="ctx.handleStateAction">
        <text class="registration-detail-page__state-text">{{ ctx.stateText }}</text>
      </view>
    </view>

    <view
      v-if="!ctx.isEndedFromFeedback && (ctx.showProgramVotingEntry || ctx.showBlessingEntry)"
      class="registration-detail-page__action-group">
      <view
        v-if="ctx.showProgramVotingEntry"
        class="registration-detail-page__action-pill registration-detail-page__action-pill--vote"
        :class="{ 'registration-detail-page__action-pill--solo': !ctx.showBlessingEntry }"
        @tap="ctx.openProgramVoting">
        <text>{{ t('registration.programVoting') }}</text>
      </view>
      <view
        v-if="ctx.showProgramVotingEntry && ctx.showBlessingEntry"
        class="registration-detail-page__action-cut" />
      <view
        v-if="ctx.showBlessingEntry"
        class="registration-detail-page__action-pill registration-detail-page__action-pill--blessing"
        :class="{ 'registration-detail-page__action-pill--solo': !ctx.showProgramVotingEntry }"
        @tap="ctx.openLeaveComments">
        <text>{{ t('registration.leaveComments') }}</text>
      </view>
    </view>

    <view
      v-if="ctx.isEndedFromFeedback && ctx.isAlreadyFeedback"
      class="registration-detail-page__secondary-btn"
      @tap="ctx.openActivityFeedback">
      {{ t('registration.commented') }}
    </view>
  </view>
</template>

<script setup lang="ts">
import { inject, type UnwrapNestedRefs } from 'vue'
import { useI18n } from 'vue-i18n'
import EntryQrcode from '@/pages/mine-sub/components/entry-qrcode.vue'
import type { RegistrationDetailProvide } from '@/types/modules/registration'

const ctx = inject('mineSubRegistrationDetail') as UnwrapNestedRefs<RegistrationDetailProvide>
const { t } = useI18n()
</script>
