<template>
  <scroll-view class="activity-order-form-card" scroll-y :show-scrollbar="false">
    <view class="activity-order-form-card__content">
      <view class="activity-order-form-card__section-head">
        <text class="activity-order-form-card__section-title">{{ t('activity.eTicket') }}</text>
        <text class="activity-order-form-card__section-desc">
          {{ t('activity.eTicketInfo') }}
        </text>
      </view>

      <view class="activity-order-form-card__field activity-order-form-card__field--first">
        <text class="activity-order-form-card__field-label">
          {{ t('activity.participant') }}
        </text>
        <input
          v-model="form.name"
          class="activity-order-form-card__field-input"
          :class="{ 'activity-order-form-card__field-input--disabled': fieldsDisabled }"
          type="text"
          :disabled="fieldsDisabled"
          :placeholder="t('activity.participantPlaceholder')"
          placeholder-class="activity-order-form-card__placeholder" />
      </view>

      <view class="activity-order-form-card__field">
        <text class="activity-order-form-card__field-label">
          {{ isAnnualMeeting ? t('activity.emailLabel') : t('activity.phoneLabel') }}
        </text>
        <input
          v-if="isAnnualMeeting"
          v-model="form.email"
          class="activity-order-form-card__field-input"
          :class="{ 'activity-order-form-card__field-input--disabled': fieldsDisabled }"
          type="text"
          :disabled="fieldsDisabled"
          :placeholder="t('activity.emailPlaceholder')"
          placeholder-class="activity-order-form-card__placeholder" />
        <input
          v-else
          v-model="form.phone"
          class="activity-order-form-card__field-input"
          :class="{ 'activity-order-form-card__field-input--disabled': fieldsDisabled }"
          type="number"
          maxlength="11"
          :disabled="fieldsDisabled"
          :placeholder="t('activity.phonePlaceholder')"
          placeholder-class="activity-order-form-card__placeholder" />
      </view>

      <view v-if="!isAnnualMeeting" class="activity-order-form-card__field">
        <text class="activity-order-form-card__field-label">
          {{ t('activity.orderEmailLabel') }}
        </text>
        <input
          v-model="form.email"
          class="activity-order-form-card__field-input"
          :class="{ 'activity-order-form-card__field-input--disabled': fieldsDisabled }"
          type="text"
          :disabled="fieldsDisabled"
          :placeholder="t('activity.orderEmailPlaceholder')"
          placeholder-class="activity-order-form-card__placeholder" />
      </view>

      <view v-if="needsQuestionnaire" class="activity-order-form-card__questionnaire">
        <text class="activity-order-form-card__questionnaire-title">
          {{ t('activity.informationGathering') }}
        </text>
        <dynamic-form-renderer
          ref="questionnaireRef"
          :questions="questions"
          :parent-id="form.parentId"
          :students="historyStudents" />
      </view>
    </view>
  </scroll-view>
</template>

<script setup lang="ts">
import DynamicFormRenderer from '@/pages/activity/components/dynamic-form-renderer.vue'
import type {
  ActivityHistoryStudent,
  ActivityOrderFormState,
  ActivityQuestionnaireCollectionDTO,
  ActivityQuestionnaireRaw
} from '@/types/modules/activity'
import type { ComponentPublicInstance } from 'vue'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

interface QuestionnaireRendererExpose {
  validate: () => boolean
  getValueForBackend: () => ActivityQuestionnaireCollectionDTO | null
}

const form = defineModel<ActivityOrderFormState>('form', { required: true })

defineProps<{
  isAnnualMeeting: boolean
  fieldsDisabled: boolean
  needsQuestionnaire: boolean
  questions: ActivityQuestionnaireRaw | null
  historyStudents: ActivityHistoryStudent[]
}>()

const questionnaireRef = ref<(ComponentPublicInstance & QuestionnaireRendererExpose) | null>(null)

const { t } = useI18n()

defineExpose({ questionnaireRef })
</script>

<style scoped lang="scss">
.activity-order-form-card {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  background: #fff;
  border-radius: 34rpx 34rpx 0 0;

  &__content {
    box-sizing: border-box;
    padding: 0 40rpx calc(140rpx + env(safe-area-inset-bottom));
  }

  &__section-head {
    padding: 30rpx 0 20rpx;
  }

  &__section-title {
    display: block;
    font-size: 32rpx;
    font-weight: 600;
    line-height: 44rpx;
    color: #1f1f1f;
  }

  &__section-desc {
    display: block;
    margin-top: 10rpx;
    font-size: 22rpx;
    line-height: 32rpx;
    color: #b0b0b0;
  }

  &__field {
    display: flex;
    gap: 20rpx;
    align-items: center;
    min-height: 96rpx;
    border-top: 1rpx solid #f0f0f0;

    &--first {
      border-top: none;
    }
  }

  &__field-label {
    flex-shrink: 0;
    width: 160rpx;
    font-size: 28rpx;
    font-weight: 500;
    line-height: 40rpx;
    color: #222;
  }

  &__field-input {
    flex: 1;
    font-size: 28rpx;
    color: #666;
    text-align: right;

    &--disabled {
      opacity: 0.5;
    }
  }

  &__placeholder {
    color: #b0b0b0;
  }

  &__questionnaire {
    padding-bottom: 0;
    background: #fff;
    border-top: 1rpx solid #f0f0f0;
  }

  &__questionnaire-title {
    display: block;
    padding: 24rpx 0 12rpx;
    font-size: 32rpx;
    font-weight: 600;
    line-height: 44rpx;
    color: #1f1f1f;
  }
}
</style>
