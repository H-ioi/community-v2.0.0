/**
 * 消息中心 QA（旧 auth/helper 接口）。
 */
import type { MessageQaItem, MessageQaTag } from '@/types/modules/message'
import { API_LOGIN_BASE_URL } from '@/utils/api-endpoints'
import { request } from '@/utils/request'

const messageApi = {
  tags: {
    url: `${API_LOGIN_BASE_URL}/auth/get-tags/`,
    name: 'QA 标签',
    get: async function (this: { url: string }) {
      return request<MessageQaTag[]>({
        url: this.url,
        method: 'GET',
        noEncrypt: true,
        authMode: 'raw'
      })
    }
  },

  qa: {
    url: `${API_LOGIN_BASE_URL}/helper/qa/`,
    name: 'QA 列表',
    get: async function (this: { url: string }, tagId: number | string) {
      return request<MessageQaItem[]>({
        url: this.url,
        method: 'GET',
        data: { tag_id: tagId },
        noEncrypt: true,
        authMode: 'raw'
      })
    }
  }
}

export default messageApi
