import { nextTick, ref, watch, type Ref } from 'vue'

/**
 * 弹层/遮罩入场：v-if 挂载后 nextTick 加 active class，与 usePageEnter 同模式。
 */
export function useOverlayEnter(visible: Ref<boolean>, activeClass = 'motion-overlay-active') {
  const overlayActive = ref(false)

  watch(
    visible,
    (show) => {
      if (show) {
        overlayActive.value = false
        void nextTick(() => {
          overlayActive.value = true
        })
        return
      }
      overlayActive.value = false
    },
    { immediate: true }
  )

  const overlayActiveClass = activeClass

  return { overlayActive, overlayActiveClass }
}
