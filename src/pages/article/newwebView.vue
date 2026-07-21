<template>
  <view class="article-webview-page">
    <page-nav-bar :title="pageTitle || t('nav.articleNewWebViewTitle')" variant="light" />

    <page-skeleton v-if="loading && !pageUrl" />

    <error-state
      v-else-if="error && !pageUrl"
      :title="t('home.loadError')"
      :description="error"
      @retry="resolvePageUrl" />

    <empty-state
      v-else-if="!pageUrl"
      :title="t('home.loadError')"
      :description="t('home.webViewNoUrl')" />

    <web-view v-else class="article-webview-page__frame" :src="pageUrl" />
  </view>
</template>

<script setup lang="ts">
import { contentApi } from '@/api'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import type { ArticleDetail } from '@/types/modules/content'
import { pickLocalized as pickLocalizedText } from '@/utils/modules/locale-text'
import { getMediaUrl } from '@/utils/modules/media'
import { onLoad, onShareAppMessage, onShareTimeline, onShow } from '@dcloudio/uni-app'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

const DEFAULT_SHARE_IMAGE = getMediaUrl('share.jpg')

function pickArticleTitle(locale: string, article: ArticleDetail): string {
  const cnTitle = article.cnTitle ?? article.cn_title
  const enTitle = article.enTitle ?? article.en_title
  return pickLocalizedText(locale, cnTitle, enTitle)
}

function pickArticleImage(article: ArticleDetail): string {
  return String(article.mainImage ?? article.main_image ?? '').trim()
}

function pickArticleWechatUrl(article: ArticleDetail): string {
  return String(article.wechatUrl ?? article.wechat_url ?? '').trim()
}

function decodeRouteUrl(rawUrl: string): string {
  if (!rawUrl) {
    return ''
  }
  try {
    return decodeURIComponent(rawUrl)
  } catch {
    return rawUrl
  }
}

const { t, locale } = useI18n()

const articleId = ref('')
const pageUrl = ref('')
const pageTitle = ref('')
const shareImage = ref('')
const loading = ref(false)
const error = ref('')

function applyArticleMeta(article: ArticleDetail) {
  pageTitle.value = pickArticleTitle(locale.value, article)
  shareImage.value = pickArticleImage(article)
}

async function resolvePageUrl() {
  const directUrl = pageUrl.value.trim()
  if (!directUrl && !articleId.value) {
    return
  }

  loading.value = true
  error.value = ''
  try {
    if (articleId.value) {
      const response = await contentApi.articleById.get(articleId.value)
      if (response.code !== 0 || !response.data) {
        throw new Error(response.message || t('home.loadError'))
      }
      applyArticleMeta(response.data)
      if (!directUrl) {
        const wechatUrl = pickArticleWechatUrl(response.data)
        if (!wechatUrl) {
          throw new Error(t('home.webViewNoUrl'))
        }
        pageUrl.value = wechatUrl
      }
    }
  } catch (loadError) {
    if (!directUrl) {
      pageUrl.value = ''
    }
    error.value = loadError instanceof Error ? loadError.message : t('home.loadError')
  } finally {
    loading.value = false
  }
}

function getSharePayload() {
  if (!articleId.value) {
    return {
      title: t('home.shareTitle'),
      path: '/pages/home/index',
      imageUrl: DEFAULT_SHARE_IMAGE
    }
  }
  const query = pageUrl.value
    ? `content=${articleId.value}&url=${encodeURIComponent(pageUrl.value)}&share=1`
    : `content=${articleId.value}&share=1`
  return {
    title: pageTitle.value || t('home.shareTitle'),
    path: `/pages/article/newwebView?${query}`,
    imageUrl: shareImage.value || DEFAULT_SHARE_IMAGE
  }
}

onLoad((query) => {
  articleId.value = typeof query?.content === 'string' ? query.content : ''
  const rawUrl = typeof query?.url === 'string' ? query.url : ''
  pageUrl.value = decodeRouteUrl(rawUrl)
  void resolvePageUrl()
})

onShow(() => {
  uni.setNavigationBarTitle({ title: pageTitle.value || t('nav.articleNewWebViewTitle') })
})

onShareAppMessage(() => getSharePayload())

onShareTimeline(() => {
  const payload = getSharePayload()
  const query = pageUrl.value
    ? `content=${articleId.value}&url=${encodeURIComponent(pageUrl.value)}&share=1`
    : `content=${articleId.value}&share=1`
  return {
    title: payload.title,
    query,
    imageUrl: payload.imageUrl
  }
})
</script>

<style scoped lang="scss">
.article-webview-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #fff;

  &__frame {
    flex: 1;
    width: 100%;
  }
}
</style>
