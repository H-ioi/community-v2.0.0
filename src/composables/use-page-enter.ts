import { onShow } from '@dcloudio/uni-app'
import { computed, nextTick, onMounted, ref, watch, type Ref } from 'vue'
import { consumeNavDirection } from '@/composables/auth-router'

export type PageEnterVariant =
  'fade' | 'slide-up' | 'slide-right' | 'slide-left' | 'slide-down' | 'scale' | 'none'

/**
 * 页面内容入场动效。
 * 默认映射：Tab 页 fade；auth/modal slide-up；push 子页 slide-right。
 * navigateBack 时 slide-right → slide-left、slide-up → slide-down 反向入场。
 * Tab 页 onShow 重播；push 页 onMounted 播放。传入 when 时等内容就绪再播。
 */
export function usePageEnter(variant: PageEnterVariant = 'fade', when?: Ref<boolean>) {
  const active = ref(false)
  const enterVariant = ref<PageEnterVariant>(variant)
  let skipNextOnShow = false

  const pageEnterClass = computed(() => {
    if (enterVariant.value === 'none') {
      return ''
    }
    const base = `motion-enter-${enterVariant.value}`
    return active.value ? `${base} motion-enter-active` : base
  })

  function resolveEnterVariant(direction: 'forward' | 'back'): PageEnterVariant {
    if (direction === 'back') {
      if (variant === 'slide-right') {
        return 'slide-left'
      }
      if (variant === 'slide-up') {
        return 'slide-down'
      }
    }
    return variant
  }

  function playEnter() {
    if (variant === 'none') {
      return
    }
    if (when && !when.value) {
      return
    }
    enterVariant.value = resolveEnterVariant(consumeNavDirection())
    active.value = false
    void nextTick(() => {
      active.value = true
    })
  }

  function playEnterOncePerCycle() {
    skipNextOnShow = true
    playEnter()
  }

  if (when) {
    watch(
      when,
      (ready) => {
        if (ready) {
          playEnterOncePerCycle()
        }
      },
      { immediate: true }
    )
  } else {
    onMounted(playEnterOncePerCycle)
  }

  onShow(() => {
    if (skipNextOnShow) {
      skipNextOnShow = false
      return
    }
    if (when && !when.value) {
      return
    }
    playEnter()
  })

  return { pageEnterClass, active }
}
