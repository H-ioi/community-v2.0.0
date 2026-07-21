<template>
  <view class="medication-form-card">
    <view class="medication-form-card__row">
      <text class="medication-form-card__label medication-form-card__label--required">
        {{ t('clinic.medication') }}
      </text>
      <input
        v-model="form.medicineName"
        class="medication-form-card__input"
        :placeholder="t('clinic.pleaseEnter')"
        maxlength="32"
        :disabled="isReadonly"
        @input="emit('saveDraft')" />
    </view>
    <view class="medication-form-card__row">
      <text class="medication-form-card__label medication-form-card__label--required">
        {{ t('clinic.medicationQuantity') }}
      </text>
      <input
        v-model="form.bringQuantity"
        class="medication-form-card__input"
        :placeholder="t('clinic.pleaseEnter')"
        maxlength="32"
        :disabled="isReadonly"
        @input="emit('saveDraft')" />
    </view>
    <view class="medication-form-card__row">
      <text class="medication-form-card__label medication-form-card__label--required">
        {{ t('clinic.medicationDosage') }}
      </text>
      <input
        v-model="form.dosage"
        class="medication-form-card__input"
        :placeholder="t('clinic.pleaseEnter')"
        maxlength="32"
        :disabled="isReadonly"
        @input="emit('saveDraft')" />
    </view>
    <view class="medication-form-card__row">
      <text class="medication-form-card__label medication-form-card__label--required">
        {{ t('clinic.medicationStartDate') }}
      </text>
      <picker
        v-if="!isReadonly"
        mode="date"
        :value="form.startDate || today"
        :start="minDate"
        :end="maxDate"
        @change="emit('startDateChange', $event)">
        <view class="medication-form-card__picker">
          <text :class="{ 'medication-form-card__placeholder': !form.startDate }">
            {{ form.startDate || t('clinic.pleaseSelect') }}
          </text>
          <app-icon
            icon="right-copy"
            color="#B8BDC7"
            size="32rpx"
            class="medication-form-card__arrow" />
        </view>
      </picker>
      <text v-else class="medication-form-card__value">{{ form.startDate || '--' }}</text>
    </view>
    <view class="medication-form-card__row">
      <text class="medication-form-card__label medication-form-card__label--required">
        {{ t('clinic.medicationEndDate') }}
      </text>
      <picker
        v-if="!isReadonly"
        mode="date"
        :value="form.endDate || today"
        :start="minDate"
        :end="maxDate"
        @change="emit('endDateChange', $event)">
        <view class="medication-form-card__picker">
          <text :class="{ 'medication-form-card__placeholder': !form.endDate }">
            {{ form.endDate || t('clinic.pleaseSelect') }}
          </text>
          <app-icon
            icon="right-copy"
            color="#B8BDC7"
            size="32rpx"
            class="medication-form-card__arrow" />
        </view>
      </picker>
      <text v-else class="medication-form-card__value">{{ form.endDate || '--' }}</text>
    </view>
    <view
      class="medication-form-card__row motion-pressable"
      :class="{ 'medication-form-card__row--readonly': isReadonly }"
      @tap="emit('openPicker', 'administrationTime')">
      <text class="medication-form-card__label medication-form-card__label--required">
        {{ t('clinic.medicationAdminTime') }}
      </text>
      <view class="medication-form-card__picker">
        <text :class="{ 'medication-form-card__placeholder': !formLabels.administrationTime }">
          {{ formLabels.administrationTime || t('clinic.pleaseSelect') }}
        </text>
        <app-icon
          v-if="!isReadonly"
          icon="right-copy"
          color="#B8BDC7"
          size="32rpx"
          class="medication-form-card__arrow" />
      </view>
    </view>
    <view
      class="medication-form-card__row motion-pressable"
      :class="{ 'medication-form-card__row--readonly': isReadonly }"
      @tap="emit('openPicker', 'route')">
      <text class="medication-form-card__label medication-form-card__label--required">
        {{ t('clinic.medicationRoute') }}
      </text>
      <view class="medication-form-card__picker">
        <text :class="{ 'medication-form-card__placeholder': !formLabels.route }">
          {{ formLabels.route || t('clinic.pleaseSelect') }}
        </text>
        <app-icon
          v-if="!isReadonly"
          icon="right-copy"
          color="#B8BDC7"
          size="32rpx"
          class="medication-form-card__arrow" />
      </view>
    </view>
    <textarea
      v-if="form.routeType === otherValue"
      v-model="form.routeOther"
      class="medication-form-card__textarea"
      :placeholder="t('clinic.pleaseEnter')"
      maxlength="300"
      :disabled="isReadonly"
      @input="emit('saveDraft')" />
    <view
      class="medication-form-card__row motion-pressable"
      :class="{ 'medication-form-card__row--readonly': isReadonly }"
      @tap="emit('openPicker', 'frequency')">
      <text class="medication-form-card__label medication-form-card__label--required">
        {{ t('clinic.medicationFrequency') }}
      </text>
      <view class="medication-form-card__picker">
        <text :class="{ 'medication-form-card__placeholder': !formLabels.frequency }">
          {{ formLabels.frequency || t('clinic.pleaseSelect') }}
        </text>
        <app-icon
          v-if="!isReadonly"
          icon="right-copy"
          color="#B8BDC7"
          size="32rpx"
          class="medication-form-card__arrow" />
      </view>
    </view>
    <textarea
      v-if="form.frequencyType === otherValue"
      v-model="form.frequencyOther"
      class="medication-form-card__textarea"
      :placeholder="t('clinic.pleaseEnter')"
      maxlength="300"
      :disabled="isReadonly"
      @input="emit('saveDraft')" />
    <view
      class="medication-form-card__row motion-pressable"
      :class="{ 'medication-form-card__row--readonly': isReadonly }"
      @tap="emit('openPicker', 'mealTiming')">
      <text class="medication-form-card__label medication-form-card__label--required">
        {{ t('clinic.medicationMealTiming') }}
      </text>
      <view class="medication-form-card__picker">
        <text :class="{ 'medication-form-card__placeholder': !formLabels.mealTiming }">
          {{ formLabels.mealTiming || t('clinic.pleaseSelect') }}
        </text>
        <app-icon
          v-if="!isReadonly"
          icon="right-copy"
          color="#B8BDC7"
          size="32rpx"
          class="medication-form-card__arrow" />
      </view>
    </view>
    <text class="medication-form-card__label">
      {{ t('clinic.medicationSideEffects') }}
    </text>
    <textarea
      v-model="form.sideEffects"
      class="medication-form-card__textarea medication-form-card__textarea--last"
      :placeholder="t('clinic.pleaseEnter')"
      maxlength="300"
      :disabled="isReadonly"
      @input="emit('saveDraft')" />
  </view>
</template>

<script setup lang="ts">
import { CLINIC_MEDICATION_OTHER_VALUE } from '@/types/modules/clinic'
import { useI18n } from 'vue-i18n'

type PickerKey = 'administrationTime' | 'route' | 'frequency' | 'mealTiming'

const form = defineModel<{
  medicineName: string
  bringQuantity: string
  dosage: string
  sideEffects: string
  routeType: number | null
  routeOther: string
  frequencyType: number | null
  frequencyOther: string
  administrationTimeType: number | null
  mealTiming: number | null
  startDate: string
  endDate: string
}>('form', { required: true })

defineProps<{
  formLabels: {
    administrationTime: string
    route: string
    frequency: string
    mealTiming: string
  }
  isReadonly: boolean
  today: string
  minDate: string
  maxDate: string
}>()

const emit = defineEmits<{
  saveDraft: []
  startDateChange: [event: { detail: { value: string } }]
  endDateChange: [event: { detail: { value: string } }]
  openPicker: [key: PickerKey]
}>()

const { t } = useI18n()
const otherValue = CLINIC_MEDICATION_OTHER_VALUE
</script>

<style scoped lang="scss">
.medication-form-card {
  padding: 30rpx 24rpx;
  background: #fff;
  border-radius: 12rpx;

  &__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 20rpx;

    &--readonly {
      pointer-events: none;
    }
  }

  &__label {
    flex-shrink: 0;
    font-size: 30rpx;
    color: #333;
    white-space: nowrap;

    &--required::before {
      margin-right: 4rpx;
      color: #ff5b00;
      content: '*';
    }
  }

  &__picker,
  &__input,
  &__value {
    flex: 1;
    min-width: 0;
    font-size: 30rpx;
    color: #111;
    text-align: right;
  }

  &__placeholder {
    color: #9ca3af;
  }

  &__arrow {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    margin-left: 8rpx;
  }

  &__textarea {
    width: 100%;
    min-height: 160rpx;
    margin-top: 16rpx;
    margin-bottom: 20rpx;
    padding: 16rpx;
    font-size: 28rpx;
    color: #111;
    background: #f9fafb;
    border-radius: 8rpx;
    box-sizing: border-box;

    &--last {
      margin-bottom: 0;
    }
  }
}
</style>
