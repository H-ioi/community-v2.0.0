<template>
  <view class="my-message-board-page">
    <auth-gate>
      <page-nav-bar
        :title="pageTitle"
        variant="surface"
        :show-back="true"
        :auto-back="false"
        @back="handleBack" />

      <view class="my-message-board-page__main">
        <scroll-view
          class="my-message-board-page__scroll"
          scroll-y
          :class="pageEnterClass"
          :show-scrollbar="false">
          <page-skeleton v-if="loading && list.length === 0" :rows="4" />

          <empty-state
            v-else-if="invalidBoardType"
            :title="t('mine.invalidBoardType')"
            :action-text="t('mine.backToMine')"
            @action="handleBack" />

          <error-state
            v-else-if="error && list.length === 0"
            :title="t('mine.loadError')"
            :description="error"
            @retry="refreshList" />

          <template v-else-if="list.length > 0">
            <view v-for="item in list" :key="String(item.id)" class="my-message-board-page__item">
              <home-feed-information-item
                :item="item"
                hide-favor
                @tap="openDiscussion"
                @update:item="updateListItem" />
            </view>
          </template>

          <view v-else class="my-message-board-page__empty">
            <image
              class="my-message-board-page__empty-image"
              :src="emptyListImageUrl"
              mode="widthFix" />
            <text class="my-message-board-page__empty-text">{{ t('mine.noData') }}</text>
          </view>

          <view class="my-message-board-page__bottom" />
        </scroll-view>
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { contentApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import HomeFeedInformationItem from '@/components/feed/home-feed-information-item.vue'
import { usePageEnter } from '@/composables/use-page-enter'
import { useUserStore } from '@/stores/modules/user'
import type { MyMessageBoardType } from '@/types/modules/content'
import type { HomeDiscussionDisplay } from '@/types/modules/home'
import { authNavigate, authNavigateBack, authSwitchTab } from '@/utils/auth-router'
import { getMediaUrl } from '@/utils/modules/media'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const MINE_TAB_PAGE = '/pages/mine/index'
const PAGE_SIZE = 200 // 旧页一次拉全量，不做分页
const emptyListImageUrl = getMediaUrl('null_list.png')

declare function getCurrentPages(): Array<{ route?: string }>

const { t } = useI18n()
const userStore = useUserStore()

const boardType = ref<MyMessageBoardType | null>(null)
const list = ref<HomeDiscussionDisplay[]>([])
const loading = ref(false)
const error = ref('')

const pageTitle = computed(() => {
  switch (boardType.value) {
    case 'favored':
      return t('mine.myCollection')
    case 'comment':
      return t('mine.myComment')
    case 'liked':
      return t('mine.myLike')
    default:
      return ''
  }
})

const contentReady = computed(() => !loading.value)
const { pageEnterClass } = usePageEnter('slide-right', contentReady)
const invalidBoardType = computed(() => !boardType.value && Boolean(error.value))

function isValidBoardType(value: unknown): value is MyMessageBoardType {
  return value === 'favored' || value === 'comment' || value === 'liked'
}

function setBoardType(type: unknown) {
  boardType.value = isValidBoardType(type) ? type : null
}

async function loadList(parentId: string | number) {
  if (!boardType.value || loading.value) {
    return
  }
  loading.value = true
  error.value = ''
  try {
    const params = { parentId, current: 1, size: PAGE_SIZE }
    const response =
      boardType.value === 'comment'
        ? await contentApi.commentDiscussionList.get(params)
        : await contentApi.myDiscussionList.get(boardType.value, params)
    if (response.code !== 0) {
      throw new Error(response.message || t('mine.loadError'))
    }
    list.value = response.data || []
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('mine.loadError')
    list.value = []
  } finally {
    loading.value = false
  }
}

function updateListItem(updated: HomeDiscussionDisplay) {
  const index = list.value.findIndex((row) => row.id === updated.id)
  if (index >= 0) {
    list.value[index] = updated
  }
}

function getParentId(): string | number | undefined {
  return userStore.profile?.id
}

function handleBack() {
  const pages = getCurrentPages()
  if (pages.length <= 1) {
    authSwitchTab(MINE_TAB_PAGE)
    return
  }
  authNavigateBack()
}

function openDiscussion(item: HomeDiscussionDisplay) {
  authNavigate({
    url: '/pages/article/discussion',
    query: { id: String(item.id) },
    requireAuth: true
  })
}

async function refreshList() {
  const parentId = getParentId()
  if (!parentId) {
    return
  }
  await loadList(parentId)
}

onLoad((query) => {
  // type 区分「我的提问」与「我的回答」，标题与接口参数不同
  setBoardType(query?.type)
})

onShow(() => {
  if (pageTitle.value) {
    uni.setNavigationBarTitle({ title: pageTitle.value })
  }
  if (!boardType.value) {
    error.value = t('mine.invalidBoardType')
    return
  }
  const parentId = getParentId()
  if (!parentId) {
    error.value = t('mine.pleaseSignIn')
    return
  }
  void refreshList()
})
</script>

<style scoped lang="scss">
page {
  height: 100vh;
  overflow: hidden;
  background: #fff;
}

.my-message-board-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
  background: #fff;

  &__main {
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  &__scroll {
    box-sizing: border-box;
    height: 100%;
    padding: 20rpx 24rpx 0;
  }

  &__item {
    margin-bottom: 15rpx;
  }

  &__empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 80rpx 40rpx 0;
  }

  &__empty-image {
    width: 320rpx;
    margin-bottom: 24rpx;
  }

  &__empty-text {
    font-size: 28rpx;
    color: #999;
  }

  &__bottom {
    height: 40rpx;
  }
}
</style>
