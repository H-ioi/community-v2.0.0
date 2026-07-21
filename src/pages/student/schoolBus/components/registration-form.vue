<template>
  <view class="school-bus-reg-form">
    <page-skeleton v-if="loading && !initialized" />

    <error-state
      v-else-if="error"
      :title="t('schoolBus.loadError')"
      :description="error"
      @retry="loadForm" />

    <empty-state v-else-if="missingStudent" :title="t('schoolBus.noStudent')" />

    <view v-else class="school-bus-reg-form__body">
      <scroll-view class="school-bus-reg-form__scroll" scroll-y :show-scrollbar="false">
        <registration-form-blocked
          :form-type="formType"
          :can-apply="canApply"
          :order-exist="orderExist"
          :empty-list-image-url="emptyListImageUrl"
          :view-application-history-label="viewApplicationHistoryLabel"
          :apply-blocked-hint="applyBlockedHint"
          @to-history="goApplicationHistory" />

        <template v-if="formType !== 'add' || canApply">
          <registration-form-lines
            :lines="visibleLineDrafts"
            :pickup-method-display="pickupMethodDisplay"
            :pickup-method-index="pickupMethodIndex"
            :format-week-display="formatLineWeekDisplay"
            :frequency-hint="frequencyHint"
            @open-line-picker="openLinePicker"
            @open-frequency-picker="openFrequencyPicker"
            @open-week-picker="openWeekPicker"
            @open-station-picker="openStationPicker"
            @remove-second-line="removeSecondLine"
            @open-pickup-method-picker="openPickupMethodPicker" />

          <registration-form-parent-info
            v-if="isGuardianPickup"
            :parents="parents"
            @add="addParent"
            @update="updateParent"
            @remove="removeParent" />

          <registration-form-protocol
            ref="protocolSectionRef"
            v-model:sign-image-url="signImageUrl"
            v-model:agreed-to-terms="agreedToTerms"
            :visible="showProtocolSection"
            :need-sign="needSign"
            :document-url="protocolInfo?.documentUrl"
            :protocol-type-cn-name="protocolInfo?.protocolTypeCnName"
            :protocol-type-en-name="protocolInfo?.protocolTypeEnName"
            :signature-canvas-id="signatureCanvasId" />
        </template>

        <text
          v-if="showFooter && amountDue != null && amountDue > 0"
          class="school-bus-reg-form__price-note">
          *{{ t('schoolBus.priceDesc') }}
        </text>

        <view class="school-bus-reg-form__spacer" />
      </scroll-view>

      <registration-form-footer
        v-if="showFooter"
        :estimated-total-label="estimatedTotalLabel"
        :amount-due="amountDue"
        :has-filled-line="hasFilledLine"
        :can-submit="canSubmit"
        :submitting="submitting"
        :form-type="formType"
        @submit="handleSubmit" />
    </view>
  </view>
</template>

<script setup lang="ts">
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { ref } from 'vue'
import { useSchoolBusRegistrationForm } from '../use-school-bus-registration-form'
import RegistrationFormBlocked from './registration-form-blocked.vue'
import RegistrationFormFooter from './registration-form-footer.vue'
import RegistrationFormLines from './registration-form-lines.vue'
import RegistrationFormParentInfo from './registration-form-parent-info.vue'
import RegistrationFormProtocol from './registration-form-protocol.vue'

const props = withDefaults(
  defineProps<{
    formType?: 'add' | 'edit'
    orderId?: string | number
    sectionId?: string | number
    schoolId?: string
  }>(),
  {
    formType: 'add',
    orderId: '',
    sectionId: '',
    schoolId: ''
  }
)

const emit = defineEmits<{
  submitted: [payload: { orderId?: string | number; sectionId?: string | number; externId: string }]
  toHistory: []
}>()

const protocolSectionRef = ref<{ getValueForSubmit: () => string } | null>(null)

const {
  t,
  loading,
  initialized,
  error,
  missingStudent,
  emptyListImageUrl,
  viewApplicationHistoryLabel,
  estimatedTotalLabel,
  canApply,
  orderExist,
  applyBlockedHint,
  visibleLineDrafts,
  pickupMethodDisplay,
  pickupMethodIndex,
  isGuardianPickup,
  parents,
  protocolInfo,
  showProtocolSection,
  needSign,
  signatureCanvasId,
  signImageUrl,
  agreedToTerms,
  showFooter,
  amountDue,
  hasFilledLine,
  canSubmit,
  submitting,
  formatLineWeekDisplay,
  frequencyHint,
  openLinePicker,
  openFrequencyPicker,
  openWeekPicker,
  openStationPicker,
  removeSecondLine,
  openPickupMethodPicker,
  addParent,
  updateParent,
  removeParent,
  handleSubmit,
  goApplicationHistory,
  loadForm
} = useSchoolBusRegistrationForm(props, emit, protocolSectionRef)

defineExpose({ loadForm })
</script>

<style scoped lang="scss">
.school-bus-reg-form {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  background: #f4f7f9;

  &__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }

  &__scroll {
    flex: 1;
    height: 100%;
    padding: 32rpx;
    box-sizing: border-box;
  }

  &__price-note {
    display: block;
    padding: 0 16rpx 16rpx;
    font-size: 24rpx;
    color: #9ca3af;
    line-height: 32rpx;
    text-align: center;
  }

  &__spacer {
    height: 280rpx;
  }
}
</style>
