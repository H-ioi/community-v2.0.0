/**
 * 分页列表能力。
 */
import { computed, getCurrentScope, onScopeDispose, ref, shallowRef } from 'vue'
import { useI18n } from 'vue-i18n'

interface PaginationOptions {
  pageSize?: number
}

export function usePagination<T>(options: PaginationOptions = {}) {
  const { t } = useI18n()
  const pageSize = options.pageSize ?? 10
  const page = ref(1)
  const total = ref(0)
  const list = shallowRef<T[]>([])
  const loading = ref(false)
  const finished = ref(false)
  const error = ref('')
  let disposed = false

  if (getCurrentScope()) {
    onScopeDispose(() => {
      disposed = true
    })
  }

  const isEmpty = computed(() => !loading.value && list.value.length === 0 && !error.value)

  async function loadPage(
    fetcher: (page: number, pageSize: number) => Promise<{ list: T[]; total: number }>
  ) {
    if (loading.value || finished.value) {
      return
    }

    loading.value = true
    error.value = ''
    try {
      const result = await fetcher(page.value, pageSize)
      if (disposed) {
        return
      }
      list.value = page.value === 1 ? result.list : [...list.value, ...result.list]
      total.value = result.total
      finished.value = list.value.length >= result.total
      if (!finished.value) {
        page.value += 1
      }
    } catch (err) {
      if (!disposed) {
        error.value = err instanceof Error ? err.message : t('common.loadFailed')
      }
    } finally {
      if (!disposed) {
        loading.value = false
      }
    }
  }

  function refresh(
    fetcher: (page: number, pageSize: number) => Promise<{ list: T[]; total: number }>
  ) {
    page.value = 1
    finished.value = false
    list.value = []
    return loadPage(fetcher)
  }

  function reset() {
    page.value = 1
    total.value = 0
    list.value = []
    loading.value = false
    finished.value = false
    error.value = ''
  }

  return {
    page,
    pageSize,
    total,
    list,
    loading,
    finished,
    error,
    isEmpty,
    loadPage,
    refresh,
    reset
  }
}
