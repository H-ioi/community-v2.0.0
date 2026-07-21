<template>
  <view class="leave-comments-page">
    <auth-gate class="leave-comments-page__gate">
      <page-nav-bar title-key="nav.activityLeaveCommentsTitle" variant="surface" />

      <page-skeleton v-if="loading" :rows="4" />

      <error-state v-else-if="error" :title="error" @retry="loadPage" />

      <template v-else>
        <view class="leave-comments-page__body" :class="pageEnterClass">
          <view class="leave-comments-page__input-wrap">
            <textarea
              v-model="inputValue"
              class="leave-comments-page__input"
              :placeholder="t('activity.blessingPlaceholder')"
              maxlength="100" />
          </view>

          <view
            class="leave-comments-page__stage"
            :style="{ backgroundImage: `url('${BLESSING_BG_URL}')` }">
            <view
              v-for="item in barrageList"
              :key="item.renderId"
              class="leave-comments-page__barrage"
              :style="item.style">
              <image
                v-if="item.avatar_url"
                class="leave-comments-page__avatar"
                :src="item.avatar_url"
                mode="aspectFill" />
              <text class="leave-comments-page__barrage-text">{{ item.content }}</text>
            </view>
          </view>
        </view>

        <view class="leave-comments-page__footer">
          <view class="leave-comments-page__submit" @tap="submitBlessing">
            {{ t('activity.submit') }}
          </view>
        </view>
      </template>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { onLoad, onShow, onUnload } from '@dcloudio/uni-app'
import { activityApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { usePageEnter } from '@/composables/use-page-enter'
import type { ActivityBlessingItem } from '@/types/modules/activity'
import { getMediaUrl } from '@/utils/modules/media'
import { useUserStore } from '@/stores/modules/user'
import { authNavigateBack } from '@/utils/auth-router'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

interface BarrageItem extends ActivityBlessingItem {
  renderId: string
  style: string
}

const BARRAGE_DURATION = 6800
const BARRAGE_GAP = 520
const BARRAGE_LANES = 4
const WX_USER_INFO_KEY = 'cm_wx_user_info'

const BLESSING_BG_URL = getMediaUrl('leave_comments_bg.png')

const { t } = useI18n()
const { pageEnterClass } = usePageEnter('slide-right')
const userStore = useUserStore()

const ticketId = ref('')
const programId = ref('')
const inputValue = ref('')
const msgList = ref<ActivityBlessingItem[]>([])
const barrageList = ref<BarrageItem[]>([])
const avatarUrl = ref('')
const nextLane = ref(0)
const loading = ref(true)
const error = ref('')

let barrageTimer: ReturnType<typeof setInterval> | null = null
let barrageCursor = 0

function normalizeMessage(message: ActivityBlessingItem | null): ActivityBlessingItem | null {
  if (!message) {
    return null
  }
  const content = String(message.content || '').trim()
  if (!content) {
    return null
  }
  return {
    id: message.id,
    content,
    avatar_url: message.avatar_url || ''
  }
}

function stopBarrageLoop() {
  if (barrageTimer) {
    clearInterval(barrageTimer)
    barrageTimer = null
  }
}

function addBarrageItem(message: ActivityBlessingItem) {
  const normalized = normalizeMessage(message)
  if (!normalized) {
    return
  }
  const lane = nextLane.value % BARRAGE_LANES
  nextLane.value += 1
  const renderId = `${Date.now()}_${Math.random()}`
  const duration = BARRAGE_DURATION + lane * 350
  barrageList.value.push({
    ...normalized,
    renderId,
    style: `left:24rpx;bottom:${lane * 22}rpx;animation-duration:${duration}ms;`
  })
  setTimeout(() => {
    barrageList.value = barrageList.value.filter((item) => item.renderId !== renderId)
  }, duration + 300)
}

function startBarrageSequenceOnce() {
  stopBarrageLoop()
  if (!msgList.value.length) {
    return
  }
  barrageCursor = 0
  addBarrageItem(msgList.value[barrageCursor])
  barrageCursor += 1
  if (barrageCursor >= msgList.value.length) {
    return
  }
  barrageTimer = setInterval(() => {
    if (barrageCursor >= msgList.value.length) {
      stopBarrageLoop()
      return
    }
    addBarrageItem(msgList.value[barrageCursor])
    barrageCursor += 1
    if (barrageCursor >= msgList.value.length) {
      stopBarrageLoop()
    }
  }, BARRAGE_GAP)
}

async function resolveWxAvatar(): Promise<string> {
  const cached = uni.getStorageSync(WX_USER_INFO_KEY)
  if (cached && typeof cached === 'object' && cached.avatarUrl) {
    return String(cached.avatarUrl)
  }

  // #ifdef MP-WEIXIN
  return new Promise<string>((resolve) => {
    uni.showModal({
      title: t('activity.blessingTitle'),
      content: t('activity.blessingWxRejected'),
      success: (modalRes) => {
        if (!modalRes.confirm) {
          resolve('')
          return
        }
        uni.getUserProfile({
          desc: t('activity.blessingTitle'),
          success: (profileRes) => {
            uni.setStorageSync(WX_USER_INFO_KEY, profileRes.userInfo)
            resolve(profileRes.userInfo.avatarUrl || '')
          },
          fail: () => resolve('')
        })
      },
      fail: () => resolve('')
    })
  })
  // #endif

  // #ifndef MP-WEIXIN
  // eslint-disable-next-line no-unreachable -- uni-app conditional compilation
  return Promise.resolve('')
  // #endif
}

async function loadBlessings() {
  const response = await activityApi.blessingList.get({
    ticket_id: ticketId.value,
    program_id: programId.value
  })
  const list = response.code === 0 && Array.isArray(response.data) ? response.data : []
  msgList.value = list
    .map((item) => normalizeMessage(item))
    .filter((item): item is ActivityBlessingItem => item !== null)
    .reverse()
  startBarrageSequenceOnce()
}

async function loadPage() {
  if (!ticketId.value || !programId.value) {
    error.value = t('activity.loadError')
    loading.value = false
    return
  }
  loading.value = true
  error.value = ''
  try {
    avatarUrl.value = await resolveWxAvatar()
    if (!avatarUrl.value) {
      uni.showToast({
        title: t('activity.blessingWxRejected'),
        icon: 'none'
      })
      setTimeout(() => authNavigateBack(), 1200)
      return
    }
    await loadBlessings()
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('activity.loadError')
  } finally {
    loading.value = false
  }
}

async function submitBlessing() {
  const content = inputValue.value.trim()
  if (!content) {
    uni.showToast({ title: t('activity.blessingPlaceholder'), icon: 'none' })
    return
  }
  if (!avatarUrl.value) {
    uni.showToast({ title: t('activity.blessingWxRejected'), icon: 'none' })
    return
  }
  const parentId = Number(userStore.profile?.id || 0)
  const response = await activityApi.submitBlessing.post({
    content,
    parentId,
    programId: Number(programId.value) || 0,
    ticketId: Number(ticketId.value) || 0,
    visible: 0
  })
  if (response.code !== 0 || response.data == null) {
    uni.showToast({
      title: response.message || t('activity.feedbackSubmitFailed'),
      icon: 'none'
    })
    return
  }
  const newMessage = normalizeMessage({
    id: String(response.data),
    content,
    avatar_url: avatarUrl.value
  })
  if (newMessage) {
    msgList.value.push(newMessage)
    addBarrageItem(newMessage)
  }
  inputValue.value = ''
  uni.showToast({ title: t('activity.blessingSent'), icon: 'none' })
}

onLoad((query) => {
  ticketId.value = typeof query?.ticket_id === 'string' ? query.ticket_id : ''
  programId.value = typeof query?.program_id === 'string' ? query.program_id : ''
  void loadPage()
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.activityLeaveCommentsTitle') })
})

onUnload(() => {
  stopBarrageLoop()
})
</script>

<style scoped lang="scss">
page {
  height: 100vh;
  overflow: hidden;
  background: #2a3f54;
}

.leave-comments-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #2a3f54;

  &__gate {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }

  &__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    padding: 16rpx 24rpx 0;
    padding-bottom: calc(116rpx + env(safe-area-inset-bottom));
  }

  &__input-wrap {
    flex-shrink: 0;
    padding: 18rpx 16rpx;
    background: #fff;
    border-radius: 12rpx;
  }

  &__input {
    width: 100%;
    min-height: 220rpx;
    font-size: 30rpx;
    line-height: 42rpx;
    color: #111;
  }

  &__stage {
    position: relative;
    flex: 1;
    min-height: 280rpx;
    margin-top: 24rpx;
    overflow: hidden;
    background-repeat: no-repeat;
    background-position: center center;
    background-size: 80%;
  }

  &__barrage {
    position: absolute;
    display: flex;
    align-items: center;
    max-width: 620rpx;
    min-height: 66rpx;
    padding: 12rpx 18rpx 12rpx 12rpx;
    background: rgb(65 81 95 / 78%);
    border: 1rpx solid rgb(65 81 95 / 90%);
    border-radius: 33rpx;
    animation-name: leaveCommentsBarrageRise;
    animation-timing-function: linear;
    animation-fill-mode: forwards;
  }

  &__avatar {
    flex-shrink: 0;
    width: 42rpx;
    height: 42rpx;
    margin-right: 10rpx;
    border-radius: 50%;
  }

  &__barrage-text {
    font-size: 26rpx;
    line-height: 36rpx;
    color: #fff;
    word-break: break-all;
  }

  &__footer {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 20;
    flex-shrink: 0;
    padding: 16rpx 24rpx calc(env(safe-area-inset-bottom) + 20rpx);
    background: #fff;
    box-shadow: 0 -4rpx 14rpx rgb(0 0 0 / 6%);
  }

  &__submit {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 84rpx;
    font-size: 34rpx;
    font-weight: 500;
    color: #fff;
    background: #24486b;
    border-radius: 42rpx;
  }
}

@keyframes leaveCommentsBarrageRise {
  0% {
    opacity: 0;
    transform: translate3d(0, 120rpx, 0);
  }

  10% {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }

  80% {
    opacity: 1;
  }

  100% {
    opacity: 0;
    transform: translate3d(0, -560rpx, 0);
  }
}
</style>
