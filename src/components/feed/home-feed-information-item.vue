<template>
  <view class="home-feed-info">
    <view class="home-feed-info__header">
      <image class="home-feed-info__avatar" :src="defaultAvatarUrl" mode="widthFix" alt="" />
      <text class="home-feed-info__school">{{ schoolName }}</text>
      <view
        v-if="!hideFavor"
        class="home-feed-info__star motion-pressable"
        @tap.stop="handleToggleFavor">
        <app-icon
          class="home-feed-info__action-icon home-feed-info__action-icon--star"
          :name="item.favored ? 'star-on' : 'star-off'"
          size="32rpx" />
      </view>
    </view>
    <view @tap="emit('tap', item)">
      <view class="home-feed-info__content">
        <text
          v-for="tag in item.tags"
          :key="`${tag.cnName}-${tag.enName}`"
          class="home-feed-info__tag">
          #{{ locale === 'zh-CN' ? tag.cnName : tag.enName }}
        </text>
        {{ contentText }}
      </view>
      <view v-if="item.images.length > 0" class="home-feed-info__images">
        <image
          v-for="image in item.images"
          :key="`${item.id}-${image}`"
          class="home-feed-info__image"
          :src="image"
          mode="aspectFill"
          alt="" />
      </view>
    </view>
    <view class="home-feed-info__footer">
      <view class="home-feed-info__meta" @tap="emit('tap', item)">
        <text v-if="item.top" class="home-feed-info__top">{{ t('home.top') }}</text>
        <text class="home-feed-info__date">{{ item.date }}</text>
      </view>
      <view class="home-feed-info__stats">
        <view class="home-feed-info__stat motion-pressable" @tap="emit('tap', item)">
          <app-icon class="home-feed-info__action-icon" name="edit" />
          <text class="home-feed-info__stat-text">{{ item.commentCount }}</text>
        </view>
        <view class="home-feed-info__stat motion-pressable" @tap.stop="handleToggleLike">
          <app-icon
            class="home-feed-info__action-icon"
            :name="item.liked ? 'like-on' : 'like-off'" />
          <text class="home-feed-info__stat-text">{{ item.likeCount }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import AppIcon from '@/components/common/app-icon.vue'
import { useHomeFeedItemActions } from '@/composables/use-home-feed-item'
import type { HomeDiscussionDisplay } from '@/types/modules/home'
import { getMediaUrl } from '@/utils/modules/media'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = withDefaults(
  defineProps<{
    item: HomeDiscussionDisplay
    hideFavor?: boolean
  }>(),
  {
    hideFavor: false
  }
)

const emit = defineEmits<{
  /** 点击正文/元信息区域，父页跳转讨论详情 `pages/article/discussion` */
  tap: [item: HomeDiscussionDisplay]
  'update:item': [item: HomeDiscussionDisplay]
}>()

const { t, locale } = useI18n()
const { togglingLike, togglingFavor, toggleFavor, toggleLike } = useHomeFeedItemActions()

const defaultAvatarUrl = getMediaUrl('foot_home_on.png')

const schoolName = computed(() =>
  locale.value === 'zh-CN' ? props.item.cnSchool : props.item.enSchool
)
const contentText = computed(() =>
  locale.value === 'zh-CN' ? props.item.cnContent : props.item.enContent
)

function handleToggleFavor() {
  if (props.hideFavor || togglingFavor.value) {
    return
  }
  void toggleFavor(props.item, (updated) => emit('update:item', updated))
}

function handleToggleLike() {
  if (props.hideFavor || togglingLike.value) {
    return
  }
  void toggleLike(props.item, (updated) => emit('update:item', updated))
}
</script>

<style scoped lang="scss">
.home-feed-info {
  padding: 30rpx 20rpx;
  margin-bottom: 15rpx;
  border-radius: 20rpx;
  background: #f7f7f7;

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

  &__star {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    padding: 4rpx;
  }

  &__action-icon {
    width: 36rpx;
    height: 36rpx;

    &--star {
      width: 32rpx;
      height: 32rpx;
    }
  }

  &__content {
    display: -webkit-box;
    overflow: hidden;
    margin-bottom: 20rpx;
    font-size: 28rpx;
    line-height: 40rpx;
    color: #000;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
  }

  &__tag {
    color: #ff9839;
  }

  &__images {
    display: flex;
    flex-wrap: wrap;
    gap: 12rpx;
    margin-bottom: 10rpx;
  }

  &__image {
    width: calc(33.33% - 8rpx);
    height: 164rpx;
    border-radius: 6rpx;
  }

  &__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 5rpx;
  }

  &__meta {
    display: flex;
    gap: 10rpx;
    align-items: center;
  }

  &__top {
    padding: 2rpx 6rpx;
    font-size: 24rpx;
    color: #d07d70;
    border: 1rpx solid #ee9e92;
    border-radius: 4rpx;
  }

  &__date {
    font-size: 28rpx;
    color: #ababab;
  }

  &__stats {
    display: flex;
    gap: 20rpx;
    align-items: center;
  }

  &__stat {
    display: flex;
    gap: 10rpx;
    align-items: center;
  }

  &__stat-text {
    font-size: 28rpx;
    color: #676767;
  }
}
</style>
