<template>
  <view class="activity-feedback-page">
    <auth-gate class="activity-feedback-page__gate">
      <page-nav-bar title-key="nav.activityFeedbackTitle" variant="surface" />

      <page-skeleton v-if="loading" :rows="5" />

      <error-state v-else-if="error" :title="error" @retry="loadPage" />

      <scroll-view
        v-else
        class="activity-feedback-page__scroll"
        scroll-y
        :class="pageEnterClass"
        :show-scrollbar="false">
        <view v-if="activity" class="activity-feedback-page__content">
          <view class="activity-feedback-page__hero">
            <image class="activity-feedback-page__cover" :src="displayCover" mode="aspectFill" />
            <text class="activity-feedback-page__title">{{ displayTitle }}</text>
          </view>

          <view class="activity-feedback-page__panel">
            <text class="activity-feedback-page__question">
              {{ t('activity.feedbackQuestion') }}
            </text>

            <view class="activity-feedback-page__feelings">
              <view
                v-for="option in feelingOptions"
                :key="option.id"
                class="activity-feedback-page__feeling"
                :class="{
                  'activity-feedback-page__feeling--active': form.feeling === option.id,
                  'activity-feedback-page__feeling--readonly': readonly
                }"
                @tap="selectFeeling(option.id)">
                <image
                  class="activity-feedback-page__feeling-icon"
                  :src="getFeelingIcon(option.id)"
                  mode="widthFix" />
                <text
                  class="activity-feedback-page__feeling-label"
                  :class="{
                    'activity-feedback-page__feeling-label--active': form.feeling === option.id,
                    'activity-feedback-page__feeling-label--dissatisfied':
                      form.feeling === option.id && option.id === 1
                  }">
                  {{ option.label }}
                </text>
              </view>
            </view>

            <textarea
              v-if="!readonly"
              v-model="form.feedback"
              class="activity-feedback-page__textarea"
              :placeholder="t('activity.feedbackPlaceholder')"
              maxlength="300" />
            <view v-else class="activity-feedback-page__textarea activity-feedback-page__readonly">
              {{ form.feedback }}
            </view>
            <view v-if="!readonly" class="activity-feedback-page__count">
              {{ form.feedback.length }}/300
            </view>
          </view>
        </view>
      </scroll-view>

      <view v-if="!readonly && !loading && !error" class="activity-feedback-page__footer">
        <view class="activity-feedback-page__submit" @tap="handleSubmit">
          {{ t('activity.submit') }}
        </view>
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { onLoad, onShow } from '@dcloudio/uni-app'
import { activityApi } from '@/api'
import { ACTIVITY_DEFAULT_COVER } from '@/utils/modules/activity-display'
import AuthGate from '@/components/common/auth-gate.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useAuth } from '@/composables/use-auth'
import { usePageEnter } from '@/composables/use-page-enter'
import type { ActivityDetailRaw } from '@/types/modules/activity'
import { authNavigateBack } from '@/utils/auth-router'
import { pickLocalized } from '@/utils/modules/locale-text'
import { getMediaUrl } from '@/utils/modules/media'
import { useUserStore } from '@/stores/modules/user'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t, locale } = useI18n()
const { isLoggedIn, restoreSession } = useAuth()
const userStore = useUserStore()

const activityId = ref('')
const activity = ref<ActivityDetailRaw | null>(null)
const readonly = ref(false)
const loading = ref(true)
const error = ref('')
const form = ref({
  feeling: 0,
  feedback: ''
})

const contentReady = computed(() => Boolean(activity.value))
const { pageEnterClass } = usePageEnter('slide-right', contentReady)

const feelingOptions = computed(() => [
  { id: 1, label: t('activity.feedbackDissatisfied') },
  { id: 2, label: t('activity.feedbackNeutral') },
  { id: 3, label: t('activity.feedbackSatisfied') }
])

const displayTitle = computed(() => {
  if (!activity.value) {
    return ''
  }
  return pickLocalized(
    locale.value,
    activity.value.activityCnName || activity.value.cnName,
    activity.value.activityEnName || activity.value.enName
  )
})

const displayCover = computed(() => activity.value?.imageUrl || ACTIVITY_DEFAULT_COVER)

function getFeelingIcon(id: number): string {
  const state = form.value.feeling === id ? 'on' : 'off'
  return getMediaUrl(`appraise _star_${id}_${state}.png`)
}

function selectFeeling(value: number) {
  if (readonly.value) {
    return
  }
  form.value.feeling = value
}

function applyFeedbackCheck(checkData: Record<string, unknown> | null) {
  if (!checkData) {
    return
  }
  const already =
    checkData.is_already_feedback === true || Number(checkData.is_already_feedback) === 1
  const feedback =
    (checkData.activity_feedback as Record<string, unknown> | undefined) ||
    (checkData.activityFeedback as Record<string, unknown> | undefined)
  if (!already || !feedback || typeof feedback !== 'object') {
    return
  }
  // 已提交过则整页只读，回填满意度与文字评价
  readonly.value = true
  const rate = Number(feedback.satisfactionRate ?? feedback.satisfaction_rate ?? 0)
  if (!Number.isNaN(rate) && rate >= 1 && rate <= 3) {
    form.value.feeling = rate
  }
  form.value.feedback = String(feedback.content ?? feedback.comment ?? '')
}

async function loadPage() {
  if (!activityId.value) {
    error.value = t('activity.feedbackMissingActivity')
    loading.value = false
    return
  }
  if (!isLoggedIn.value) {
    loading.value = false
    return
  }

  loading.value = true
  error.value = ''
  readonly.value = false
  form.value = { feeling: 0, feedback: '' }
  try {
    const detailResponse = await activityApi.detail.get(activityId.value)
    if (detailResponse.code !== 0 || !detailResponse.data) {
      throw new Error(detailResponse.message || t('activity.detailLoadError'))
    }
    activity.value = detailResponse.data

    const parentId = userStore.profile?.id
    const phone = userStore.profile?.phone_number || userStore.profile?.phone || ''
    if (!parentId) {
      return
    }
    const checkResponse = await activityApi.feedbackCheck.get({
      activity_id: activityId.value,
      parent_id: parentId,
      phone_number: phone
    })
    if (checkResponse.code === 0 && checkResponse.data) {
      applyFeedbackCheck(checkResponse.data as Record<string, unknown>)
    }
  } catch (loadError) {
    activity.value = null
    error.value = loadError instanceof Error ? loadError.message : t('activity.detailLoadError')
  } finally {
    loading.value = false
  }
}

async function handleSubmit() {
  if (readonly.value) {
    return
  }
  if (!form.value.feeling || !form.value.feedback.trim()) {
    uni.showToast({ title: t('activity.feedbackRequired'), icon: 'none' })
    return
  }

  uni.showModal({
    title: t('activity.feedbackConfirm'),
    success: async (modalRes) => {
      if (!modalRes.confirm || !activity.value) {
        return
      }
      const parentId = Number(userStore.profile?.id || 0)
      if (!parentId) {
        uni.showToast({ title: t('publicGate.authRequiredTitle'), icon: 'none' })
        return
      }
      try {
        const response = await activityApi.submitFeedback.post({
          activityId: Number(activityId.value) || 0,
          activityName: displayTitle.value,
          content: form.value.feedback.trim(),
          parentId,
          phone: userStore.profile?.phone_number || userStore.profile?.phone || '',
          satisfactionRate: Number(form.value.feeling),
          visible: 0
        })
        if (response.code !== 0 || !response.data?.success) {
          uni.showToast({
            title: response.data?.message || t('activity.feedbackSubmitFailed'),
            icon: 'none'
          })
          return
        }
        uni.showToast({
          title: t('activity.feedbackSubmitSuccess'),
          icon: 'success'
        })
        setTimeout(() => authNavigateBack(), 1200)
      } catch {
        uni.showToast({ title: t('activity.feedbackSubmitFailed'), icon: 'none' })
      }
    }
  })
}

onLoad((query) => {
  const rawId = query?.activity_id
  activityId.value = rawId != null && rawId !== '' ? String(rawId) : ''
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.activityFeedbackTitle') })
  void (async () => {
    await restoreSession().catch(() => undefined)
    if (activityId.value) {
      await loadPage()
    }
  })()
})
</script>

<style scoped lang="scss">
page {
  height: 100vh;
  overflow: hidden;
  background: #f5f7fb;
}

.activity-feedback-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #f5f7fb;

  &__gate {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }

  &__scroll {
    flex: 1;
    min-height: 0;
    padding: 24rpx;
    padding-bottom: calc(116rpx + env(safe-area-inset-bottom));
    box-sizing: border-box;
  }

  &__hero,
  &__panel {
    background: #fff;
    border-radius: 24rpx;
    box-shadow: 0 8rpx 24rpx rgb(17 24 39 / 4%);
  }

  &__hero {
    display: flex;
    gap: 20rpx;
    align-items: center;
    padding: 28rpx;
    margin-bottom: 22rpx;
  }

  &__cover {
    flex-shrink: 0;
    width: 168rpx;
    height: 120rpx;
    background: #f0f0f0;
    border-radius: 12rpx;
  }

  &__title {
    flex: 1;
    min-width: 0;
    font-size: 30rpx;
    font-weight: 600;
    line-height: 42rpx;
    color: #1f1f1f;
  }

  &__panel {
    padding: 28rpx;
  }

  &__question {
    font-size: 30rpx;
    font-weight: 600;
    line-height: 42rpx;
    color: #1f1f1f;
  }

  &__feelings {
    display: flex;
    gap: 16rpx;
    margin: 30rpx 0 18rpx;
  }

  &__feeling {
    flex: 1;
    padding: 18rpx 10rpx 16rpx;
    text-align: center;
    background: #fafbfd;
    border: 2rpx solid #edf0f5;
    border-radius: 16rpx;

    &--active {
      background: #eef4fb;
      border-color: #355272;
    }

    &--readonly {
      opacity: 0.92;
    }
  }

  &__feeling-icon {
    display: block;
    width: 72rpx;
    height: 72rpx;
    margin: 0 auto;
  }

  &__feeling-label {
    display: block;
    margin-top: 10rpx;
    font-size: 24rpx;
    color: #666;

    &--active {
      color: #f5a90e;
    }

    &--dissatisfied {
      color: #e94b4b;
    }
  }

  &__textarea {
    box-sizing: border-box;
    width: 100%;
    min-height: 220rpx;
    padding: 22rpx;
    font-size: 28rpx;
    color: #2d3748;
    background: #fafbfd;
    border: 2rpx solid #e5e7eb;
    border-radius: 16rpx;
  }

  &__readonly {
    color: #4a5568;
    white-space: pre-wrap;
    overflow-wrap: break-word;
    background: #f1f5f9;
  }

  &__count {
    margin-top: 8rpx;
    font-size: 22rpx;
    color: #b0b5bd;
    text-align: right;
  }

  &__footer {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 20;
    flex-shrink: 0;
    padding: 16rpx 24rpx calc(env(safe-area-inset-bottom) + 16rpx);
    background: #fff;
    box-shadow: 0 -6rpx 20rpx rgb(17 24 39 / 6%);
  }

  &__submit {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 84rpx;
    font-size: 30rpx;
    font-weight: 500;
    color: #fff;
    background: #355272;
    border-radius: 42rpx;
  }
}
</style>
