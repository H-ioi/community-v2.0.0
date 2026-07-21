/**
 * 消息中心（客服帮助 QA）编排。
 * 对齐旧 `pages/message/index`。
 */
import { messageApi } from '@/api'
import { useAuth } from '@/composables/use-auth'
import { CUSTOMER_SERVICE_PAGE } from '@/composables/use-customer-service'
import { useStudentContext } from '@/composables/use-student-context'
import type { MessageQaItem, MessageQaTag } from '@/types/modules/message'
import { authNavigate, authNavigateTo } from '@/composables/auth-router'
import { LOGIN_PAGE } from '@/utils/modules/auth-path'
import { sanitizeHtml } from '@/utils/sanitize-html'
import { setNavDirection } from '@/utils/storage'
import { onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

export { MESSAGE_INDEX_PAGE as MESSAGE_PAGE } from '@/composables/use-customer-service'

function pickLocalizedText(locale: string, cn?: string, en?: string): string {
  if (locale === 'zh-CN') {
    return cn || en || ''
  }
  return en || cn || ''
}

function toAnswerHtml(text: string): string {
  return text.replace(/(\r\n|\n|\r)/g, '<br/>')
}

export function useMessageCenter() {
  const { t, locale } = useI18n()
  const { isLoggedIn } = useAuth()
  const { currentStudent } = useStudentContext()

  const tags = ref<MessageQaTag[]>([])
  const qaList = ref<MessageQaItem[]>([])
  const currentTagId = ref<string | number | null>(null)
  const activeQuestionId = ref<string | number | null>(null)
  const showServiceCard = ref(false)
  const loadingTags = ref(false)
  const loadingQa = ref(false)
  const error = ref('')

  const pageTitle = computed(() => {
    if (!isLoggedIn.value) {
      return t('message.title')
    }
    const student = currentStudent.value
    const name = student?.en_name || student?.cn_name || student?.name || ''
    return name ? `${t('message.goodMorning')}${name}` : t('message.title')
  })

  const showServiceSection = computed(() => showServiceCard.value || tags.value.length === 0)

  const activeAnswerHtml = computed(() => {
    if (activeQuestionId.value == null) {
      return ''
    }
    const item = qaList.value.find((row) => row.id === activeQuestionId.value)
    if (!item) {
      return ''
    }
    const cn = item.cn_answer || ''
    const en = item.en_answer || ''
    const text = pickLocalizedText(locale.value, cn, en)
    return sanitizeHtml(toAnswerHtml(text))
  })

  function localizeTag(tag: MessageQaTag): string {
    return pickLocalizedText(locale.value, tag.name, tag.en_name)
  }

  function localizeQuestion(item: MessageQaItem): string {
    return pickLocalizedText(locale.value, item.cn_question, item.en_question)
  }

  async function loadTags() {
    loadingTags.value = true
    error.value = ''
    try {
      const response = await messageApi.tags.get()
      if (response.code !== 0) {
        throw new Error(response.message || t('message.loadError'))
      }
      tags.value = Array.isArray(response.data) ? response.data : []
    } catch (loadError) {
      error.value = loadError instanceof Error ? loadError.message : t('message.loadError')
      tags.value = []
    } finally {
      loadingTags.value = false
    }
  }

  async function loadQa(tagId: string | number) {
    loadingQa.value = true
    error.value = ''
    try {
      const response = await messageApi.qa.get(tagId)
      if (response.code !== 0) {
        throw new Error(response.message || t('message.loadError'))
      }
      qaList.value = Array.isArray(response.data) ? response.data : []
      currentTagId.value = tagId
    } catch (loadError) {
      error.value = loadError instanceof Error ? loadError.message : t('message.loadError')
      qaList.value = []
    } finally {
      loadingQa.value = false
    }
  }

  async function handleTagTap(tag: MessageQaTag) {
    currentTagId.value = null
    showServiceCard.value = false
    activeQuestionId.value = null
    await loadQa(tag.id)
  }

  function handleQuestionTap(item: MessageQaItem) {
    activeQuestionId.value = item.id
    showServiceCard.value = false
  }

  function handleFindService() {
    activeQuestionId.value = null
    if (!isLoggedIn.value) {
      uni.showModal({
        title: '',
        content: t('message.pleaseSignIn'),
        confirmText: t('message.login'),
        cancelText: t('message.cancel'),
        success: (result) => {
          if (!result.confirm) {
            return
          }
          setNavDirection('forward')
          authNavigateTo(LOGIN_PAGE)
        }
      })
      return
    }
    showServiceCard.value = true
  }

  function handleOpenCustomerService() {
    if (!isLoggedIn.value) {
      return
    }
    authNavigate({
      url: CUSTOMER_SERVICE_PAGE,
      requireAuth: true,
      query: {
        tag_id: currentTagId.value != null ? String(currentTagId.value) : undefined
      }
    })
  }

  function goLogin() {
    setNavDirection('forward')
    authNavigateTo(LOGIN_PAGE)
  }

  async function refreshPage() {
    activeQuestionId.value = null
    showServiceCard.value = false
    currentTagId.value = null
    qaList.value = []
    await loadTags()
  }

  onShow(() => {
    uni.setNavigationBarTitle({ title: pageTitle.value })
    void loadTags()
  })

  return {
    tags,
    qaList,
    currentTagId,
    activeQuestionId,
    showServiceSection,
    activeAnswerHtml,
    loadingTags,
    loadingQa,
    error,
    pageTitle,
    localizeTag,
    localizeQuestion,
    handleTagTap,
    handleQuestionTap,
    handleFindService,
    handleOpenCustomerService,
    goLogin,
    refreshPage,
    isLoggedIn
  }
}
