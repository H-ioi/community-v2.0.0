<template>
  <view
    class="error-state"
    :class="animated ? ['motion-enter-scale', { 'motion-enter-active': enterActive }] : undefined">
    <text class="error-state__icon">{{ icon }}</text>
    <text class="error-state__title">{{ resolvedTitle }}</text>
    <text v-if="resolvedDescription" class="error-state__desc">{{ resolvedDescription }}</text>
    <button class="error-state__action motion-pressable" size="mini" @tap="$emit('retry')">
      {{ resolvedActionText }}
    </button>
  </view>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

// 通用错态：默认 publicGate.errorState* 文案 + 重试；业务标题/详情由父页覆盖
const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
    actionText?: string
    icon?: string
    animated?: boolean
  }>(),
  {
    title: '',
    description: '',
    actionText: '',
    icon: '⚠️',
    animated: false
  }
)

const { t } = useI18n()

const resolvedTitle = computed(() => props.title || t('publicGate.errorStateTitle'))
const resolvedDescription = computed(
  () => props.description || t('publicGate.errorStateDescription')
)
const resolvedActionText = computed(() => props.actionText || t('publicGate.errorStateRetry'))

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
  /** 用户点击重试；组件不内置 API，由父页处理 */
  retry: []
}>()
</script>

<style scoped lang="scss">
.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 80rpx 32rpx;
  text-align: center;

  &__icon {
    font-size: 64rpx;
    margin-bottom: 24rpx;
  }

  &__title {
    font-size: 30rpx;
    color: #374151;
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
