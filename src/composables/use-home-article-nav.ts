import { authNavigate } from '@/utils/auth-router'

export interface HomeArticleNavInput {
  id?: string | number
  wechatUrl?: string
  wechat_url?: string
  /** commonView：无文章 id、仅外链时直开通用 web-view */
  url?: string
}

/** 对齐旧 `goArticle`：外链走 newwebView，站内富文本走 newdocument；无 id 仅 url 走 commonView。 */
export function navigateToHomeArticle(article: HomeArticleNavInput) {
  const articleId = String(article.id ?? '').trim()
  const directUrl = String(article.url ?? '').trim()
  const wechatUrl = String(article.wechat_url ?? article.wechatUrl ?? '').trim()

  if (!articleId && directUrl) {
    authNavigate({
      url: '/pages/common/web-view',
      query: { url: directUrl }
    })
    return
  }

  if (!articleId) {
    return
  }

  if (wechatUrl) {
    authNavigate({
      url: '/pages/article/newwebView',
      query: { content: articleId, url: wechatUrl }
    })
    return
  }

  authNavigate({
    url: '/pages/article/newdocument',
    query: { content: articleId }
  })
}
