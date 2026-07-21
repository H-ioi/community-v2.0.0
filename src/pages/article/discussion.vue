<template>
  <view class="discussion-page">
    <page-nav-bar
      :title="t('nav.discussionDetailTitle')"
      variant="light"
      :auto-back="false"
      @back="goBack" />

    <page-skeleton v-if="loading && !detail" />

    <error-state
      v-else-if="error && !detail"
      :title="t('home.loadError')"
      :description="error"
      @retry="loadDiscussion" />

    <template v-else-if="detail">
      <scroll-view
        class="discussion-page__scroll"
        scroll-y
        :show-scrollbar="false"
        :class="[pageEnterClass, { 'discussion-page__scroll--with-input': canComment }]">
        <view class="discussion-page__body">
          <view class="discussion-page__header">
            <image class="discussion-page__avatar" :src="defaultAvatarUrl" mode="widthFix" />
            <text class="discussion-page__school">{{ schoolName }}</text>
          </view>

          <view class="discussion-page__content">
            <text
              v-for="tag in detail.tags"
              :key="`${tag.cnName}-${tag.enName}`"
              class="discussion-page__tag">
              #{{ locale === 'zh-CN' ? tag.cnName : tag.enName }}
            </text>
            {{ contentText }}
          </view>

          <view v-if="detail.images.length > 0" class="discussion-page__images">
            <image
              v-for="(image, index) in detail.images"
              :key="`${detail.id}-${index}`"
              class="discussion-page__image"
              :src="image"
              mode="aspectFill"
              @tap="previewImage(index)" />
          </view>

          <view v-if="detail.fileList.length > 0" class="discussion-page__files">
            <view
              v-for="(file, index) in detail.fileList"
              :key="`${detail.id}-file-${index}`"
              class="discussion-page__file"
              @tap="openPdfFile(file)">
              {{ fileLabel(file) }}
            </view>
          </view>

          <view class="discussion-page__meta">
            <text class="discussion-page__date">{{ detail.date }}</text>
          </view>

          <view class="discussion-page__counts">
            <text class="discussion-page__count">
              {{ t('home.myComment') }} {{ detail.commentCount }}
            </text>
            <text class="discussion-page__count">
              {{ detail.favorCount }} {{ t('home.save') }}
            </text>
          </view>

          <view v-if="detail.comments.length > 0" class="discussion-page__comments">
            <view
              v-for="(comment, index) in detail.comments"
              :key="`${detail.id}-comment-${index}`"
              class="discussion-page__comment">
              <text class="discussion-page__comment-user">
                {{ maskPhone(comment.phone_number || comment.phoneNumber) }}:
              </text>
              <text>{{ comment.content }}</text>
            </view>
          </view>
        </view>
      </scroll-view>

      <view v-if="canComment" class="discussion-page__footer">
        <view class="discussion-page__input-box">
          <textarea
            v-model="inputText"
            class="discussion-page__textarea"
            :placeholder="t('home.addComment')"
            :maxlength="500"
            :disabled="submitting" />
          <view class="discussion-page__send-row">
            <button class="discussion-page__send" :disabled="submitting" @tap="sendComment">
              {{ t('home.send') }}
            </button>
          </view>
        </view>
      </view>
    </template>
  </view>
</template>

<script setup lang="ts">
import { contentApi } from '@/api'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useAuth } from '@/composables/use-auth'
import { usePageEnter } from '@/composables/use-page-enter'
import { usePageReturn } from '@/composables/use-page-return'
import type { DiscussionDetailDisplay, DiscussionPdfFile } from '@/types/modules/content'
import { pickLocalized as pickLocalizedText } from '@/utils/modules/locale-text'
import { getMediaUrl } from '@/utils/modules/media'
import { onLoad, onShareAppMessage, onShareTimeline, onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const defaultAvatarUrl = getMediaUrl('foot_home_on.png')
const DEFAULT_SHARE_IMAGE = getMediaUrl('share.jpg')

function maskPhone(phone?: string): string {
  if (!phone) {
    return '****'
  }
  if (phone.length < 7) {
    return '****'
  }
  return `${phone.slice(0, 3)}****${phone.slice(-4)}`
}

function fileLabel(file: DiscussionPdfFile): string {
  return String(file.pdf || file.url || '')
}

const { t, locale } = useI18n()
const { profile } = useAuth()

const discussionId = ref('')
const detail = ref<DiscussionDetailDisplay | null>(null)
const loading = ref(false)
const error = ref('')
const canComment = ref(false)
const inputText = ref('')
const submitting = ref(false)

const contentReady = computed(() => Boolean(detail.value) && !loading.value)
const { pageEnterClass } = usePageEnter('slide-right', contentReady)
const { goBack } = usePageReturn()

const schoolName = computed(() => {
  if (!detail.value) {
    return ''
  }
  return pickLocalizedText(locale.value, detail.value.cnSchool, detail.value.enSchool)
})

const contentText = computed(() => {
  if (!detail.value) {
    return ''
  }
  return pickLocalizedText(locale.value, detail.value.cnContent, detail.value.enContent)
})

async function refreshCommentPermission() {
  const parentId = profile.value?.id
  if (!parentId || !discussionId.value) {
    canComment.value = false
    return
  }
  const permission = await contentApi.commentPermission.get(discussionId.value, parentId)
  canComment.value = permission.code === 0 && Boolean(permission.data)
}

async function loadDiscussion() {
  if (!discussionId.value) {
    error.value = t('home.loadError')
    loading.value = false
    return
  }
  loading.value = true
  error.value = ''
  try {
    const parentId = profile.value?.id
    const response = await contentApi.discussionById.get(discussionId.value, parentId)
    if (response.code !== 0 || !response.data) {
      throw new Error(response.message || t('home.loadError'))
    }
    detail.value = response.data
    await refreshCommentPermission()
  } catch (loadError) {
    detail.value = null
    error.value = loadError instanceof Error ? loadError.message : t('home.loadError')
  } finally {
    loading.value = false
  }
}

function getSharePayload() {
  if (!detail.value || !discussionId.value) {
    return {
      title: t('home.shareTitle'),
      path: '/pages/home/index',
      imageUrl: DEFAULT_SHARE_IMAGE
    }
  }
  const title =
    contentText.value.trim().slice(0, 50) || schoolName.value || t('nav.discussionDetailTitle')
  return {
    title,
    path: `/pages/article/discussion?id=${discussionId.value}&share=1`,
    imageUrl: detail.value.images[0] || DEFAULT_SHARE_IMAGE
  }
}

function previewImage(index: number) {
  if (!detail.value?.images.length) {
    return
  }
  uni.previewImage({
    current: detail.value.images[index],
    urls: detail.value.images
  })
}

function openPdfFile(file: DiscussionPdfFile) {
  const url = file.pdf || file.url
  if (!url) {
    return
  }
  uni.showLoading({ title: t('home.loadingMore'), mask: true })
  uni.downloadFile({
    url,
    success(downloadResult) {
      uni.openDocument({
        filePath: downloadResult.tempFilePath,
        fail() {
          uni.showToast({ title: t('home.loadError'), icon: 'none' })
        }
      })
    },
    fail() {
      uni.showToast({ title: t('home.loadError'), icon: 'none' })
    },
    complete() {
      uni.hideLoading()
    }
  })
}

async function sendComment() {
  const parentId = profile.value?.id
  if (!parentId || !discussionId.value) {
    return
  }
  const content = inputText.value.trim()
  if (!content) {
    uni.showToast({ title: t('home.addComment'), icon: 'none' })
    return
  }
  submitting.value = true
  try {
    const response = await contentApi.sendComment.post({
      content,
      discussionId: discussionId.value,
      parentId
    })
    if (response.code !== 0) {
      throw new Error(response.message || t('home.loadError'))
    }
    inputText.value = ''
    await loadDiscussion()
  } catch (sendError) {
    uni.showToast({
      title: sendError instanceof Error ? sendError.message : t('home.loadError'),
      icon: 'none'
    })
  } finally {
    submitting.value = false
  }
}

onLoad((query) => {
  discussionId.value = typeof query?.id === 'string' ? query.id : ''
  void loadDiscussion()
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.discussionDetailTitle') })
  if (discussionId.value && detail.value) {
    void refreshCommentPermission()
  }
})

onShareAppMessage(() => getSharePayload())

onShareTimeline(() => {
  const payload = getSharePayload()
  return {
    title: payload.title,
    query: `id=${discussionId.value}&share=1`,
    imageUrl: payload.imageUrl
  }
})
</script>

<style scoped lang="scss">
.discussion-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #fff;

  &__scroll {
    flex: 1;
    height: 0;

    &--with-input {
      padding-bottom: calc(320rpx + env(safe-area-inset-bottom));
    }
  }

  &__body {
    padding: 40rpx 30rpx;
  }

  &__header {
    display: flex;
    align-items: center;
    margin-bottom: 20rpx;
  }

  &__avatar {
    width: 49rpx;
    margin-right: 10rpx;
  }

  &__school {
    flex: 1;
    overflow: hidden;
    font-size: 30rpx;
    font-weight: 500;
    color: #1f3d56;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__content {
    margin: 20rpx 0;
    font-size: 28rpx;
    line-height: 1.5;
    color: #000;
  }

  &__tag {
    color: #ff9839;
  }

  &__images {
    display: flex;
    flex-wrap: wrap;
    gap: 12rpx;
    margin-bottom: 20rpx;
  }

  &__image {
    width: calc(33.33% - 8rpx);
    height: 164rpx;
    border-radius: 6rpx;
  }

  &__files {
    margin-bottom: 20rpx;
  }

  &__file {
    padding: 20rpx;
    margin-top: 10rpx;
    overflow: hidden;
    font-size: 28rpx;
    font-weight: 500;
    color: #fff;
    text-overflow: ellipsis;
    white-space: nowrap;
    background: #ddcab0;
    border-radius: 12rpx;
  }

  &__meta {
    margin-top: 10rpx;
  }

  &__date {
    font-size: 28rpx;
    color: #ababab;
  }

  &__counts {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 20rpx;
  }

  &__count {
    font-size: 28rpx;
    line-height: 56rpx;
    color: #676767;
  }

  &__comments {
    padding: 20rpx 0;
    margin-top: 10rpx;
    background: #f6f8f7;
    border-radius: 10rpx;
  }

  &__comment {
    padding: 0 20rpx 10rpx;
    font-size: 28rpx;
    line-height: 1.5;
    color: #333;
  }

  &__comment-user {
    font-weight: 600;
    color: #626584;
  }

  &__footer {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    padding: 20rpx 20rpx calc(20rpx + env(safe-area-inset-bottom));
    background: #fff;
  }

  &__input-box {
    padding: 20rpx 24rpx;
    border: 1rpx solid #e5e5e5;
    border-radius: 8rpx;
  }

  &__textarea {
    width: 100%;
    height: 200rpx;
    font-size: 28rpx;
    line-height: 1.5;
    color: #333;
  }

  &__send-row {
    display: flex;
    justify-content: flex-end;
    margin-top: 10rpx;
  }

  &__send {
    min-width: 140rpx;
    height: 64rpx;
    padding: 0 24rpx;
    font-size: 28rpx;
    line-height: 64rpx;
    color: #fff;
    background: #1f3041;
    border: none;
    border-radius: 8rpx;

    &[disabled] {
      opacity: 0.6;
    }
  }
}
</style>
