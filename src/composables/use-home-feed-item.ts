/**
 * 首页讨论 Feed 卡片交互：点赞 / 收藏 API 编排。
 * 供 `home-feed-information-item` 使用（首页 Feed + 我的留言板）。
 */
import { contentApi } from '@/api'
import { useAuth } from '@/composables/use-auth'
import type { HomeDiscussionDisplay } from '@/types/modules/home'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

export function useHomeFeedItemActions() {
  const { t } = useI18n()
  const { isLoggedIn, profile } = useAuth()
  const togglingLike = ref(false)
  const togglingFavor = ref(false)

  function resolveParentId(): string | number | null {
    const parentId = profile.value?.id
    if (parentId == null || parentId === '') {
      return null
    }
    return parentId
  }

  function ensureSignedIn(): boolean {
    if (isLoggedIn.value && resolveParentId()) {
      return true
    }
    uni.showToast({ title: t('home.pleaseSignInSystem'), icon: 'none' })
    return false
  }

  async function toggleFavor(
    item: HomeDiscussionDisplay,
    onUpdate: (updated: HomeDiscussionDisplay) => void
  ) {
    if (togglingFavor.value) {
      return
    }
    if (!ensureSignedIn()) {
      return
    }
    const parentId = resolveParentId()
    if (!parentId) {
      return
    }

    const nextFavored = !item.favored
    togglingFavor.value = true
    try {
      const response = await contentApi.toggleDiscussionFavor.post({
        discussionId: item.id,
        favor: nextFavored,
        parentId
      })
      if (!response.data) {
        throw new Error(response.message || t('home.loadError'))
      }
      onUpdate({
        ...item,
        favored: nextFavored,
        favorCount: Math.max(0, item.favorCount + (nextFavored ? 1 : -1))
      })
      uni.showToast({
        title: t(nextFavored ? 'home.saved' : 'home.unsave'),
        icon: 'none'
      })
    } catch (error) {
      uni.showToast({
        title: error instanceof Error ? error.message : t('home.loadError'),
        icon: 'none'
      })
    } finally {
      togglingFavor.value = false
    }
  }

  async function toggleLike(
    item: HomeDiscussionDisplay,
    onUpdate: (updated: HomeDiscussionDisplay) => void
  ) {
    if (togglingLike.value) {
      return
    }
    if (!ensureSignedIn()) {
      return
    }
    const parentId = resolveParentId()
    if (!parentId) {
      return
    }

    const nextLiked = !item.liked
    togglingLike.value = true
    try {
      const response = await contentApi.toggleDiscussionLike.post({
        discussionId: item.id,
        like: nextLiked,
        parentId
      })
      if (!response.data) {
        throw new Error(response.message || t('home.loadError'))
      }
      onUpdate({
        ...item,
        liked: nextLiked,
        likeCount: Math.max(0, item.likeCount + (nextLiked ? 1 : -1))
      })
      uni.showToast({
        title: t(nextLiked ? 'home.liked' : 'home.unlike'),
        icon: 'none'
      })
    } catch (error) {
      uni.showToast({
        title: error instanceof Error ? error.message : t('home.loadError'),
        icon: 'none'
      })
    } finally {
      togglingLike.value = false
    }
  }

  return {
    togglingLike,
    togglingFavor,
    toggleFavor,
    toggleLike
  }
}
