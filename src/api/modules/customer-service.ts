/**
 * 在线客服 REST：在线坐席、离线消息、换绑坐席、聊天图片上传。
 * WebSocket 会话逻辑在 composables/use-customer-service。
 */
import type {
  CustomerOfflineMessage,
  CustomerServiceWaiter
} from '@/types/modules/customer-service'
import { CUSTOMER_SERVICE_BASE, JAVA_BASE } from '@/utils/api-endpoints'
import { legacyNoEncryptOptions } from '@/utils/modules/api-request-options'
import { uploadFileWithPrefix } from '@/utils/modules/file-upload'
import { request } from '@/utils/request'

function unwrapJavaList<T>(payload: unknown): T[] {
  if (!payload || typeof payload !== 'object') {
    return []
  }
  const body = payload as Record<string, unknown>
  if (Array.isArray(body.data)) {
    return body.data as T[]
  }
  const result = body.result
  if (result && typeof result === 'object' && Array.isArray((result as { data?: unknown }).data)) {
    return (result as { data: T[] }).data
  }
  if (Array.isArray(body)) {
    return body as T[]
  }
  return []
}

const customerServiceApi = {
  onlineCs: {
    url: `${JAVA_BASE}/auth/get-online-cs/`,
    name: '在线客服',
    get: async function (this: { url: string }, tagId: number | string) {
      const response = await request<CustomerServiceWaiter[]>({
        url: this.url,
        method: 'GET',
        data: { tag_id: tagId },
        ...legacyNoEncryptOptions()
      })
      return {
        ...response,
        data: Array.isArray(response.data)
          ? response.data
          : unwrapJavaList<CustomerServiceWaiter>(response.data)
      }
    }
  },

  offlineMessage: {
    url: `${JAVA_BASE}/helper/offline-message/`,
    name: '离线消息',
    get: async function (this: { url: string }, userId: string | number) {
      const response = await request<CustomerOfflineMessage[]>({
        url: this.url,
        method: 'GET',
        data: { user_id: userId },
        ...legacyNoEncryptOptions()
      })
      return {
        ...response,
        data: Array.isArray(response.data)
          ? response.data
          : unwrapJavaList<CustomerOfflineMessage>(response.data)
      }
    }
  },

  rebindWaiter: {
    url: `${CUSTOMER_SERVICE_BASE}/rebind-waiter`,
    name: '换绑坐席',
    get: async function (this: { url: string }, userId: string | number) {
      return request<{ status?: number }>({
        url: `${this.url}?userId=${encodeURIComponent(String(userId))}`,
        method: 'GET',
        platform: 'legacy',
        authMode: 'raw',
        noEncrypt: true
      })
    }
  },

  uploadChatImage: {
    name: '上传聊天图片',
    post: (filePath: string) => uploadFileWithPrefix(filePath, 'cs_upload')
  }
}

export default customerServiceApi
