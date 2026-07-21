<template>
  <view class="message-index-page">
    <page-nav-bar :title="pageTitle" variant="surface" />

    <view class="message-index-page__body">
      <page-skeleton v-if="loadingTags && tags.length === 0" :rows="4" />

      <error-state
        v-else-if="error && tags.length === 0"
        :title="t('message.loadError')"
        :description="error"
        @retry="refreshPage" />

      <empty-state
        v-else-if="!loadingTags && !error && tags.length === 0 && !showServiceSection"
        :title="t('message.emptyTitle')"
        :description="t('message.emptyDescription')"
        :animated="false" />

      <view v-else :class="pageEnterClass">
        <view v-if="tags.length > 0" class="message-index-page__section">
          <view class="message-index-page__tags">
            <view
              v-for="tag in tags"
              :key="String(tag.id)"
              class="message-index-page__tag motion-pressable"
              @tap="handleTagTap(tag)">
              {{ localizeTag(tag) }}
            </view>
          </view>
        </view>

        <view v-if="loadingQa" class="message-index-page__section">
          <page-skeleton :rows="3" />
        </view>

        <view v-else-if="currentTagId != null" class="message-index-page__section">
          <view
            :class="{
              'motion-list-stagger': listStaggerEnabled,
              'motion-enter-active': listEnterActive
            }">
            <view
              v-for="item in qaList"
              :key="String(item.id)"
              class="message-index-page__question motion-list-item motion-pressable"
              :class="{ 'message-index-page__question--active': activeQuestionId === item.id }"
              @tap="handleQuestionTap(item)">
              {{ localizeQuestion(item) }}
            </view>
            <view
              class="message-index-page__question motion-list-item motion-pressable"
              @tap="handleFindService">
              {{ t('message.lookingForCustomerServiceHelp') }}
            </view>
          </view>
        </view>

        <view
          v-if="activeQuestionId != null && activeAnswerHtml"
          class="message-index-page__section message-index-page__answer">
          <rich-text :nodes="activeAnswerHtml" />
        </view>

        <auth-gate v-if="showServiceSection">
          <view class="message-index-page__section">
            <view
              class="message-index-page__service motion-pressable"
              @tap="handleOpenCustomerService">
              <image
                class="message-index-page__service-avatar"
                :src="csAvatarUrl"
                mode="aspectFill" />
              <text class="message-index-page__service-name">
                {{ t('message.customerService') }}
              </text>
            </view>
          </view>
        </auth-gate>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useListStagger } from '@/composables/use-list-stagger'
import { useMessageCenter } from '@/pages/message/use-message-center'
import { usePageEnter } from '@/composables/use-page-enter'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const csAvatarUrl = 'https://media2.isagzth.com/parent-weapp/weixin/foot_home_on.png'

const { t } = useI18n()
const {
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
  refreshPage
} = useMessageCenter()

const contentReady = computed(() => !(loadingTags.value && tags.value.length === 0))
const { pageEnterClass } = usePageEnter('slide-right', contentReady)
const listStaggerReady = computed(() => currentTagId.value != null && qaList.value.length > 0)
const { listStaggerEnabled, listEnterActive } = useListStagger(listStaggerReady)
</script>

<style scoped lang="scss">
.message-index-page {
  min-height: 100vh;
  padding-bottom: calc(32rpx + env(safe-area-inset-bottom));
  background: #f7f7f7;

  &__body {
    padding: 24rpx;
  }

  &__section {
    margin-bottom: 24rpx;
    padding: 24rpx;
    background: #fff;
    border-radius: 16rpx;
  }

  &__tags {
    display: flex;
    flex-wrap: wrap;
    gap: 16rpx;
  }

  &__tag {
    flex: 0 0 calc(33.33% - 12rpx);
    padding: 20rpx 12rpx;
    font-size: 26rpx;
    color: #333;
    text-align: center;
    background: #f5f5f5;
    border-radius: 12rpx;
  }

  &__question {
    padding: 20rpx 0;
    font-size: 28rpx;
    color: #333;
    border-bottom: 1rpx solid #f0f0f0;
  }

  &__question--active {
    color: #cb996b;
  }

  &__answer {
    font-size: 28rpx;
    line-height: 1.6;
    color: #444;
  }

  &__service {
    display: flex;
    gap: 20rpx;
    align-items: center;
  }

  &__service-avatar {
    width: 88rpx;
    height: 88rpx;
    border-radius: 50%;
  }

  &__service-name {
    font-size: 30rpx;
    font-weight: 600;
    color: #333;
  }
}
</style>
