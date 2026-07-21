<template>
  <scroll-view class="health-report-form" scroll-y :show-scrollbar="false">
    <view class="health-report-form__card">
      <text class="health-report-form__student">{{ studentName }}</text>
      <view class="health-report-form__row">
        <text class="health-report-form__label health-report-form__label--required">
          {{ t('clinic.bodyCondition') }}
        </text>
        <picker
          class="health-report-form__picker"
          mode="selector"
          :range="diseaseLabels"
          :value="diseaseIndex"
          @change="emit('diseaseChange', $event)">
          <view class="health-report-form__control">
            <text
              class="health-report-form__value"
              :class="{ 'health-report-form__placeholder': !selectedDiseaseLabel }">
              {{ selectedDiseaseLabel || t('clinic.pleaseSelect') }}
            </text>
            <app-icon
              icon="right-copy"
              color="#B8BDC7"
              size="32rpx"
              class="health-report-form__chevron" />
          </view>
        </picker>
      </view>
      <view class="health-report-form__section">
        <textarea
          v-model="form.symptomDetails"
          class="health-report-form__textarea"
          :placeholder="t('clinic.pleaseEnter')"
          placeholder-class="health-report-form__placeholder"
          maxlength="300" />
      </view>
    </view>

    <view class="health-report-form__card">
      <view class="health-report-form__row">
        <text class="health-report-form__label health-report-form__label--required">
          {{ t('clinic.allowingMedicine') }}
        </text>
        <picker
          class="health-report-form__picker"
          mode="selector"
          :range="applicationLabels"
          :value="applicationIndex"
          @change="emit('applicationChange', $event)">
          <view class="health-report-form__control">
            <text
              class="health-report-form__value"
              :class="{ 'health-report-form__placeholder': !selectedApplicationLabel }">
              {{ selectedApplicationLabel || t('clinic.pleaseSelect') }}
            </text>
            <app-icon
              icon="right-copy"
              color="#B8BDC7"
              size="32rpx"
              class="health-report-form__chevron" />
          </view>
        </picker>
      </view>

      <template v-if="form.applyMedication === 1">
        <view
          v-if="!medicationList.length"
          class="health-report-form__row health-report-form__row--med-empty">
          <text class="health-report-form__label health-report-form__label--required">
            {{ t('clinic.medication') }}
          </text>
        </view>
        <view
          v-for="(item, index) in medicationList"
          :key="`${item.medicineName || ''}-${index}`"
          class="health-report-form__med-row motion-pressable"
          @tap="emit('editMedication', index)">
          <view class="health-report-form__med-left">
            <text class="health-report-form__med-index">{{ index + 1 }}.</text>
            <text class="health-report-form__label health-report-form__label--required">
              {{ t('clinic.medication') }}
            </text>
          </view>
          <view class="health-report-form__med-right">
            <text class="health-report-form__med-name">{{ item.medicineName }}</text>
            <text
              class="health-report-form__med-delete"
              @tap.stop="emit('deleteMedication', index)">
              ×
            </text>
          </view>
        </view>
        <view class="health-report-form__add-btn motion-pressable" @tap="emit('addMedication')">
          + {{ t('clinic.continueAdd') }}
        </view>
      </template>
    </view>

    <template v-if="form.applyMedication === 1">
      <view class="health-report-form__card">
        <view class="health-report-form__row">
          <text class="health-report-form__label health-report-form__label--required">
            {{ t('clinic.residualMethod') }}
          </text>
          <picker
            class="health-report-form__picker"
            mode="selector"
            :range="leftoverLabels"
            :value="remainingIndex"
            @change="emit('remainingChange', $event)">
            <view class="health-report-form__control">
              <text
                class="health-report-form__value"
                :class="{ 'health-report-form__placeholder': !selectedRemainingLabel }">
                {{ selectedRemainingLabel || t('clinic.pleaseSelect') }}
              </text>
              <app-icon
                icon="right-copy"
                color="#B8BDC7"
                size="32rpx"
                class="health-report-form__chevron" />
            </view>
          </picker>
        </view>
        <view class="health-report-form__row">
          <text class="health-report-form__label health-report-form__label--required">
            {{ t('clinic.parentName') }}
          </text>
          <input
            v-model="parentInfo.parentName"
            class="health-report-form__input"
            :placeholder="t('clinic.pleaseEnter')"
            placeholder-class="health-report-form__placeholder"
            maxlength="32" />
        </view>
        <view class="health-report-form__row health-report-form__row--last">
          <text class="health-report-form__label health-report-form__label--required">
            {{ t('clinic.contactNumber') }}
          </text>
          <input
            v-model="parentInfo.parentContact"
            class="health-report-form__input"
            :placeholder="t('clinic.pleaseEnter')"
            placeholder-class="health-report-form__placeholder"
            maxlength="32" />
        </view>
      </view>

      <view class="health-report-form__upload-card">
        <text class="health-report-form__label health-report-form__label--required">
          {{ t('clinic.uploadPrescriptions') }}
        </text>
        <view class="health-report-form__uploads">
          <view
            v-for="(file, index) in fileList"
            :key="`${file}-${index}`"
            class="health-report-form__upload-item">
            <image class="health-report-form__upload-image" :src="file" mode="aspectFill" />
            <view class="health-report-form__upload-remove" @tap="emit('removeImage', index)">
              ×
            </view>
          </view>
          <view
            v-if="fileList.length < 3"
            class="health-report-form__upload-add motion-pressable"
            @tap="emit('chooseImage')">
            <text>+</text>
          </view>
        </view>
      </view>

      <health-report-signature-section
        ref="signatureSectionRef"
        :authorization-link-label="authorizationLinkLabel"
        :agreed-to-terms="agreedToTerms"
        @update:agreed-to-terms="emit('update:agreedToTerms', $event)"
        @open-authorization="emit('openAuthorization')" />
    </template>

    <view class="health-report-form__spacer health-report-form__spacer--footer" />
  </scroll-view>
</template>

<script setup lang="ts">
import type { ClinicMedicationContent } from '@/types/modules/clinic'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

import HealthReportSignatureSection from './health-report-signature-section.vue'

const form = defineModel<{
  diseaseId: number | null
  symptomDetails: string
  applyMedication: number | null
  leftoverDisposal: number | null
}>('form', { required: true })

const parentInfo = defineModel<{
  parentName: string
  parentContact: string
}>('parentInfo', { required: true })

defineProps<{
  studentName: string
  fileList: string[]
  medicationList: ClinicMedicationContent[]
  diseaseLabels: string[]
  applicationLabels: string[]
  leftoverLabels: string[]
  diseaseIndex: number
  applicationIndex: number
  remainingIndex: number
  selectedDiseaseLabel: string
  selectedApplicationLabel: string
  selectedRemainingLabel: string
  authorizationLinkLabel: string
  agreedToTerms: boolean
}>()

const emit = defineEmits<{
  diseaseChange: [event: { detail: { value: number } }]
  applicationChange: [event: { detail: { value: number } }]
  remainingChange: [event: { detail: { value: number } }]
  addMedication: []
  editMedication: [index: number]
  deleteMedication: [index: number]
  chooseImage: []
  removeImage: [index: number]
  openAuthorization: []
  'update:agreedToTerms': [value: boolean]
}>()

const { t } = useI18n()

const signatureSectionRef = ref<InstanceType<typeof HealthReportSignatureSection> | null>(null)

defineExpose({
  signatureSectionRef
})
</script>

<style scoped lang="scss">
.health-report-form {
  height: 100%;
  width: 100%;
  padding: 24rpx 32rpx 0;
  box-sizing: border-box;

  &__card,
  &__upload-card {
    margin-bottom: 24rpx;
    overflow: hidden;
    background: #fff;
    border-radius: 32rpx;
    box-shadow: 0 2rpx 8rpx rgba(25, 28, 29, 0.04);
    box-sizing: border-box;
  }

  &__card {
    padding: 8rpx 32rpx 24rpx;
  }

  &__upload-card {
    padding: 30rpx 32rpx;
  }

  &__student {
    display: block;
    padding: 24rpx 0 8rpx;
    font-size: 34rpx;
    font-weight: 600;
    color: #111;
  }

  &__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    min-height: 96rpx;
    padding: 24rpx 0;
    border-bottom: 1rpx solid #eee;
    box-sizing: border-box;

    &--last {
      border-bottom: none;
    }

    &--med-empty {
      border-bottom: none;
    }
  }

  &__section {
    padding-bottom: 24rpx;
  }

  &__picker {
    flex: 1;
    min-width: 0;
  }

  &__label {
    flex-shrink: 0;
    font-size: 30rpx;
    line-height: 42rpx;
    color: #333;

    &--required::before {
      margin-right: 4rpx;
      color: #ff5b00;
      content: '*';
    }
  }

  &__control {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: flex-end;
    min-width: 0;
    margin-left: 24rpx;
    gap: 8rpx;
  }

  &__value,
  &__input {
    flex: 1;
    min-width: 0;
    font-size: 28rpx;
    line-height: 40rpx;
    color: #333;
    text-align: right;
  }

  &__placeholder {
    color: #999;
  }

  &__chevron {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    margin-left: 4rpx;
  }

  &__textarea {
    width: 100%;
    min-height: 160rpx;
    padding: 16rpx;
    font-size: 28rpx;
    color: #111;
    background: #f9fafb;
    border: 1rpx solid #e5e7eb;
    border-radius: 16rpx;
    box-sizing: border-box;
  }

  &__med-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 16rpx;
    padding: 24rpx;
    background: #f9fafb;
    border-radius: 16rpx;
    box-sizing: border-box;
  }

  &__med-left {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 8rpx;
  }

  &__med-right {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: flex-end;
    min-width: 0;
    margin-left: 24rpx;
    gap: 12rpx;
  }

  &__med-index {
    font-size: 28rpx;
    color: #6b7280;
  }

  &__med-name {
    flex: 1;
    min-width: 0;
    font-size: 28rpx;
    font-weight: 500;
    color: #111;
    text-align: right;
  }

  &__med-delete {
    flex-shrink: 0;
    padding: 0 8rpx;
    font-size: 36rpx;
    color: #d1d5db;
  }

  &__add-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    margin-top: 16rpx;
    padding: 16rpx;
    font-size: 28rpx;
    font-weight: 500;
    color: #3b82f6;
    border: 2rpx dashed #bfdbfe;
    border-radius: 16rpx;
    box-sizing: border-box;
  }

  &__uploads {
    display: flex;
    flex-wrap: wrap;
    gap: 16rpx;
    margin-top: 20rpx;
  }

  &__upload-item {
    position: relative;
    width: 160rpx;
    height: 160rpx;
  }

  &__upload-image {
    width: 100%;
    height: 100%;
    border-radius: 8rpx;
  }

  &__upload-remove {
    position: absolute;
    top: -8rpx;
    right: -8rpx;
    width: 36rpx;
    height: 36rpx;
    font-size: 28rpx;
    line-height: 36rpx;
    color: #fff;
    text-align: center;
    background: rgba(0, 0, 0, 0.55);
    border-radius: 50%;
  }

  &__upload-add {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 160rpx;
    height: 160rpx;
    font-size: 48rpx;
    color: #9ca3af;
    background: #f9fafb;
    border: 1rpx dashed #d1d5db;
    border-radius: 8rpx;
  }

  &__spacer {
    height: calc(32rpx + env(safe-area-inset-bottom));

    &--footer {
      height: calc(160rpx + env(safe-area-inset-bottom));
    }
  }
}
</style>
