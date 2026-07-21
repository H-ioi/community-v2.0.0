<template>
  <view v-if="votes.length > 0" class="home-votes">
    <swiper
      class="home-votes__swiper"
      :style="{ height: swiperHeight }"
      :indicator-dots="votes.length > 1"
      :autoplay="false"
      :circular="true"
      @change="emit('swiper-change', $event)">
      <swiper-item v-for="(vote, index) in votes" :key="vote.id">
        <view :id="`home-vote-panel-${index}`" class="home-votes__panel">
          <text class="home-votes__title">{{ pickTitle(vote) }}</text>
          <view class="home-votes__meta">
            <text class="home-votes__tag">{{ t('home.voteLabel') }}</text>
            <text class="home-votes__count">
              | {{ vote.topic_total_vote_count }} {{ t('home.voteParticipants') }}
            </text>
          </view>
          <home-vote-two-options
            v-if="vote.is_two_options"
            :topic-id="vote.id"
            :options="vote.options"
            @vote="emit('vote', $event)" />
          <home-vote-multi-options
            v-else
            :topic-id="vote.id"
            :options="vote.options"
            @vote="emit('vote', $event)" />
        </view>
      </swiper-item>
    </swiper>
  </view>
</template>

<script setup lang="ts">
import HomeVoteMultiOptions from './home-vote-multi-options.vue'
import HomeVoteTwoOptions from './home-vote-two-options.vue'
import type { VoteClickPayload, VoteTopic } from '@/types/modules/content'
import { useI18n } from 'vue-i18n'

defineProps<{
  votes: VoteTopic[]
  swiperHeight: string
}>()

const emit = defineEmits<{
  vote: [payload: VoteClickPayload]
  'swiper-change': [event: { detail: { current: number } }]
}>()

const { t, locale } = useI18n()

function pickTitle(vote: VoteTopic): string {
  if (locale.value === 'zh-CN') {
    return vote.cn_title || vote.en_title
  }
  return vote.en_title || vote.cn_title
}
</script>

<style scoped lang="scss">
.home-votes {
  padding: 10rpx 0 0;

  &__swiper {
    width: 100%;
  }

  &__panel {
    padding: 0 40rpx;
  }

  &__title {
    display: block;
    margin-bottom: 20rpx;
    color: #222;
    font-size: 32rpx;
    font-weight: 600;
    line-height: 45rpx;
  }

  &__meta {
    margin-bottom: 0;
    font-size: 22rpx;
    line-height: 30rpx;
  }

  &__tag {
    color: #ff9839;
  }

  &__count {
    color: #ababab;
  }
}

:deep(.wx-swiper-dot) {
  background: #ababab !important;
  transition: all 0.3s !important;
}

:deep(.wx-swiper-dot-active) {
  width: 40rpx !important;
  background: #2a3f54 !important;
  border-radius: 30rpx !important;
  transition: all 0.3s !important;
}
</style>
