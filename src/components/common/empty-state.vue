<template>
  <view
    class="empty-state"
    :class="animated ? ['motion-enter-scale', { 'motion-enter-active': enterActive }] : undefined">
    <image v-if="showImage" class="empty-state__image" :src="imageSrc" mode="widthFix" alt="" />
    <text v-else class="empty-state__icon">{{ icon }}</text>
    <text class="empty-state__title">{{ title }}</text>
    <text v-if="description" class="empty-state__desc">{{ description }}</text>
    <button
      v-if="actionText"
      class="empty-state__action motion-pressable"
      size="mini"
      @tap="$emit('action')">
      {{ actionText }}
    </button>
  </view>
</template>

<script setup lang="ts">
import { getMediaUrl } from '@/utils/modules/media'
import { computed, nextTick, onMounted, ref } from 'vue'

/** 对齐 old `common.getRes('null_list.png')` */
const DEFAULT_EMPTY_IMAGE = getMediaUrl('null_list.png')

// 通用空态：纯展示（无 actionText）或带操作按钮；业务含义由父页通过 props 传入
const props = withDefaults(
  defineProps<{
    title: string
    description?: string
    /** 有值时渲染按钮；点击 emit `action`，由父页处理登录/重试/跳转等 */
    actionText?: string
    /** 自定义 emoji 图标；传入时优先于默认空态图 */
    icon?: string
    /** 自定义空态图 URL；未传 icon 时生效，默认 `null_list.png` */
    image?: string
    /** 列表骨架后的内容区入场动效，错误重试等场景可关 */
    animated?: boolean
  }>(),
  {
    description: '',
    actionText: '',
    icon: '',
    image: '',
    animated: true
  }
)

const showImage = computed(() => !props.icon)
const imageSrc = computed(() => props.image || DEFAULT_EMPTY_IMAGE)

const enterActive = ref(false)

onMounted(() => {
  if (!props.animated) {
    return
  }
  void nextTick(() => {
    enterActive.value = true
  })
})

defineEmits<{
  /** 用户点击操作按钮；组件不内置路由或 API */
  action: []
}>()
</script>

<style scoped lang="scss">
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 80rpx 32rpx;
  text-align: center;

  &__icon {
    font-size: 64rpx;
    margin-bottom: 24rpx;
  }

  &__image {
    width: 320rpx;
    margin-bottom: 28rpx;
    opacity: 0.92;
  }

  &__title {
    font-size: 28rpx;
    color: #57595d;
    font-weight: 500;
    margin-bottom: 12rpx;
  }

  &__desc {
    font-size: 26rpx;
    color: #9ca3af;
    line-height: 1.5;
    margin-bottom: 24rpx;
  }

  &__action {
    margin-top: 8rpx;
  }
}
</style>
