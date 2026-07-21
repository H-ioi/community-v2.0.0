<template>
  <view class="entry-qrcode">
    <image
      v-if="isImageSource"
      class="entry-qrcode__image"
      :src="text"
      :style="canvasStyle"
      mode="aspectFit" />
    <canvas
      v-else
      :canvas-id="canvasId"
      class="entry-qrcode__canvas"
      :style="canvasStyle"
      :width="sizePx"
      :height="sizePx" />
  </view>
</template>

<script setup lang="ts">
// @ts-expect-error weapp-qrcode has no bundled types
import drawQrcode from 'weapp-qrcode'

import { getWindowMetrics } from '@/utils/modules/platform'
import { computed, getCurrentInstance, nextTick, onMounted, watch } from 'vue'

function getEntryQrcodeSizePx(sizeRpx = 276): number {
  const windowWidth = getWindowMetrics().windowWidth
  return Math.max(120, Math.round((sizeRpx / 750) * windowWidth))
}

function drawEntryQrcode(options: {
  canvasId: string
  text: string
  componentInstance: unknown
  sizePx: number
}) {
  const ctx = uni.createCanvasContext(
    options.canvasId,
    options.componentInstance as Parameters<typeof uni.createCanvasContext>[1]
  )
  drawQrcode({
    width: options.sizePx,
    height: options.sizePx,
    canvasId: options.canvasId,
    ctx,
    text: options.text
  })
}

const props = withDefaults(
  defineProps<{
    text: string
    canvasId?: string
    sizeRpx?: number
  }>(),
  {
    canvasId: 'entryQrcode',
    sizeRpx: 276
  }
)

const instance = getCurrentInstance()
const sizePx = computed(() => getEntryQrcodeSizePx(props.sizeRpx))
// 后端可能直接返回二维码图片 URL，否则用 text 本地 canvas 绘制
const isImageSource = computed(
  () => /^https?:\/\//.test(props.text) || props.text.startsWith('data:image')
)

const canvasStyle = computed(() => ({
  width: `${props.sizeRpx}rpx`,
  height: `${props.sizeRpx}rpx`
}))

function renderQrCode() {
  if (!props.text || isImageSource.value || !instance?.proxy) {
    return
  }
  drawEntryQrcode({
    canvasId: props.canvasId,
    text: props.text,
    componentInstance: instance.proxy,
    sizePx: sizePx.value
  })
}

async function scheduleRenderQrCode() {
  await nextTick()
  renderQrCode()
}

watch(
  () => props.text,
  () => {
    if (!isImageSource.value) {
      void scheduleRenderQrCode()
    }
  }
)

onMounted(() => {
  if (!isImageSource.value) {
    void scheduleRenderQrCode()
  }
})
</script>

<style scoped lang="scss">
.entry-qrcode {
  display: flex;
  align-items: center;
  justify-content: center;

  &__image,
  &__canvas {
    display: block;
  }
}
</style>
