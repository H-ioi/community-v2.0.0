<template>
  <view class="program-voting-page">
    <auth-gate>
      <page-nav-bar title-key="nav.activityProgramVotingTitle" variant="dark" />

      <page-skeleton v-if="loading" :rows="6" />

      <error-state v-else-if="error" :title="error" @retry="loadVoteData" />

      <scroll-view
        v-else-if="votes && votedInfo"
        class="program-voting-page__scroll"
        scroll-y
        :class="pageEnterClass"
        :show-scrollbar="false">
        <view class="program-voting-page__rule">{{ voteRuleText }}</view>

        <view
          v-for="(item, index) in voteTopics"
          :key="String(item.id ?? `topic-${getTopicTitle(item)}`)"
          class="program-voting-page__item">
          <view class="program-voting-page__row">
            <text class="program-voting-page__number">{{ index + 1 }}.</text>
            <text class="program-voting-page__title">{{ getTopicTitle(item) }}</text>
            <view class="program-voting-page__vote" @tap.stop="handleVote(item)">
              <view class="program-voting-page__heart-wrap">
                <image
                  class="program-voting-page__heart-image"
                  :src="getHeartUrl(item)"
                  mode="aspectFit" />
                <text
                  v-for="effect in getEffects(item.id)"
                  :key="effect.id"
                  class="program-voting-page__effect"
                  :style="effect.style">
                  ❤
                </text>
              </view>
            </view>
          </view>
          <view class="program-voting-page__progress">
            <view class="program-voting-page__track">
              <view class="program-voting-page__fill" :style="{ width: `${getPercent(item)}%` }" />
            </view>
            <text class="program-voting-page__stats">{{ formatVoteStats(item) }}</text>
          </view>
        </view>
      </scroll-view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { activityApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { usePageEnter } from '@/composables/use-page-enter'
import type {
  ActivityProgramDetail,
  ActivityProgramVoteTopic,
  ActivityProgramVotedInfo,
  ActivityProgramVotedTopic
} from '@/types/modules/activity'
import type { ProgramFromCodeMeta } from '@/types/modules/registration'
import { authNavigateBack } from '@/utils/auth-router'
import { getMediaUrl } from '@/utils/modules/media'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

interface LikeEffect {
  id: string
  style: string
}

const { t, locale } = useI18n()

const activityId = ref('')
const ticketId = ref('')
const programId = ref('')
const votes = ref<ActivityProgramDetail | null>(null)
const votedInfo = ref<ActivityProgramVotedInfo | null>(null)
const fromCode = ref<ProgramFromCodeMeta | null>(null)
const likeEffects = ref<Record<string, LikeEffect[]>>({})
const voteActionInFlight = ref(false)
const loading = ref(true)
const error = ref('')

const contentReady = computed(() => Boolean(votes.value) && Boolean(votedInfo.value))
const { pageEnterClass } = usePageEnter('slide-right', contentReady)

const voteTopics = computed(() => {
  const voting = votes.value?.voting
  return Array.isArray(voting) ? voting : []
})

const voteHeartUrl = getMediaUrl('aixin.png')
const votedHeartUrl = getMediaUrl('aixin_shixin.png')

const voteRuleText = computed(() => {
  const voteTimes = Number(
    votedInfo.value?.voteTimes || votes.value?.rule?.votePerAttemptCount || 0
  )
  const count = Number.isFinite(voteTimes) ? voteTimes : 0
  return `${t('activity.voteRulePrefix')}${count}${t('activity.voteRuleSuffix')}`
})

function formatVoteStats(item: ActivityProgramVoteTopic): string {
  const count = Number(item.voteCount || 0)
  const percent = getPercent(item)
  return `${count}${t('activity.voteCountUnit')} ${percent}${t('activity.votePercentUnit')}`
}

function getHeartUrl(item: ActivityProgramVoteTopic): string {
  return isVoted(item.id) ? votedHeartUrl : voteHeartUrl
}

function getTopicTitle(item: ActivityProgramVoteTopic): string {
  const cnName = item.cnName || ''
  const enName = item.enName || cnName
  return locale.value === 'zh-CN' ? cnName || enName : enName || cnName
}

function getVotedTopicId(item: ActivityProgramVotedTopic): number {
  // 对齐 old votedList：topics.map((item) => item.topic.id)
  const topicId = item.topic?.id
  if (topicId !== undefined && topicId !== null && topicId !== '') {
    return Number(topicId) || 0
  }
  // 本地投票成功后 push({ voteId: topicId })
  return Number(item.voteId || 0)
}

function getVotedTopicIds(): number[] {
  if (!votedInfo.value?.topics) {
    return []
  }
  return votedInfo.value.topics.map((item) => getVotedTopicId(item)).filter((id) => id > 0)
}

function isVoted(id?: string | number): boolean {
  return getVotedTopicIds().includes(Number(id || 0))
}

function getTotalVotes(): number {
  return voteTopics.value.reduce((sum, item) => sum + Number(item.voteCount || 0), 0)
}

function getPercent(item: ActivityProgramVoteTopic): number {
  const total = getTotalVotes()
  if (!total) {
    return 0
  }
  return Math.round((Number(item.voteCount || 0) / total) * 100)
}

function getEffects(topicId?: string | number): LikeEffect[] {
  return likeEffects.value[String(topicId || '')] || []
}

function resolveVoteStatus(program: ActivityProgramDetail | null): number {
  const programStatus = program?.programStatus
  if (programStatus !== undefined && programStatus !== null && programStatus !== '') {
    const raw = Number(programStatus)
    if (raw === 0) {
      return 0
    }
    if (raw === 2) {
      return 2
    }
    return 1
  }
  // 旧直连 status：1 未开始 / 2 进行中 / 3 已结束
  const legacyStatus = Number(program?.status ?? 2)
  if (legacyStatus === 1) {
    return 0
  }
  if (legacyStatus === 3) {
    return 2
  }
  return 1
}

function createLikeEffect(topicId: string | number, index: number) {
  const effectId = `${Date.now()}_${Math.random()}`
  const leftOffset = 6 + Math.floor(Math.random() * 18)
  const drift = -22 + Math.floor(Math.random() * 44)
  const duration = 700 + Math.floor(Math.random() * 260)
  const key = String(topicId)
  const effect: LikeEffect = {
    id: effectId,
    style: `left:${leftOffset}rpx;bottom:18rpx;--drift:${drift}rpx;animation-duration:${duration}ms;animation-delay:${index * 60}ms;`
  }
  likeEffects.value[key] = [...(likeEffects.value[key] || []), effect]
  setTimeout(() => {
    likeEffects.value[key] = (likeEffects.value[key] || []).filter((item) => item.id !== effectId)
  }, duration + 180)
}

function playLikeBurst(topicId: string | number) {
  for (let index = 0; index < 6; index += 1) {
    createLikeEffect(topicId, index)
  }
}

function incrementTopicVoteCount(topicId: string | number) {
  const target = voteTopics.value.find((topic) => String(topic.id) === String(topicId))
  if (target) {
    target.voteCount = Number(target.voteCount || 0) + 1
  }
}

function decrementTopicVoteCount(topicId: string | number) {
  const target = voteTopics.value.find((topic) => String(topic.id) === String(topicId))
  if (target) {
    target.voteCount = Math.max(0, Number(target.voteCount || 0) - 1)
  }
}

function removeTopicFromVotedInfo(topicId: number) {
  if (!votedInfo.value?.topics) {
    return
  }
  votedInfo.value.topics = votedInfo.value.topics.filter(
    (item) => getVotedTopicId(item) !== topicId
  )
}

async function loadVoteData() {
  if (!activityId.value || !ticketId.value || !programId.value) {
    error.value = t('activity.voteNetworkError')
    loading.value = false
    return
  }
  loading.value = true
  error.value = ''
  try {
    const [programResponse, fromCodeResponse, votedResponse] = await Promise.all([
      activityApi.programDetail.get(programId.value),
      activityApi.programFromCode.get(activityId.value),
      activityApi.programVoted.get({
        program_id: programId.value,
        ticket_id: ticketId.value
      })
    ])
    votes.value = programResponse.code === 0 ? programResponse.data : null
    fromCode.value = fromCodeResponse.code === 0 ? fromCodeResponse.data : null
    votedInfo.value = votedResponse.code === 0 ? votedResponse.data : null
    if (!votes.value || !votedInfo.value) {
      throw new Error(t('activity.voteNetworkError'))
    }
  } catch (loadError) {
    votes.value = null
    votedInfo.value = null
    error.value = loadError instanceof Error ? loadError.message : t('activity.voteNetworkError')
  } finally {
    loading.value = false
  }
}

async function handleVote(item: ActivityProgramVoteTopic) {
  if (!votes.value || voteActionInFlight.value) {
    return
  }
  const topicId = Number(item.id || 0)
  if (!topicId) {
    return
  }
  // 点击瞬间本地是否已投，先于 await，避免中途状态变化
  const hadVotedAtTap = isVoted(topicId)
  voteActionInFlight.value = true
  let action: 'vote' | 'cancel' | null = null
  let errorMessage = ''
  let navigateBack = false

  try {
    if (!fromCode.value) {
      const response = await activityApi.programFromCode.get(activityId.value)
      fromCode.value = response.code === 0 ? response.data : null
    }
    if (!fromCode.value) {
      errorMessage = t('activity.voteNetworkError')
    } else if (!fromCode.value.voting?.has) {
      errorMessage = t('activity.votingIsOver')
      navigateBack = true
    } else if (Number(fromCode.value.voting.id || 0) !== Number(programId.value || 0)) {
      errorMessage = t('activity.votingHasEnded')
      navigateBack = true
    } else {
      const programResponse = await activityApi.programDetail.get(programId.value)
      const program = programResponse.code === 0 ? programResponse.data : null
      if (!program) {
        errorMessage = t('activity.voteNetworkError')
      } else if (resolveVoteStatus(program) === 0) {
        errorMessage = t('activity.votingPending')
      } else if (resolveVoteStatus(program) === 2) {
        errorMessage = t('activity.votingConcluded')
      } else {
        votes.value = program
        const votedResponse = await activityApi.programVoted.get({
          program_id: programId.value,
          ticket_id: ticketId.value
        })
        if (votedResponse.code === 0 && votedResponse.data) {
          votedInfo.value = votedResponse.data
        }
        const votedAfterSync = isVoted(topicId)
        if (hadVotedAtTap && votedAfterSync) {
          action = 'cancel'
        } else if (!hadVotedAtTap && !votedAfterSync) {
          action = 'vote'
          if (Number(votedInfo.value?.canVoteTimes || 0) <= 0) {
            errorMessage = t('activity.voteExhausted')
          }
        }
      }
    }

    if (errorMessage) {
      uni.showToast({
        title: errorMessage,
        icon: 'none',
        duration: 3000
      })
      if (navigateBack) {
        setTimeout(() => authNavigateBack(), 1200)
      }
      return
    }

    if (!action) {
      return
    }

    const response =
      action === 'cancel'
        ? await activityApi.cancelProgramVote.post({
            program_id: programId.value,
            ticket_id: ticketId.value,
            topic_id: topicId
          })
        : await activityApi.submitProgramVote.post({
            program_id: programId.value,
            ticket_id: ticketId.value,
            topic_id: topicId
          })

    if (response.code !== 0 || !response.data?.success) {
      uni.showToast({
        title: response.message || t('activity.voteExhausted'),
        icon: 'none'
      })
      return
    }

    if (action === 'cancel') {
      decrementTopicVoteCount(topicId)
    } else {
      incrementTopicVoteCount(topicId)
    }

    if (votedInfo.value) {
      if (action === 'cancel') {
        votedInfo.value.votedCount = Math.max(0, Number(votedInfo.value.votedCount || 0) - 1)
        const maxVoteTimes = Number(votedInfo.value.voteTimes || 0)
        const nextCanVoteTimes = Number(votedInfo.value.canVoteTimes || 0) + 1
        votedInfo.value.canVoteTimes =
          maxVoteTimes > 0 ? Math.min(maxVoteTimes, nextCanVoteTimes) : nextCanVoteTimes
        removeTopicFromVotedInfo(topicId)
      } else {
        votedInfo.value.votedCount = Number(votedInfo.value.votedCount || 0) + 1
        votedInfo.value.canVoteTimes = Math.max(0, Number(votedInfo.value.canVoteTimes || 0) - 1)
        if (!Array.isArray(votedInfo.value.topics)) {
          votedInfo.value.topics = []
        }
        if (!isVoted(topicId)) {
          votedInfo.value.topics.push({ voteId: topicId })
        }
        playLikeBurst(topicId)
      }
    }
  } finally {
    voteActionInFlight.value = false
  }
}

onLoad((query) => {
  activityId.value = typeof query?.activity_id === 'string' ? query.activity_id : ''
  ticketId.value = typeof query?.ticket_id === 'string' ? query.ticket_id : ''
  programId.value = typeof query?.program_id === 'string' ? query.program_id : ''
  void loadVoteData()
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.activityProgramVotingTitle') })
})
</script>

<style scoped lang="scss">
page {
  height: 100vh;
  overflow: hidden;
  background: #2a3f54;
}

.program-voting-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  color: #fff;
  background: #2a3f54;

  &__scroll {
    flex: 1;
    min-height: 0;
    padding: 14rpx 24rpx 30rpx;
    box-sizing: border-box;
  }

  &__rule {
    margin-bottom: 52rpx;
    padding: 18rpx 20rpx;
    font-size: 28rpx;
    line-height: 42rpx;
    color: rgb(255 255 255 / 85%);
    background: rgb(10 23 35 / 28%);
    border: 1rpx solid rgb(255 255 255 / 12%);
    border-radius: 12rpx;
  }

  &__item {
    margin-bottom: 52rpx;
  }

  &__row {
    display: flex;
    flex-flow: row nowrap;
    gap: 12rpx;
    align-items: center;
  }

  &__number {
    flex-shrink: 0;
    font-size: 48rpx;
    line-height: 1.2;
    color: #fff;
  }

  &__title {
    flex: 1;
    min-width: 0;
    font-size: 32rpx;
    line-height: 44rpx;
    color: #fff;
    overflow-wrap: break-word;
  }

  &__vote {
    flex-shrink: 0;
  }

  &__heart-wrap {
    position: relative;
    flex-shrink: 0;
    width: 64rpx;
    height: 64rpx;
  }

  &__heart-image {
    display: block;
    width: 64rpx;
    height: 64rpx;
  }

  &__effect {
    position: absolute;
    font-size: 36rpx;
    line-height: 1;
    color: #ffd7a8;
    pointer-events: none;
    animation-name: programVoteHeartFloat;
    animation-timing-function: ease-out;
    animation-fill-mode: forwards;
  }

  &__progress {
    display: flex;
    flex-flow: row nowrap;
    gap: 12rpx;
    align-items: center;
    margin-top: 10rpx;
    margin-left: 56rpx;
  }

  &__track {
    flex: 1;
    min-width: 0;
    height: 14rpx;
    overflow: hidden;
    background: rgb(255 255 255 / 15%);
    border-radius: 10rpx;
  }

  &__fill {
    height: 100%;
    background: #d7ad84;
    border-radius: 10rpx;
  }

  &__stats {
    flex-shrink: 0;
    font-size: 24rpx;
    line-height: 32rpx;
    color: #a4a4a4;
    white-space: nowrap;
  }
}

@keyframes programVoteHeartFloat {
  0% {
    opacity: 0;
    transform: translate3d(0, 0, 0) scale(0.75);
  }

  15% {
    opacity: 1;
    transform: translate3d(0, -8rpx, 0) scale(1);
  }

  100% {
    opacity: 0;
    transform: translate3d(var(--drift), -120rpx, 0) scale(1.1);
  }
}
</style>
