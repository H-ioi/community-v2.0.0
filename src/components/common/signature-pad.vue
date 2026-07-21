<template>
  <view class="signature-pad">
    <view class="signature-pad__box" @tap="openEditor">
      <view class="signature-pad__content">
        <text v-if="watermark" class="signature-pad__watermark">{{ watermark }}</text>
        <image
          v-if="displayUrl"
          class="signature-pad__preview"
          :src="displayUrl"
          mode="aspectFill"
          :alt="t('common.signature')" />
        <view v-else class="signature-pad__placeholder">
          <text class="signature-pad__placeholder-en">
            {{ t('common.signaturePlaceholderEn') }}
          </text>
          <text class="signature-pad__placeholder-cn">{{ t('common.signatureTapHint') }}</text>
        </view>
      </view>
      <view
        class="signature-pad__icon signature-pad__icon--expand motion-pressable"
        @tap.stop="openEditor">
        <app-icon icon="quanping_o" color="#6b7280" size="36rpx" />
      </view>
      <view
        class="signature-pad__icon signature-pad__icon--clear motion-pressable"
        @tap.stop="handleClear">
        <app-icon icon="xiugai" color="#6b7280" size="36rpx" />
      </view>
    </view>

    <!-- #ifdef MP-WEIXIN -->
    <root-portal v-if="editorVisible">
      <view class="signature-pad__editor" @touchmove.stop.prevent>
        <view class="signature-pad__canvas-wrap">
          <view
            class="signature-pad__canvas-box"
            :style="{ width: `${canvasWidthPx}px`, height: `${canvasHeightPx}px` }">
            <canvas
              :canvas-id="canvasId"
              class="signature-pad__canvas"
              :style="{ width: `${canvasWidthPx}px`, height: `${canvasHeightPx}px` }"
              disable-scroll
              @touchstart.prevent="onTouchStart"
              @touchmove.prevent="onTouchMove"
              @touchend="onTouchEnd"
              @touchcancel="onTouchEnd" />
            <view v-if="!hasInk" class="signature-pad__canvas-hint">
              <text class="signature-pad__hint">{{ t('common.signatureInputHint') }}</text>
            </view>
          </view>
        </view>

        <view class="signature-pad__editor-footer">
          <button class="signature-pad__footer-btn motion-pressable" @tap="cancelEditor">
            {{ t('common.cancel') }}
          </button>
          <button
            class="signature-pad__footer-btn signature-pad__footer-btn--primary motion-pressable"
            @tap="confirmEditor">
            {{ t('common.confirm') }}
          </button>
        </view>
      </view>
    </root-portal>
    <!-- #endif -->

    <!-- #ifndef MP-WEIXIN -->
    <view v-if="editorVisible" class="signature-pad__editor" @touchmove.stop.prevent>
      <view class="signature-pad__canvas-wrap">
        <view
          class="signature-pad__canvas-box"
          :style="{ width: `${canvasWidthPx}px`, height: `${canvasHeightPx}px` }">
          <canvas
            :canvas-id="canvasId"
            class="signature-pad__canvas"
            :style="{ width: `${canvasWidthPx}px`, height: `${canvasHeightPx}px` }"
            disable-scroll
            @touchstart.prevent="onTouchStart"
            @touchmove.prevent="onTouchMove"
            @touchend="onTouchEnd"
            @touchcancel="onTouchEnd" />
          <view v-if="!hasInk" class="signature-pad__canvas-hint">
            <text class="signature-pad__hint">{{ t('common.signatureInputHint') }}</text>
          </view>
        </view>
      </view>

      <view class="signature-pad__editor-footer">
        <button class="signature-pad__footer-btn motion-pressable" @tap="cancelEditor">
          {{ t('common.cancel') }}
        </button>
        <button
          class="signature-pad__footer-btn signature-pad__footer-btn--primary motion-pressable"
          @tap="confirmEditor">
          {{ t('common.confirm') }}
        </button>
      </view>
    </view>
    <!-- #endif -->
  </view>
</template>

<script setup lang="ts">
import AppIcon from '@/components/common/app-icon.vue'
import { getCurrentInstance, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

const props = withDefaults(
  defineProps<{
    modelValue?: string
    canvasId?: string
    watermark?: string
  }>(),
  {
    modelValue: '',
    canvasId: 'signature-pad-canvas',
    watermark: ''
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  clear: []
}>()

const { t } = useI18n()
const instance = getCurrentInstance()

const editorVisible = ref(false)
const hasInk = ref(false)
const displayUrl = ref(props.modelValue || '')
const localTempPath = ref('')
const canvasWidthPx = ref(340)
const canvasHeightPx = ref(100)
const previewExportWidth = ref(0)
const previewExportHeight = ref(0)

let signatureCtx: ReturnType<typeof uni.createCanvasContext> | null = null
let isDrawing = false
let lastPoint = { x: 0, y: 0 }

watch(
  () => props.modelValue,
  (value) => {
    displayUrl.value = value || localTempPath.value || ''
    if (!value) {
      localTempPath.value = ''
    }
  }
)

function getComponentInstance() {
  return instance?.proxy as Parameters<typeof uni.createCanvasContext>[1] | undefined
}

function setPageOrientation(orientation: 'landscape' | 'portrait'): Promise<void> {
  return new Promise((resolve) => {
    // #ifdef MP-WEIXIN
    const wxApi = (
      globalThis as {
        wx?: {
          setPageOrientation?: (options: {
            orientation: string
            success?: () => void
            fail?: () => void
          }) => void
        }
      }
    ).wx
    if (wxApi?.setPageOrientation) {
      wxApi.setPageOrientation({
        orientation,
        success: () => resolve(),
        fail: () => resolve()
      })
      return
    }
    // #endif
    resolve()
  })
}

type BoundingRect = {
  width?: number
  height?: number
}

function getBoundingRect(rect: BoundingRect | BoundingRect[] | null): BoundingRect | null {
  if (!rect || Array.isArray(rect)) {
    return null
  }
  return rect
}

function measurePreviewExportSize(): Promise<void> {
  return new Promise((resolve) => {
    const component = getComponentInstance()
    if (!component) {
      resolve()
      return
    }
    uni
      .createSelectorQuery()
      .in(component)
      .select('.signature-pad__content')
      .boundingClientRect((rect) => {
        const box = getBoundingRect(rect)
        const width = box?.width ?? 0
        const height = box?.height ?? 0
        if (width > 0 && height > 0) {
          previewExportWidth.value = Math.floor(width)
          previewExportHeight.value = Math.floor(height)
        }
        resolve()
      })
      .exec()
  })
}

function measureCanvasSize(): Promise<void> {
  return new Promise((resolve) => {
    const applySize = (width: number, height: number) => {
      canvasWidthPx.value = Math.max(Math.floor(width), 240)
      canvasHeightPx.value = Math.max(Math.floor(height), 96)
      resolve()
    }

    const fallbackFromPreview = () => {
      if (previewExportWidth.value > 0 && previewExportHeight.value > 0) {
        const ratio = previewExportWidth.value / previewExportHeight.value
        const info = uni.getSystemInfoSync()
        const screenW = Math.max(info.windowWidth, info.windowHeight)
        const screenH = Math.min(info.windowWidth, info.windowHeight)
        const footerReserve = 68
        const horizontalPadding = 40
        const verticalPadding = 25
        let availableW = screenW - horizontalPadding
        let availableH = screenH - footerReserve - verticalPadding
        let width = availableW
        let height = width / ratio
        if (height > availableH) {
          height = availableH
          width = height * ratio
        }
        applySize(width, height)
        return
      }

      const info = uni.getSystemInfoSync()
      const screenW = Math.max(info.windowWidth, info.windowHeight)
      const screenH = Math.min(info.windowWidth, info.windowHeight)
      const footerReserve = 68
      const horizontalPadding = 40
      const verticalPadding = 25
      applySize(screenW - horizontalPadding, screenH - footerReserve - verticalPadding)
    }

    setTimeout(() => {
      const component = getComponentInstance()
      if (!component) {
        fallbackFromPreview()
        return
      }
      uni
        .createSelectorQuery()
        .in(component)
        .select('.signature-pad__canvas-wrap')
        .boundingClientRect((rect) => {
          const box = getBoundingRect(rect)
          const width = box?.width ?? 0
          const height = box?.height ?? 0
          if (width > 0 && height > 0 && previewExportWidth.value > 0) {
            const ratio = previewExportWidth.value / previewExportHeight.value
            let canvasWidth = width
            let canvasHeight = canvasWidth / ratio
            if (canvasHeight > height) {
              canvasHeight = height
              canvasWidth = canvasHeight * ratio
            }
            applySize(canvasWidth, canvasHeight)
            return
          }
          fallbackFromPreview()
        })
        .exec()
    }, 400)
  })
}

function initCanvas() {
  const component = getComponentInstance()
  if (!component) {
    return
  }
  signatureCtx = uni.createCanvasContext(props.canvasId, component)
  signatureCtx.setStrokeStyle('#111111')
  signatureCtx.setLineWidth(3)
  signatureCtx.setLineCap('round')
  signatureCtx.setLineJoin('round')
  signatureCtx.draw()
}

function getPoint(event: TouchEvent): { x: number; y: number } {
  const touch = (event.touches[0] ?? event.changedTouches[0]) as unknown as {
    x: number
    y: number
  }
  return { x: touch.x, y: touch.y }
}

async function openEditor() {
  hasInk.value = false
  await measurePreviewExportSize()
  editorVisible.value = true
  await nextTick()
  await setPageOrientation('landscape')
  await measureCanvasSize()
  await nextTick()
  setTimeout(() => initCanvas(), 120)
}

async function closeEditor() {
  editorVisible.value = false
  isDrawing = false
  signatureCtx = null
  await setPageOrientation('portrait')
}

async function cancelEditor() {
  await closeEditor()
}

function handleClear() {
  if (!displayUrl.value && !props.modelValue) {
    return
  }
  displayUrl.value = ''
  localTempPath.value = ''
  hasInk.value = false
  emit('update:modelValue', '')
  emit('clear')
}

function onTouchStart(event: TouchEvent) {
  if (!signatureCtx) {
    initCanvas()
  }
  if (!signatureCtx) {
    return
  }
  isDrawing = true
  const point = getPoint(event)
  lastPoint = point
  signatureCtx.beginPath()
  signatureCtx.moveTo(point.x, point.y)
}

function onTouchMove(event: TouchEvent) {
  if (!signatureCtx || !isDrawing) {
    return
  }
  const point = getPoint(event)
  // 对齐旧版 newsignature：绘制时 lineWidth 5（initCanvas 仍为 3）
  signatureCtx.setLineWidth(5)
  signatureCtx.moveTo(lastPoint.x, lastPoint.y)
  signatureCtx.lineTo(point.x, point.y)
  signatureCtx.stroke()
  signatureCtx.draw(true)
  lastPoint = point
  hasInk.value = true
}

function onTouchEnd() {
  isDrawing = false
}

function exportTempPath(): Promise<string> {
  return new Promise((resolve, reject) => {
    const component = getComponentInstance()
    if (!component || !hasInk.value) {
      reject(new Error('empty signature'))
      return
    }
    const info = uni.getSystemInfoSync()
    const pixelRatio = info.pixelRatio || 2
    const exportWidth =
      previewExportWidth.value > 0
        ? Math.floor(previewExportWidth.value * pixelRatio)
        : canvasWidthPx.value
    const exportHeight =
      previewExportHeight.value > 0
        ? Math.floor(previewExportHeight.value * pixelRatio)
        : canvasHeightPx.value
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
        canvasId: props.canvasId,
        width: canvasWidthPx.value,
        height: canvasHeightPx.value,
        destWidth: exportWidth,
        destHeight: exportHeight,
        fileType: 'png',
        success: (result) => resolve(result.tempFilePath),
        fail: reject
      },
      component
    )
  })
}

async function confirmEditor() {
  if (!hasInk.value) {
    uni.showToast({ title: t('common.signatureRequired'), icon: 'none' })
    return
  }
  try {
    const tempPath = await exportTempPath()
    localTempPath.value = tempPath
    displayUrl.value = tempPath
    emit('update:modelValue', tempPath)
    await closeEditor()
  } catch {
    uni.showToast({ title: t('common.signatureFailed'), icon: 'none' })
  }
}

function getValueForSubmit(): string {
  return displayUrl.value || props.modelValue || ''
}

function isSigned(): boolean {
  return Boolean(displayUrl.value || props.modelValue)
}

defineExpose({
  getValueForSubmit,
  isSigned,
  clear: handleClear
})

onMounted(() => {
  displayUrl.value = props.modelValue || ''
  void nextTick(() => {
    void measurePreviewExportSize()
  })
})

onUnmounted(() => {
  if (editorVisible.value) {
    void setPageOrientation('portrait')
  }
})
</script>

<style scoped lang="scss">
.signature-pad {
  &__box {
    position: relative;
    min-height: 240rpx;
    padding: 30rpx;
    overflow: hidden;
    background: #f9fafb;
    border: 2rpx dashed #e5e7eb;
    border-radius: 8rpx;
    box-sizing: border-box;
  }

  &__content {
    position: relative;
    width: 100%;
    height: 180rpx;
    overflow: hidden;
    border-radius: 8rpx;
  }

  &__watermark {
    position: absolute;
    inset: 0;
    z-index: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24rpx;
    font-size: 40rpx;
    font-weight: 500;
    color: rgba(229, 231, 235, 0.9);
    line-height: 1.2;
    text-align: center;
    pointer-events: none;
  }

  &__preview {
    position: relative;
    z-index: 1;
    display: block;
    width: 100%;
    height: 100%;
  }

  &__placeholder {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
  }

  &__placeholder-en {
    font-size: 52rpx;
    font-weight: 500;
    font-family: Georgia, 'Times New Roman', serif;
    color: #e8e8e8;
    line-height: 74rpx;
  }

  &__placeholder-cn {
    font-size: 52rpx;
    font-weight: 600;
    color: #e8e8e8;
    line-height: 74rpx;
  }

  &__icon {
    position: absolute;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(255, 255, 255, 0.8);
    border-radius: 9999rpx;
    box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.06);

    &--expand {
      top: 15rpx;
      right: 15rpx;
      width: 56rpx;
      height: 56rpx;
    }

    &--clear {
      right: 15rpx;
      bottom: 15rpx;
      width: 56rpx;
      height: 56rpx;
    }
  }

  &__editor {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 10000;
    display: flex;
    flex-direction: column;
    width: 100vw;
    height: 100vh;
    overflow: hidden;
    background: #fff;
  }

  &__canvas-wrap {
    position: relative;
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 0;
    overflow: hidden;
    padding: 25px 20px 0;
    box-sizing: border-box;
  }

  &__canvas-box {
    position: relative;
    flex-shrink: 0;
  }

  &__canvas {
    display: block;
    background: #fff;
    border: 2rpx solid #e5e7eb;
    border-radius: 8rpx;
  }

  &__canvas-hint {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    pointer-events: none;
  }

  &__hint {
    font-size: 40rpx;
    font-weight: 500;
    color: #e8e8e8;
    line-height: 1.4;
  }

  &__editor-footer {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    gap: 24px;
    min-height: 68px;
    padding: 12px 24px calc(12px + env(safe-area-inset-bottom));
    background: #fff;
    box-sizing: border-box;
  }

  &__footer-btn {
    width: 148px;
    height: 44px;
    padding: 0;
    margin: 0;
    font-size: 16px;
    line-height: 44px;
    color: #2a3f54;
    text-align: center;
    background: #fff;
    border: 1px solid #2a3f54;
    border-radius: 6px;
    box-sizing: border-box;

    &::after {
      border: none;
    }

    &--primary {
      color: #fff;
      background: #2a3f54;
      border-color: #2a3f54;
    }
  }
}
</style>
