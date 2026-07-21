<template>
  <view v-if="visible" class="school-bus-reg-form__card">
    <template v-if="needSign">
      <text class="school-bus-reg-form__section-title school-bus-reg-form__section-title--required">
        <text class="school-bus-reg-form__required">*</text>{{ t('schoolBus.signatureTitle') }}
      </text>
      <view class="school-bus-reg-form__section-body">
        <signature-pad
          ref="signaturePadRef"
          v-model="signImageUrl"
          :canvas-id="signatureCanvasId"
          :watermark="t('schoolBus.signatureWatermark')"
          @clear="onSignatureCleared" />
      </view>
    </template>

    <view
      v-if="documentUrl"
      class="school-bus-reg-form__agreement-row motion-pressable"
      @tap="toggleAgreement">
      <view
        class="school-bus-reg-form__checkbox"
        :class="{ 'school-bus-reg-form__checkbox--checked': agreedToTerms }">
        <text class="school-bus-reg-form__checkmark">✓</text>
      </view>
      <text class="school-bus-reg-form__agreement-label">
        {{ t('schoolBus.informedAndAgreed') }}
        <text class="school-bus-reg-form__link" @tap.stop="openProtocol">
          《{{ protocolTitle }}》
        </text>
      </text>
    </view>
  </view>
</template>

<script setup lang="ts">
import SignaturePad from '@/components/common/signature-pad.vue'
import { authNavigate } from '@/utils/auth-router'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps<{
  visible: boolean
  needSign: boolean
  documentUrl?: string
  protocolTypeCnName?: string
  protocolTypeEnName?: string
  signatureCanvasId: string
}>()

const signImageUrl = defineModel<string>('signImageUrl', { required: true })
const agreedToTerms = defineModel<boolean>('agreedToTerms', { required: true })

const { t, locale } = useI18n()

const signaturePadRef = ref<{
  isSigned: () => boolean
  getValueForSubmit: () => string
} | null>(null)

const protocolTitle = computed(() => {
  if (locale.value === 'zh-CN') {
    return props.protocolTypeCnName || t('schoolBus.agreementShort')
  }
  return props.protocolTypeEnName || t('schoolBus.agreementShort')
})

function toggleAgreement() {
  agreedToTerms.value = !agreedToTerms.value
}

function openProtocol() {
  const url = props.documentUrl
  if (!url) {
    return
  }
  authNavigate({
    url: '/pages/common/web-view',
    requireAuth: false,
    query: { url: encodeURIComponent(url) }
  })
}

function onSignatureCleared() {
  signImageUrl.value = ''
}

function getValueForSubmit(): string {
  return signaturePadRef.value?.getValueForSubmit() || signImageUrl.value
}

defineExpose({ getValueForSubmit })
</script>

<style scoped lang="scss">
.school-bus-reg-form {
  &__card {
    padding: 40rpx;
    margin-bottom: 32rpx;
    background: #fff;
    border-radius: 32rpx;
    box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04);
  }

  &__section-title {
    position: relative;
    display: block;
    margin: 0;
    padding-left: 32rpx;
    font-size: 32rpx;
    font-weight: 700;
    color: #1f2937;
    line-height: 48rpx;

    &::before {
      position: absolute;
      top: 8rpx;
      bottom: 8rpx;
      left: 0;
      width: 8rpx;
      content: '';
      background: #d3ac85;
      border-radius: 4rpx;
    }

    &--required::before {
      top: 12rpx;
    }
  }

  &__required {
    margin-right: 4rpx;
    color: #ef4444;
  }

  &__section-body {
    padding-top: 32rpx;
  }

  &__agreement-row {
    display: flex;
    align-items: flex-start;
    gap: 16rpx;
    margin-top: 16rpx;
    padding-top: 16rpx;
  }

  &__checkbox {
    width: 40rpx;
    height: 40rpx;
    margin-top: 2rpx;
    border: 2rpx solid #d1d5db;
    border-radius: 8rpx;
    flex-shrink: 0;

    &--checked {
      background: #d3ac85;
      border-color: #d3ac85;
    }
  }

  &__checkmark {
    display: block;
    font-size: 26rpx;
    line-height: 40rpx;
    color: #fff;
    text-align: center;
  }

  &__agreement-label {
    flex: 1;
    font-size: 24rpx;
    color: #9ca3af;
    line-height: 45rpx;
  }

  &__link {
    font-weight: 500;
    color: #d3ac85;
  }
}
</style>
