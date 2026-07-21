<template>
  <view class="article-document-page">
    <page-nav-bar :title="pageTitle || t('nav.articleDocumentTitle')" variant="light" />

    <page-skeleton v-if="loading && !article" />

    <error-state
      v-else-if="error && !article"
      :title="t('home.loadError')"
      :description="error"
      @retry="loadArticle" />

    <empty-state
      v-else-if="article && !hasContent"
      :title="t('home.articleNoContent')"
      :action-text="t('home.retry')"
      @action="loadArticle" />

    <scroll-view
      v-else-if="article"
      class="article-document-page__scroll"
      scroll-y
      :class="pageEnterClass"
      :show-scrollbar="false">
      <rich-text v-if="isHtmlContent" class="article-document-page__content" :nodes="contentText" />
      <text v-else class="article-document-page__content article-document-page__content--plain">
        {{ contentText }}
      </text>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { contentApi } from '@/api'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { usePageEnter } from '@/composables/use-page-enter'
import type { ArticleDetail } from '@/types/modules/content'
import { authNavigate } from '@/utils/auth-router'
import { pickLocalized as pickLocalizedText } from '@/utils/modules/locale-text'
import { getMediaUrl } from '@/utils/modules/media'
import { sanitizeHtml } from '@/utils/sanitize-html'
import { onLoad, onShareAppMessage, onShareTimeline, onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const HTML_CONTENT_PATTERN = /<[a-z][\s\S]*>/i
const DEFAULT_SHARE_IMAGE = getMediaUrl('share.jpg')

function pickArticleContent(locale: string, article: ArticleDetail): string {
  const cnContent = article.cnContent ?? article.cn_content ?? article.content
  const enContent = article.enContent ?? article.en_content
  return pickLocalizedText(locale, cnContent, enContent)
}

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

const { t, locale } = useI18n()

const articleId = ref('')
const article = ref<ArticleDetail | null>(null)
const pageTitle = ref('')
const loading = ref(false)
const error = ref('')

const contentText = computed(() => {
  if (!article.value) {
    return ''
  }
  const raw = pickArticleContent(locale.value, article.value)
  return sanitizeHtml(raw)
})

const hasContent = computed(() => contentText.value.trim().length > 0)
const isHtmlContent = computed(() => HTML_CONTENT_PATTERN.test(contentText.value))

const contentReady = computed(() => Boolean(article.value) && !loading.value && hasContent.value)
const { pageEnterClass } = usePageEnter('slide-right', contentReady)

function redirectToWebView(url: string) {
  authNavigate({
    url: '/pages/common/web-view',
    query: { url },
    method: 'redirectTo'
  })
}

async function loadArticle() {
  if (!articleId.value) {
    error.value = t('home.loadError')
    return
  }
  loading.value = true
  error.value = ''
  try {
    const response = await contentApi.articleById.get(articleId.value)
    if (response.code !== 0 || !response.data) {
      throw new Error(response.message || t('home.loadError'))
    }
    const wechatUrl = pickArticleWechatUrl(response.data)
    if (wechatUrl) {
      redirectToWebView(wechatUrl)
      return
    }
    article.value = response.data
    pageTitle.value = pickArticleTitle(locale.value, response.data)
  } catch (loadError) {
    article.value = null
    error.value = loadError instanceof Error ? loadError.message : t('home.loadError')
  } finally {
    loading.value = false
  }
}

function getSharePayload() {
  if (!article.value || !articleId.value) {
    return {
      title: t('home.shareTitle'),
      path: '/pages/home/index',
      imageUrl: DEFAULT_SHARE_IMAGE
    }
  }
  return {
    title: pageTitle.value || t('home.shareTitle'),
    path: `/pages/article/document?content=${articleId.value}&share=1`,
    imageUrl: pickArticleImage(article.value) || DEFAULT_SHARE_IMAGE
  }
}

onLoad((query) => {
  articleId.value = typeof query?.content === 'string' ? query.content : ''
  void loadArticle()
})

onShow(() => {
  uni.setNavigationBarTitle({ title: pageTitle.value || t('nav.articleDocumentTitle') })
})

onShareAppMessage(() => getSharePayload())

onShareTimeline(() => {
  const payload = getSharePayload()
  return {
    title: payload.title,
    query: `content=${articleId.value}&share=1`,
    imageUrl: payload.imageUrl
  }
})
</script>

<style scoped lang="scss">
.article-document-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #fff;

  &__scroll {
    flex: 1;
    height: 0;
    padding: 20rpx 30rpx;
    box-sizing: border-box;
  }

  &__content {
    display: block;
    width: 100%;
    font-size: 28rpx;
    line-height: 1.6;
    color: #333;

    &--plain {
      white-space: pre-wrap;
      text-indent: 2em;
    }
  }
}
</style>
