<template>
  <view class="activity-order-page">
    <auth-gate class="activity-order-page__gate">
      <page-nav-bar
        title-key="nav.activityOrderTitle"
        variant="dark"
        :fixed="false"
        :auto-back="false"
        @back="handleBack" />

      <page-skeleton v-if="loading && !activity" :rows="6" />

      <error-state
        v-else-if="error && !activity"
        :title="t('activity.orderLoadError')"
        :description="error"
        @retry="loadPage" />

      <template v-else-if="activity">
        <view class="activity-order-page__body" :class="pageEnterClass">
          <activity-order-ticket-hero
            :title="displayTitle"
            :date-range="displayDateRange"
            :location="displayLocation"
            :unit-price="unitPrice"
            :unit-price-label="displayUnitPrice"
            :person="form.person"
            :fields-disabled="fieldsDisabled"
            @decrease="decreasePerson"
            @increase="increasePerson" />

          <activity-order-form-card
            ref="formCardRef"
            v-model:form="form"
            :is-annual-meeting="isAnnualMeeting"
            :fields-disabled="fieldsDisabled"
            :needs-questionnaire="needsQuestionnaire"
            :questions="questions"
            :history-students="historyStudents" />
        </view>

        <activity-order-footer
          :total-price="totalPrice"
          :total-price-label="displayTotalPrice"
          :button-text="submitButtonText"
          :disabled="isSubmitDisabled"
          :submitting="submitting"
          @submit="handleSubmit" />
      </template>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import AuthGate from '@/components/common/auth-gate.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import ActivityOrderFooter from '@/pages/activity/components/activity-order-footer.vue'
import ActivityOrderFormCard from '@/pages/activity/components/activity-order-form-card.vue'
import ActivityOrderTicketHero from '@/pages/activity/components/activity-order-ticket-hero.vue'
import { useActivityOrder } from '@/pages/activity/use-activity-order'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const {
  activity,
  loading,
  error,
  form,
  questions,
  historyStudents,
  formCardRef,
  submitting,
  pageEnterClass,
  displayTitle,
  displayDateRange,
  displayLocation,
  displayUnitPrice,
  displayTotalPrice,
  unitPrice,
  totalPrice,
  isAnnualMeeting,
  needsQuestionnaire,
  fieldsDisabled,
  isSubmitDisabled,
  submitButtonText,
  loadPage,
  handleBack,
  decreasePerson,
  increasePerson,
  handleSubmit
} = useActivityOrder()
</script>

<style scoped lang="scss">
.activity-order-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
  background: linear-gradient(180deg, #30445b 0%, #30445b 260rpx, #f5f5f5 260rpx);

  &__gate {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }

  &__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    padding-top: 10rpx;
    background: #30445b;
  }
}
</style>
