<template>
  <view class="customer-service-page">
    <page-nav-bar title-key="nav.customerServiceTitle" variant="surface" />

    <auth-gate>
      <page-skeleton v-if="loading && !initError" />

      <error-state
        v-else-if="initError"
        :title="t('customerService.loadError')"
        :description="initError"
        @retry="retrySession" />

      <view v-else class="customer-service-page__body" :class="pageEnterClass">
        <scroll-view
          class="customer-service-page__scroll"
          scroll-y
          :scroll-top="scrollTop"
          :scroll-into-view="intoView"
          :show-scrollbar="false"
          @scrolltoupper="loadMoreHistory">
          <view id="customer-service-scroll-body" class="customer-service-page__messages">
            <empty-state
              v-if="displayMessages.length === 0"
              class="customer-service-page__empty"
              :title="t('customerService.emptyTitle')"
              :description="t('customerService.emptyDescription')"
              :animated="false" />

            <template
              v-for="(item, index) in displayMessages"
              :key="`${index}-${item.tempId ?? ''}`">
              <view v-if="isToastMessage(item)" class="customer-service-page__toast">
                <text>{{ item.toastText }}</text>
              </view>

              <view
                v-else-if="isUserMessage(item)"
                :id="item.tempId || ''"
                class="customer-service-page__row customer-service-page__row--self">
                <view class="customer-service-page__bubble-wrap">
                  <text class="customer-service-page__name">
                    {{ messageContent(item).nickname }}
                  </text>
                  <view class="customer-service-page__bubble customer-service-page__bubble--self">
                    <image
                      v-if="messageContent(item).type === 'imgUrl'"
                      class="customer-service-page__image"
                      :src="messageContent(item).message"
                      mode="widthFix"
                      @tap="previewImage(messageContent(item).message)" />
                    <image
                      v-else-if="messageContent(item).type === 'img'"
                      class="customer-service-page__image"
                      :src="`data:image/jpeg;base64,${messageContent(item).message}`"
                      mode="widthFix" />
                    <text v-else class="customer-service-page__text">
                      {{ messageContent(item).message }}
                    </text>
                  </view>
                </view>
                <image
                  class="customer-service-page__avatar"
                  :src="messageContent(item).avatarUrl || csAvatarUrl"
                  mode="aspectFill" />
              </view>

              <view
                v-else
                :id="item.tempId || ''"
                class="customer-service-page__row customer-service-page__row--other">
                <image class="customer-service-page__avatar" :src="csAvatarUrl" mode="aspectFill" />
                <view class="customer-service-page__bubble-wrap">
                  <text class="customer-service-page__name">
                    {{ messageContent(item).nickname }}
                  </text>
                  <view class="customer-service-page__bubble">
                    <image
                      v-if="messageContent(item).type === 'imgUrl'"
                      class="customer-service-page__image"
                      :src="messageContent(item).message"
                      mode="widthFix"
                      @tap="previewImage(messageContent(item).message)" />
                    <image
                      v-else-if="messageContent(item).type === 'img'"
                      class="customer-service-page__image"
                      :src="`data:image/jpeg;base64,${messageContent(item).message}`"
                      mode="widthFix" />
                    <text v-else class="customer-service-page__text">
                      {{ messageContent(item).message }}
                    </text>
                  </view>
                </view>
              </view>
            </template>
          </view>
        </scroll-view>

        <view class="customer-service-page__footer">
          <view class="customer-service-page__input-box">
            <input
              v-model="inputText"
              class="customer-service-page__input"
              type="text"
              :placeholder="t('customerService.inputPlaceholder')"
              :disabled="sending"
              confirm-type="send"
              @confirm="sendText" />
          </view>
          <view
            v-if="inputText.trim().length === 0"
            class="customer-service-page__icon-btn motion-pressable"
            @tap="chooseImage">
            <text>+</text>
          </view>
          <button
            v-else
            class="customer-service-page__send motion-pressable"
            :disabled="sending"
            @tap="sendText">
            {{ t('customerService.send') }}
          </button>
        </view>
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { onLoad, onShow } from '@dcloudio/uni-app'
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useAuth } from '@/composables/use-auth'
import { useCustomerService } from '@/composables/use-customer-service'
import { usePageEnter } from '@/composables/use-page-enter'
import type { CustomerChatMessage, CustomerMessageContent } from '@/types/modules/customer-service'
import { useUserStore } from '@/stores/modules/user'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const { isLoggedIn, restoreSession } = useAuth()
const userStore = useUserStore()
const routeTagId = ref<string | undefined>()
const initialized = ref(false)

const {
  loading,
  initError,
  inputText,
  sending,
  scrollTop,
  intoView,
  displayMessages,
  csAvatarUrl,
  initSession,
  sendText,
  chooseImage,
  loadMoreHistory,
  previewImage,
  bindLifecycle,
  isToastMessage,
  isUserMessage
} = useCustomerService()

const contentReady = computed(() => !loading.value && !initError.value)
const { pageEnterClass } = usePageEnter('slide-right', contentReady)

function messageContent(item: CustomerChatMessage): CustomerMessageContent {
  return item.content as CustomerMessageContent
}

async function ensureSession() {
  if (!isLoggedIn.value) {
    return
  }
  await restoreSession().catch(() => undefined)

  const parentId = userStore.profile?.id
  const phone = userStore.profile?.phone_number ?? userStore.profile?.phone ?? ''
  if (!parentId || !phone) {
    return
  }

  if (!initialized.value) {
    bindLifecycle(String(parentId), phone)
    initialized.value = true
  }
  await initSession(String(parentId), phone, routeTagId.value)
}

async function retrySession() {
  await ensureSession()
}

onLoad((query) => {
  routeTagId.value = typeof query?.tag_id === 'string' ? query.tag_id : undefined
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.customerServiceTitle') })
  void ensureSession()
})
</script>

<style scoped lang="scss">
.customer-service-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #f0f1f3;

  &__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: calc(100vh - 88rpx);
  }

  &__scroll {
    flex: 1;
    height: calc(100vh - 220rpx);
  }

  &__messages {
    padding: 24rpx;
  }

  &__empty {
    padding-top: 120rpx;
  }

  &__row {
    display: flex;
    gap: 16rpx;
    margin-bottom: 32rpx;
  }

  &__row--self {
    justify-content: flex-end;
  }

  &__avatar {
    flex-shrink: 0;
    width: 72rpx;
    height: 72rpx;
    border-radius: 50%;
  }

  &__bubble-wrap {
    max-width: 72%;
  }

  &__name {
    display: block;
    margin-bottom: 8rpx;
    font-size: 24rpx;
    color: #6a6b6d;
  }

  &__bubble {
    display: inline-block;
    max-width: 100%;
    padding: 18rpx 20rpx;
    background: #fff;
    border-radius: 12rpx;
  }

  &__bubble--self {
    background: #fff;
  }

  &__text {
    font-size: 28rpx;
    line-height: 1.5;
    color: #333;
    overflow-wrap: break-word;
  }

  &__image {
    max-width: 450rpx;
  }

  &__toast {
    margin: 24rpx 0;
    text-align: center;

    text {
      display: inline-block;
      padding: 10rpx 16rpx;
      font-size: 24rpx;
      color: #fff;
      background: #dcdcdc;
      border-radius: 12rpx;
    }
  }

  &__footer {
    display: flex;
    gap: 16rpx;
    align-items: center;
    padding: 16rpx 20rpx calc(16rpx + env(safe-area-inset-bottom));
    background: #f6f6f6;
    box-shadow: 0 -2rpx 12rpx rgb(0 0 0 / 6%);
  }

  &__input-box {
    flex: 1;
    padding: 0 20rpx;
    background: #f0f1f3;
    border-radius: 12rpx;
  }

  &__input {
    width: 100%;
    height: 72rpx;
    font-size: 28rpx;
    color: #333;
  }

  &__icon-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 72rpx;
    height: 72rpx;
    font-size: 40rpx;
    color: #5380ad;
  }

  &__send {
    min-width: 120rpx;
    height: 72rpx;
    padding: 0 24rpx;
    font-size: 28rpx;
    line-height: 72rpx;
    color: #fff;
    background: #5380ad;
    border: none;
    border-radius: 12rpx;
  }
}
</style>
