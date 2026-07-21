<template>
  <view class="health-report-signature">
    <text class="health-report-signature__label health-report-signature__label--required">
      {{ t('clinic.signature') }}
    </text>
    <view class="health-report-signature__box">
      <canvas
        :canvas-id="canvasId"
        class="health-report-signature__canvas"
        :style="{ width: `${signatureSizePx}px`, height: `${signatureSizePx}px` }"
        disable-scroll
        @touchstart="onSignatureStart"
        @touchmove.prevent="onSignatureMove"
        @touchend="onSignatureEnd"
        @touchcancel="onSignatureEnd" />
      <text v-if="!hasSignature" class="health-report-signature__hint">
        {{ t('clinic.signatureHint') }}
      </text>
    </view>
    <view class="health-report-signature__actions">
      <text @tap="clearSignature">{{ t('clinic.clearSignature') }}</text>
    </view>
    <view class="health-report-signature__agreement" @tap="toggleAgreement">
      <view
        class="health-report-signature__checkbox"
        :class="{ 'health-report-signature__checkbox--checked': agreedToTerms }" />
      <text class="health-report-signature__agreement-text">
        {{ t('clinic.agreementPrefix') }}
        <text class="health-report-signature__agreement-link" @tap.stop="emit('openAuthorization')">
          {{ authorizationLinkLabel }}
        </text>
      </text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { clinicApi } from '@/api'
import { getCurrentInstance, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const SIGNATURE_CANVAS_ID = 'clinic-healthreport-canvas'

const props = defineProps<{
  authorizationLinkLabel: string
  agreedToTerms: boolean
}>()

const emit = defineEmits<{
  'update:agreedToTerms': [value: boolean]
  openAuthorization: []
}>()

const { t } = useI18n()
const instance = getCurrentInstance()

const canvasId = SIGNATURE_CANVAS_ID
const hasSignature = ref(false)
const signatureSizePx = ref(uni.upx2px(560))

let signatureCtx: ReturnType<typeof uni.createCanvasContext> | null = null
let isDrawingSignature = false
let lastSignaturePoint = { x: 0, y: 0 }

onMounted(() => {
  setTimeout(initSignatureCanvas, 120)
})

function toggleAgreement() {
  emit('update:agreedToTerms', !props.agreedToTerms)
}

function initSignatureCanvas() {
  if (!instance?.proxy) {
    return
  }
  signatureCtx = uni.createCanvasContext(
    SIGNATURE_CANVAS_ID,
    instance.proxy as Parameters<typeof uni.createCanvasContext>[1]
  )
  signatureCtx.setStrokeStyle('#111111')
  signatureCtx.setLineWidth(3)
  signatureCtx.setLineCap('round')
  signatureCtx.setLineJoin('round')
  signatureCtx.draw()
}

function getSignaturePoint(event: TouchEvent): { x: number; y: number } {
  const touch = (event.touches[0] ?? event.changedTouches[0]) as unknown as { x: number; y: number }
  return { x: touch.x, y: touch.y }
}

function onSignatureStart(event: TouchEvent) {
  if (!signatureCtx) {
    return
  }
  isDrawingSignature = true
  const point = getSignaturePoint(event)
  lastSignaturePoint = point
  signatureCtx.beginPath()
  signatureCtx.moveTo(point.x, point.y)
}

function onSignatureMove(event: TouchEvent) {
  if (!signatureCtx || !isDrawingSignature) {
    return
  }
  const point = getSignaturePoint(event)
  signatureCtx.moveTo(lastSignaturePoint.x, lastSignaturePoint.y)
  signatureCtx.lineTo(point.x, point.y)
  signatureCtx.stroke()
  signatureCtx.draw(true)
  lastSignaturePoint = point
  hasSignature.value = true
}

function onSignatureEnd() {
  isDrawingSignature = false
}

function clearSignature() {
  if (!signatureCtx) {
    return
  }
  signatureCtx.clearRect(0, 0, signatureSizePx.value, signatureSizePx.value)
  signatureCtx.draw()
  hasSignature.value = false
}

function exportSignatureUrl(): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!instance?.proxy || !hasSignature.value) {
      reject(new Error('empty signature'))
      return
    }
    ;(
      uni.canvasToTempFilePath as (
        options: {
          canvasId: string
          width: number
          height: number
          destWidth: number
          destHeight: number
          fileType: 'png'
          success: (result: { tempFilePath: string }) => void
          fail: (error: unknown) => void
        },
        componentInstance?: unknown
      ) => void
    )(
      {
        canvasId: SIGNATURE_CANVAS_ID,
        width: signatureSizePx.value,
        height: signatureSizePx.value,
        destWidth: signatureSizePx.value,
        destHeight: signatureSizePx.value,
        fileType: 'png',
        success: async (result) => {
          const uploaded = await clinicApi.uploadReportImage.post(result.tempFilePath)
          if (!uploaded) {
            reject(new Error('upload failed'))
            return
          }
          resolve(uploaded)
        },
        fail: reject
      },
      instance.proxy
    )
  })
}

defineExpose({
  hasSignature,
  hasSigned: () => hasSignature.value,
  exportSignatureUrl,
  clearSignature
})
</script>

<style scoped lang="scss">
.health-report-signature {
  margin-bottom: 24rpx;
  padding: 30rpx 32rpx;
  overflow: hidden;
  background: #fff;
  border-radius: 32rpx;
  box-shadow: 0 2rpx 8rpx rgba(25, 28, 29, 0.04);
  box-sizing: border-box;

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

  &__box {
    position: relative;
    margin-top: 20rpx;
    overflow: hidden;
    border: 1rpx dashed #d1d5db;
    border-radius: 12rpx;
  }

  &__canvas {
    display: block;
    width: 100%;
    background: #fff;
  }

  &__hint {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 28rpx;
    color: #9ca3af;
    pointer-events: none;
  }

  &__actions {
    display: flex;
    justify-content: flex-end;
    margin-top: 16rpx;
    font-size: 28rpx;
    color: #2a3f54;
  }

  &__agreement {
    display: flex;
    align-items: flex-start;
    gap: 16rpx;
    margin-top: 24rpx;
  }

  &__checkbox {
    flex-shrink: 0;
    width: 36rpx;
    height: 36rpx;
    margin-top: 4rpx;
    border: 2rpx solid #cbd5e1;
    border-radius: 8rpx;

    &--checked {
      background: #2a3f54;
      border-color: #2a3f54;
    }
  }

  &__agreement-text {
    flex: 1;
    font-size: 26rpx;
    line-height: 1.6;
    color: #666;
  }

  &__agreement-link {
    color: #2a3f54;
  }
}
</style>
