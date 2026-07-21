/**
 * 在线客服编排：WebSocket 会话、离线消息、本地历史缓存。
 * 在已登录页调用 `initSession(parentId, phone, tagId?)`，并 `bindLifecycle` 处理重连。
 */
import { customerServiceApi } from '@/api'
import type {
  CustomerChatMessage,
  CustomerMessageType,
  WxUserProfile
} from '@/types/modules/customer-service'
import { getMediaUrl } from '@/utils/modules/media'
import { onHide, onShow, onUnload } from '@dcloudio/uni-app'
import { computed, nextTick, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const WS_BASE = import.meta.env.VITE_API_CUSTOMER_SERVICE_WS_URL

type MessageHandler = (message: CustomerChatMessage) => void

class CustomerServiceClient {
  private parentId: string
  private username: string
  private tagId?: string | number
  private storageKey: string
  private waiterId: number | null = null
  private waiterName: string | null = null
  private socketTask: UniNamespace.SocketTask | null = null
  private connected = false
  private onMessage: MessageHandler | null = null

  constructor(parentId: string, username: string, tagId?: string | number) {
    this.parentId = parentId
    this.username = username
    this.tagId = tagId
    this.storageKey = `customerService_${parentId}`
  }

  async findWaiterIdByTag() {
    if (!this.tagId) {
      return
    }
    const response = await customerServiceApi.onlineCs.get(this.tagId)
    const onlineList = (response.data ?? []).filter((item) => item.online)
    if (onlineList.length === 0) {
      return
    }
    const index = Math.floor(Math.random() * onlineList.length)
    const waiter = onlineList[index]
    this.waiterId = waiter.waiter_id
    this.waiterName = waiter.waiter_name
  }

  isOpen() {
    return this.connected && this.socketTask !== null
  }

  getWaiterId() {
    return this.waiterId
  }

  getWaiterName() {
    return this.waiterName
  }

  bindOnMessage(handler: MessageHandler) {
    this.onMessage = handler
  }

  async relink() {
    await this.link()
  }

  async link() {
    if (this.isOpen()) {
      return
    }
    const waiterParam = this.waiterId ? `&waiterId=${this.waiterId}` : ''
    const url = `${WS_BASE}/channel?parentId=${this.parentId}&username=${encodeURIComponent(this.username)}${waiterParam}`

    await new Promise<void>((resolve, reject) => {
      this.socketTask = uni.connectSocket({
        url,
        success: () => resolve(),
        fail: (error) => reject(error)
      })
    })

    const socketTask = this.socketTask
    if (!socketTask) {
      return
    }

    socketTask.onOpen(() => {
      this.connected = true
    })

    socketTask.onMessage((event) => {
      let payload: CustomerChatMessage
      try {
        payload = JSON.parse(String(event.data)) as CustomerChatMessage
      } catch {
        return
      }
      this.handleSocketPayload(payload)
    })

    socketTask.onClose(() => {
      this.connected = false
      this.socketTask = null
      this.waiterId = null
      this.waiterName = null
    })

    socketTask.onError(() => {
      this.connected = false
    })
  }

  private handleSocketPayload(payload: CustomerChatMessage) {
    if (!this.onMessage) {
      return
    }

    if (payload.code === 400) {
      // 无可用坐席
      this.waiterId = null
      this.waiterName = null
      this.onMessage({ type: 'toast', content: 'no_service' })
      return
    }

    if (
      (payload.code === 201 || payload.code === 200) &&
      payload.content &&
      typeof payload.content === 'object'
    ) {
      // 分配坐席成功
      const content = payload.content as { waiterId?: number; waiterName?: string }
      if (content.waiterId) {
        this.waiterId = content.waiterId
      }
      if (content.waiterName) {
        this.waiterName = content.waiterName
      }
      this.onMessage({
        type: 'toast',
        content: `${this.waiterName ?? ''}serve_you`
      })
      return
    }

    if (payload.code === 300) {
      // 坐席离线，清空后尝试换绑
      this.onMessage({
        type: 'toast',
        content: `${this.waiterName ?? ''}offline`
      })
      this.waiterId = null
      this.waiterName = null
      void this.rebindWaiter()
      return
    }

    if (payload.code === 0) {
      this.onMessage(payload)
      return
    }

    if (payload.code === 404) {
      // 会话失效，触发 rebindWaiter
      this.onMessage({
        type: 'toast',
        content: `${this.waiterName ?? ''}offline_relink`
      })
      void this.rebindWaiter()
    }
  }

  private async rebindWaiter() {
    const response = await customerServiceApi.rebindWaiter.get(this.parentId)
    const status = response.data?.status
    if (status !== undefined && status !== 200) {
      this.onMessage?.({ type: 'toast', content: 'no_service' })
      this.close()
    }
  }

  close() {
    if (this.socketTask) {
      this.socketTask.close({})
      this.socketTask = null
    }
    this.connected = false
    this.waiterId = null
    this.waiterName = null
  }

  send(message: CustomerChatMessage) {
    if (!this.isOpen() || !this.waiterId || !this.socketTask) {
      return Promise.resolve(false)
    }

    const payload: CustomerChatMessage = {
      ...message,
      to: String(this.waiterId),
      from: String(message.from ?? this.parentId)
    }

    return new Promise<boolean>((resolve) => {
      this.socketTask?.send({
        data: JSON.stringify(payload),
        success: () => resolve(true),
        fail: () => resolve(false)
      })
    })
  }

  saveMessage(message: CustomerChatMessage) {
    const stored = uni.getStorageSync(this.storageKey) as CustomerChatMessage[] | ''
    const list = Array.isArray(stored) ? stored : []
    list.push(message)
    uni.setStorageSync(this.storageKey, list)
  }

  getMessage() {
    const stored = uni.getStorageSync(this.storageKey) as CustomerChatMessage[] | ''
    return Array.isArray(stored) ? stored : []
  }
}

const WX_USER_INFO_KEY = 'cm_wx_user_info'
const SHOW_MSG_ROW = 30
const CS_AVATAR_URL = getMediaUrl('foot_home_on.png')

export const CUSTOMER_SERVICE_PAGE = '/pages/message/customer-service'
export const MESSAGE_INDEX_PAGE = '/pages/message/index'

function isToastMessage(message: CustomerChatMessage) {
  return message.type === 'toast'
}

function isUserMessage(message: CustomerChatMessage) {
  return !isToastMessage(message) && typeof message.content === 'object' && message.content.flag
}

function resolveToastText(message: CustomerChatMessage, t: (key: string) => string) {
  const content = String(message.content ?? '')
  if (content === 'no_service') {
    return t('customerService.noService')
  }
  if (content.endsWith('serve_you')) {
    const name = content.slice(0, -'serve_you'.length)
    return `${name}${t('customerService.serveYou')}`
  }
  if (content.endsWith('offline_relink')) {
    const name = content.slice(0, -'offline_relink'.length)
    return `${name}${t('customerService.offlineRelink')}`
  }
  if (content.endsWith('offline')) {
    const name = content.slice(0, -'offline'.length)
    return `${name}${t('customerService.offline')}`
  }
  return content
}

async function resolveWxUserProfile(
  fallbackName: string,
  prompt: string,
  fallbackAvatar = ''
): Promise<WxUserProfile> {
  const cached = uni.getStorageSync(WX_USER_INFO_KEY) as WxUserProfile | ''
  if (cached && cached.nickName) {
    return cached
  }

  // #ifdef MP-WEIXIN
  const confirmed = await new Promise<boolean>((resolve) => {
    uni.showModal({
      title: '',
      content: prompt,
      showCancel: true,
      success: (result) => resolve(Boolean(result.confirm)),
      fail: () => resolve(false)
    })
  })
  if (!confirmed) {
    return { nickName: fallbackName, avatarUrl: fallbackAvatar }
  }

  const profile = await new Promise<WxUserProfile | null>((resolve) => {
    uni.getUserProfile({
      desc: prompt,
      success: (result) => {
        uni.setStorageSync(WX_USER_INFO_KEY, result.userInfo)
        resolve(result.userInfo)
      },
      fail: () => resolve(null)
    })
  })
  if (profile) {
    return profile
  }
  // #endif

  return { nickName: fallbackName, avatarUrl: fallbackAvatar }
}

export function useCustomerService() {
  const { t } = useI18n()
  const loading = ref(true)
  const initError = ref('')
  const inputText = ref('')
  const sending = ref(false)
  const scrollTop = ref(0)
  const intoView = ref('')
  const allowRelink = ref(false)
  const visibleMessages = ref<CustomerChatMessage[]>([])
  const historyMessages = ref<CustomerChatMessage[]>([])
  const wxUser = ref<WxUserProfile | null>(null)
  const client = ref<CustomerServiceClient | null>(null)
  let scrollTimer: ReturnType<typeof setTimeout> | null = null
  let sessionGeneration = 0

  const displayMessages = computed(() =>
    visibleMessages.value.map((item) => ({
      ...item,
      toastText: isToastMessage(item) ? resolveToastText(item, t) : ''
    }))
  )

  function isSessionActive(generation: number) {
    return generation === sessionGeneration
  }

  function cutHistoryMessages(toTop: boolean) {
    const topObject = visibleMessages.value[0]
    const topId = topObject?.tempId ?? ''
    const row = Math.min(SHOW_MSG_ROW, historyMessages.value.length)
    for (let index = 0; index < row; index += 1) {
      const object = historyMessages.value.pop()
      if (!object) {
        continue
      }
      object.tempId = `T${historyMessages.value.length}`
      visibleMessages.value.unshift(object)
    }
    if (toTop) {
      intoView.value = topId
    }
  }

  async function scrollToBottom() {
    await nextTick()
    if (scrollTimer) {
      clearTimeout(scrollTimer)
    }
    scrollTimer = setTimeout(() => {
      scrollTimer = null
      uni
        .createSelectorQuery()
        .select('#customer-service-scroll-body')
        .boundingClientRect((rect) => {
          if (rect && !Array.isArray(rect) && rect.height) {
            scrollTop.value = rect.height
          }
        })
        .exec()
    }, 100)
  }

  function pushMessage(message: CustomerChatMessage, persist = true) {
    visibleMessages.value.push(message)
    if (!isToastMessage(message) && persist && client.value) {
      client.value.saveMessage(message)
    }
    void scrollToBottom()
  }

  async function loadOfflineMessages(
    parentId: string,
    serviceClient: Pick<CustomerServiceClient, 'saveMessage'>
  ) {
    const response = await customerServiceApi.offlineMessage.get(parentId)
    ;(response.data ?? []).forEach((item) => {
      const message: CustomerChatMessage = {
        code: 0,
        content: {
          avatarUrl: '',
          flag: false,
          message: item.content.content,
          nickname: item.content.csname,
          type: item.content.type
        },
        createdAt: item.sent_at,
        from: item.from_uid,
        to: parentId
      }
      serviceClient.saveMessage(message)
      visibleMessages.value.push(message)
    })
    await scrollToBottom()
  }

  async function initSession(parentId: string, phone: string, tagId?: string | number) {
    const generation = ++sessionGeneration
    loading.value = true
    initError.value = ''
    try {
      const profile = await resolveWxUserProfile(phone, t('customerService.wxProfileRequired'))
      if (!isSessionActive(generation)) {
        return
      }
      wxUser.value = profile

      const serviceClient = new CustomerServiceClient(parentId, phone, tagId)
      client.value = serviceClient
      await serviceClient.findWaiterIdByTag()
      if (!isSessionActive(generation)) {
        serviceClient.close()
        return
      }

      historyMessages.value = serviceClient.getMessage()
      cutHistoryMessages(false)

      serviceClient.bindOnMessage((message) => {
        if (!isSessionActive(generation)) {
          return
        }
        pushMessage(message, !isToastMessage(message))
      })

      await loadOfflineMessages(parentId, serviceClient)
      if (!isSessionActive(generation)) {
        serviceClient.close()
        return
      }
      await serviceClient.link()
    } catch (sessionError) {
      if (!isSessionActive(generation)) {
        return
      }
      initError.value =
        sessionError instanceof Error ? sessionError.message : t('customerService.loadError')
    } finally {
      if (isSessionActive(generation)) {
        loading.value = false
        void scrollToBottom()
      }
    }
  }

  async function sendText() {
    const text = inputText.value.trim()
    if (!text || sending.value || !client.value || !wxUser.value) {
      return
    }
    await sendMessage(text, 'text')
    inputText.value = ''
  }

  async function sendMessage(rawMessage: string, type: CustomerMessageType) {
    const serviceClient = client.value
    const user = wxUser.value
    if (!serviceClient || !user) {
      return
    }

    if (serviceClient.getWaiterId() == null) {
      uni.showToast({
        title: `${t('customerService.noService')}, ${t('customerService.tryAgainLater')}`,
        icon: 'none'
      })
      return
    }
    if (!serviceClient.isOpen()) {
      uni.showToast({ title: t('customerService.networkError'), icon: 'none' })
      return
    }

    let messageBody = rawMessage
    if (type === 'img') {
      messageBody = rawMessage.replace(/[\r\n]/g, '')
    }

    const payload: CustomerChatMessage = {
      from: '',
      content: {
        nickname: user.nickName,
        avatarUrl: user.avatarUrl,
        type,
        message: messageBody,
        flag: true
      }
    }

    sending.value = true
    try {
      const sent = await serviceClient.send(payload)
      if (sent) {
        pushMessage(payload)
      }
    } finally {
      sending.value = false
      await scrollToBottom()
    }
  }

  async function chooseImage() {
    if (sending.value) {
      return
    }
    uni.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: async (result) => {
        const filePath = result.tempFilePaths[0]
        if (!filePath) {
          return
        }
        sending.value = true
        try {
          const imageUrl = await customerServiceApi.uploadChatImage.post(filePath)
          if (!imageUrl) {
            uni.showToast({ title: t('customerService.networkError'), icon: 'none' })
            return
          }
          await sendMessage(imageUrl, 'imgUrl')
        } finally {
          sending.value = false
        }
      }
    })
  }

  function loadMoreHistory() {
    cutHistoryMessages(true)
  }

  function previewImage(url: string) {
    uni.previewImage({
      current: url,
      urls: [url]
    })
  }

  function bindLifecycle(parentId: string, _phone: string) {
    onShow(async () => {
      if (allowRelink.value && client.value) {
        await client.value.relink()
        allowRelink.value = false
        if (parentId) {
          await loadOfflineMessages(parentId, client.value)
        }
        await scrollToBottom()
      }
    })

    onHide(() => {
      allowRelink.value = true
    })

    onUnload(() => {
      sessionGeneration += 1
      if (scrollTimer) {
        clearTimeout(scrollTimer)
        scrollTimer = null
      }
      client.value?.close()
    })
  }

  return {
    loading,
    initError,
    inputText,
    sending,
    scrollTop,
    intoView,
    displayMessages,
    csAvatarUrl: CS_AVATAR_URL,
    initSession,
    sendText,
    chooseImage,
    loadMoreHistory,
    previewImage,
    bindLifecycle,
    isToastMessage,
    isUserMessage
  }
}
