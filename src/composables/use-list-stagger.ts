import { getCurrentScope, nextTick, onScopeDispose, ref, watch, type Ref } from 'vue'

const STAGGER_CLEANUP_MS = 720

/** 骨架消失后内容区淡入 */
export function useContentFade(ready: Ref<boolean>) {
  const fadeActive = ref(false)

  watch(
    ready,
    (isReady) => {
      if (!isReady) {
        fadeActive.value = false
        return
      }
      fadeActive.value = false
      void nextTick(() => {
        fadeActive.value = true
      })
    },
    { immediate: true }
  )

  return { fadeActive }
}

/**
 * 列表首次展示交错入场；播放后移除 stagger 类，避免分页/刷新子项重复动画。
 */
export function useListStagger(ready: Ref<boolean>) {
  const listStaggerEnabled = ref(false)
  const listEnterActive = ref(false)
  let hasPlayed = false
  let staggerTimer: ReturnType<typeof setTimeout> | null = null

  if (getCurrentScope()) {
    onScopeDispose(() => {
      if (staggerTimer) {
        clearTimeout(staggerTimer)
        staggerTimer = null
      }
    })
  }

  watch(
    ready,
    (isReady) => {
      if (!isReady || hasPlayed) {
        return
      }
      hasPlayed = true
      listStaggerEnabled.value = true
      listEnterActive.value = false
      void nextTick(() => {
        listEnterActive.value = true
        if (staggerTimer) {
          clearTimeout(staggerTimer)
        }
        staggerTimer = setTimeout(() => {
          listStaggerEnabled.value = false
          staggerTimer = null
        }, STAGGER_CLEANUP_MS)
      })
    },
    { immediate: true }
  )

  return { listStaggerEnabled, listEnterActive }
}
