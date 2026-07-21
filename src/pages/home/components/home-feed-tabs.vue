<template>
  <view class="home-feed-tabs" :class="{ 'home-feed-tabs--zh': locale === 'zh-CN' }">
    <scroll-view class="home-feed-tabs__nav" scroll-x :show-scrollbar="false">
      <view class="home-feed-tabs__nav-inner">
        <view
          v-for="(tab, index) in tabs"
          :key="tab.key"
          class="home-feed-tabs__tab"
          :class="{ 'home-feed-tabs__tab--active': activeTab === index }"
          @tap="emit('switch-tab', index as HomeFeedTabIndex)">
          <view class="home-feed-tabs__tab-label">
            <text class="home-feed-tabs__tab-text">{{ t(tab.labelKey) }}</text>
          </view>
        </view>
      </view>
    </scroll-view>

    <view v-if="feedError" class="home-feed-tabs__error">
      <text class="home-feed-tabs__error-text">{{ feedError }}</text>
      <text class="home-feed-tabs__retry motion-pressable" @tap="emit('retry')">
        {{ t('home.retry') }}
      </text>
    </view>

    <view
      v-if="activeTab === 0"
      class="home-feed-tabs__panel motion-panel-fade"
      :class="{ 'motion-overlay-active': panelEnterActive }">
      <page-skeleton v-if="showRecommendSkeleton" />
      <view v-else :class="['motion-enter-fade', { 'motion-enter-active': recommendFadeActive }]">
        <view
          class="home-feed-tabs__feed-stagger"
          :class="{
            'motion-list-stagger': recommendStaggerEnabled,
            'motion-enter-active': recommendStaggerActive
          }">
          <image
            v-for="(item, index) in recommendActivities"
            :key="item.id"
            class="home-feed-tabs__recommend-image motion-list-item motion-pressable"
            :class="{
              // 奇数个推荐活动时首图通栏，其余两列
              'home-feed-tabs__recommend-image--wide':
                recommendActivities.length % 2 === 1 && index === 0
            }"
            :src="item.image"
            mode="aspectFill"
            @tap="emit('recommend-activity-tap', item)" />
          <home-feed-information-item
            v-for="item in recommendationDiscussions"
            :key="`discussion-${item.id}`"
            class="motion-list-item home-feed-tabs__feed-item"
            :item="item"
            @tap="emit('discussion-tap', item)"
            @update:item="emit('update-discussion-item', $event)" />
          <home-feed-reminder-item
            v-for="item in recommendationArticles"
            :key="`article-${item.id}`"
            class="motion-list-item home-feed-tabs__feed-item"
            :item="item"
            :default-main-image="defaultMainImage"
            @tap="handleArticleTap(item)" />
        </view>
        <empty-state
          v-if="
            recommendLoaded &&
            recommendActivities.length === 0 &&
            recommendationDiscussions.length === 0 &&
            recommendationArticles.length === 0
          "
          :title="feedError || t('home.noRecommend')" />
      </view>
    </view>

    <view
      v-else-if="activeTab === 1"
      class="home-feed-tabs__panel motion-panel-fade"
      :class="{ 'motion-overlay-active': panelEnterActive }">
      <view class="home-feed-tabs__tags">
        <view
          v-for="tag in discussionTags"
          :key="tag.id"
          class="home-feed-tabs__tag motion-chip"
          :class="{ 'home-feed-tabs__tag--active': selectedTagId === tag.id }"
          @tap="emit('toggle-discussion-tag', tag.id)">
          <text class="home-feed-tabs__tag-hash">#</text>
          {{ locale === 'zh-CN' ? tag.cnName : tag.enName }}
        </view>
      </view>
      <page-skeleton v-if="feedLoading && discussions.length === 0" />
      <view v-else :class="['motion-enter-fade', { 'motion-enter-active': discussionFadeActive }]">
        <view
          :class="{
            'motion-list-stagger': discussionStaggerEnabled,
            'motion-enter-active': discussionStaggerActive
          }">
          <home-feed-information-item
            v-for="item in discussions"
            :key="`board-${item.id}`"
            class="motion-list-item"
            :item="item"
            @tap="emit('discussion-tap', item)"
            @update:item="emit('update-discussion-item', $event)" />
        </view>
        <empty-state
          v-if="!feedLoading && discussions.length === 0"
          :title="t('home.noMessageBoard')" />
      </view>
    </view>

    <view
      v-else-if="activeTab === 2"
      class="home-feed-tabs__panel motion-panel-fade"
      :class="{ 'motion-overlay-active': panelEnterActive }">
      <page-skeleton v-if="showNewsSkeleton" />
      <view v-else :class="['motion-enter-fade', { 'motion-enter-active': newsFadeActive }]">
        <view v-if="newsSchools.length > 0" class="home-feed-tabs__schools">
          <view
            v-for="school in newsSchools"
            :key="school.schoolId"
            class="home-feed-tabs__school motion-chip"
            :class="{ 'home-feed-tabs__school--active': selectedNewsSchoolId === school.schoolId }"
            :style="{ backgroundImage: `url(${schoolCardBgUrl})` }"
            @tap="emit('toggle-news-school', school.schoolId)">
            <view class="home-feed-tabs__school-name">
              {{ locale === 'zh-CN' ? school.cnName : school.enName }}
            </view>
            <view class="home-feed-tabs__school-count">
              {{ school.count }} {{ t('home.articles') }}
            </view>
          </view>
        </view>
        <view
          class="home-feed-tabs__news-list"
          :class="{
            'motion-list-stagger': newsStaggerEnabled,
            'motion-enter-active': newsStaggerActive
          }">
          <home-feed-reminder-item
            v-for="item in newsArticles"
            :key="`news-${item.id}`"
            class="motion-list-item"
            :item="item"
            :default-main-image="defaultMainImage"
            @tap="handleArticleTap(item)" />
        </view>
        <empty-state v-if="!feedLoading && newsArticles.length === 0" :title="t('home.noNews')" />
        <view v-if="feedLoading && newsArticles.length > 0" class="home-feed-tabs__loading-more">
          {{ t('home.loadingMore') }}
        </view>
      </view>
    </view>

    <view
      v-else-if="activeTab === 3"
      class="home-feed-tabs__panel motion-panel-fade"
      :class="{ 'motion-overlay-active': panelEnterActive }">
      <page-skeleton v-if="showEventSkeleton" />
      <view v-else :class="['motion-enter-fade', { 'motion-enter-active': eventFadeActive }]">
        <view
          v-if="eventArticles.length > 0"
          class="home-feed-tabs__events"
          :class="{
            'motion-list-stagger': eventStaggerEnabled,
            'motion-enter-active': eventStaggerActive
          }">
          <home-feed-event-item
            v-for="item in eventArticles"
            :key="`event-${item.id}`"
            class="motion-list-item"
            :item="item"
            :default-main-image="defaultMainImage"
            @tap="handleArticleTap(item)" />
        </view>
        <empty-state v-else-if="!feedLoading" :title="t('home.noEvents')" />
        <view v-if="feedLoading && eventArticles.length > 0" class="home-feed-tabs__loading-more">
          {{ t('home.loadingMore') }}
        </view>
      </view>
    </view>

    <view
      v-else
      class="home-feed-tabs__panel motion-panel-fade"
      :class="{ 'motion-overlay-active': panelEnterActive }">
      <page-skeleton v-if="showParentCourseSkeleton" />
      <view
        v-else
        :class="['motion-enter-fade', { 'motion-enter-active': parentCourseFadeActive }]">
        <view
          v-if="parentCourseArticles.length > 0"
          class="home-feed-tabs__news-list"
          :class="{
            'motion-list-stagger': parentCourseStaggerEnabled,
            'motion-enter-active': parentCourseStaggerActive
          }">
          <home-feed-reminder-item
            v-for="item in parentCourseArticles"
            :key="`parent-course-${item.id}`"
            class="motion-list-item"
            :item="item"
            :default-main-image="defaultMainImage"
            @tap="handleArticleTap(item)" />
        </view>
        <empty-state v-else-if="!feedLoading" :title="t('home.noParentCourse')" />
        <view
          v-if="feedLoading && parentCourseArticles.length > 0"
          class="home-feed-tabs__loading-more">
          {{ t('home.loadingMore') }}
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import EmptyState from '@/components/common/empty-state.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import HomeFeedInformationItem from '@/components/feed/home-feed-information-item.vue'
import HomeFeedEventItem from './home-feed-event-item.vue'
import HomeFeedReminderItem from './home-feed-reminder-item.vue'
import type {
  HomeArticleDisplay,
  HomeDiscussionDisplay,
  HomeDiscussionTag,
  HomeFeedTabIndex,
  HomeNewsSchoolStat,
  HomeRecommendActivity
} from '@/types/modules/home'
import { useContentFade, useListStagger } from '@/composables/use-list-stagger'
import { navigateToHomeArticle } from '@/composables/use-home-article-nav'
import { getMediaUrl } from '@/utils/modules/media'
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps<{
  activeTab: HomeFeedTabIndex
  feedLoading: boolean
  feedError: string
  recommendActivities: HomeRecommendActivity[]
  recommendationDiscussions: HomeDiscussionDisplay[]
  recommendationArticles: HomeArticleDisplay[]
  recommendLoaded: boolean
  discussionTags: HomeDiscussionTag[]
  selectedTagId: string | number | null
  discussions: HomeDiscussionDisplay[]
  newsSchools: HomeNewsSchoolStat[]
  selectedNewsSchoolId: string | null
  newsArticles: HomeArticleDisplay[]
  eventArticles: HomeArticleDisplay[]
  parentCourseArticles: HomeArticleDisplay[]
  showRecommendSkeleton: boolean
  showNewsSkeleton: boolean
  showEventSkeleton: boolean
  showParentCourseSkeleton: boolean
  defaultMainImage: string
}>()

const recommendContentReady = computed(() => !props.showRecommendSkeleton)
const { fadeActive: recommendFadeActive } = useContentFade(recommendContentReady)
const recommendStaggerReady = computed(
  () =>
    !props.showRecommendSkeleton &&
    (props.recommendActivities.length > 0 ||
      props.recommendationDiscussions.length > 0 ||
      props.recommendationArticles.length > 0)
)
const { listStaggerEnabled: recommendStaggerEnabled, listEnterActive: recommendStaggerActive } =
  useListStagger(recommendStaggerReady)

const discussionContentReady = computed(
  () => !(props.feedLoading && props.discussions.length === 0)
)
const { fadeActive: discussionFadeActive } = useContentFade(discussionContentReady)
const discussionStaggerReady = computed(() => !props.feedLoading && props.discussions.length > 0)
const { listStaggerEnabled: discussionStaggerEnabled, listEnterActive: discussionStaggerActive } =
  useListStagger(discussionStaggerReady)

const newsContentReady = computed(() => !props.showNewsSkeleton)
const { fadeActive: newsFadeActive } = useContentFade(newsContentReady)
const newsStaggerReady = computed(() => !props.showNewsSkeleton && props.newsArticles.length > 0)
const { listStaggerEnabled: newsStaggerEnabled, listEnterActive: newsStaggerActive } =
  useListStagger(newsStaggerReady)

const eventContentReady = computed(() => !props.showEventSkeleton)
const { fadeActive: eventFadeActive } = useContentFade(eventContentReady)
const eventStaggerReady = computed(() => !props.showEventSkeleton && props.eventArticles.length > 0)
const { listStaggerEnabled: eventStaggerEnabled, listEnterActive: eventStaggerActive } =
  useListStagger(eventStaggerReady)

const parentCourseContentReady = computed(() => !props.showParentCourseSkeleton)
const { fadeActive: parentCourseFadeActive } = useContentFade(parentCourseContentReady)
const parentCourseStaggerReady = computed(
  () => !props.showParentCourseSkeleton && props.parentCourseArticles.length > 0
)
const {
  listStaggerEnabled: parentCourseStaggerEnabled,
  listEnterActive: parentCourseStaggerActive
} = useListStagger(parentCourseStaggerReady)

const emit = defineEmits<{
  'switch-tab': [index: HomeFeedTabIndex]
  'toggle-discussion-tag': [tagId: string | number]
  'toggle-news-school': [schoolId: string]
  'recommend-activity-tap': [item: HomeRecommendActivity]
  'discussion-tap': [item: HomeDiscussionDisplay]
  'update-discussion-item': [item: HomeDiscussionDisplay]
  retry: []
}>()

const { t, locale } = useI18n()

const schoolCardBgUrl = getMediaUrl('school_back.png')

function handleArticleTap(item: HomeArticleDisplay) {
  navigateToHomeArticle({
    id: item.id,
    wechatUrl: item.wechatUrl
  })
}

const tabs = [
  { key: 'recommend', labelKey: 'home.recommendation' },
  { key: 'message', labelKey: 'home.message_board' },
  { key: 'news', labelKey: 'home.news' },
  { key: 'events', labelKey: 'home.events' },
  { key: 'parentCourse', labelKey: 'home.parentCourse' }
] as const

const panelEnterActive = ref(false)

watch(
  () => props.activeTab,
  () => {
    panelEnterActive.value = false
    void nextTick(() => {
      panelEnterActive.value = true
    })
  },
  { immediate: true }
)

onMounted(() => {
  panelEnterActive.value = true
})
</script>

<style scoped lang="scss">
.home-feed-tabs {
  padding: 0 30rpx 40rpx;

  &--zh &__nav-inner {
    justify-content: space-around;
  }

  &__nav {
    width: 100%;
    margin-bottom: 20rpx;
    white-space: nowrap;
  }

  &__nav-inner {
    display: inline-flex;
    gap: 24rpx;
    min-width: 100%;
    height: 80rpx;
    align-items: center;
  }

  &__tab {
    flex: none;
  }

  &__tab-label {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 80rpx;
  }

  &__tab-text {
    position: relative;
    z-index: 1;
    font-size: 30rpx;
    line-height: 42rpx;
    font-weight: 400;
    color: #333;
  }

  &__tab--active &__tab-label::after {
    position: absolute;
    right: 0;
    bottom: 8px;
    left: 0;
    z-index: 0;
    height: 12px;
    content: '';
    background: rgba(221, 202, 176, 1);
  }

  &__tab--active &__tab-text {
    font-size: 36rpx;
    line-height: 56rpx;
    font-weight: 600;
    color: #000;
  }

  &__error {
    display: flex;
    gap: 16rpx;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 20rpx;
    font-size: 26rpx;
    color: #d07d70;
  }

  &__error-text {
    flex: 1;
  }

  &__retry {
    flex: none;
    color: #2a3f54;
  }

  &__recommend-grid,
  &__feed-stagger {
    display: flex;
    flex-wrap: wrap;
    gap: 10rpx;
    padding: 10rpx 0;
  }

  &__feed-item {
    width: 100%;
  }

  &__recommend-image {
    width: calc(50% - 5rpx);
    height: 220rpx;
    border-radius: 12rpx;

    &--wide {
      width: 100%;
      height: 320rpx;
    }
  }

  &__tags {
    margin-bottom: 20rpx;
  }

  &__tag {
    display: inline-block;
    padding: 10rpx 20rpx;
    margin-right: 10rpx;
    margin-bottom: 20rpx;
    font-size: 26rpx;
    background: #f3f3f3;
    border-radius: 100rpx;

    &--active {
      color: #fff;
      background: #999;
    }
  }

  &__tag-hash {
    color: #ff9839;
  }

  &__schools {
    display: flex;
    flex-wrap: wrap;
    gap: 10rpx;
    margin-bottom: 20rpx;
  }

  &__school {
    width: calc(33.33% - 7rpx);
    padding: 14rpx 10rpx;
    font-size: 22rpx;
    line-height: 30rpx;
    color: #fff;
    text-align: center;
    background-color: #18252d;
    background-repeat: no-repeat;
    background-position: center;
    background-size: cover;
    border-radius: 6rpx;
    box-sizing: border-box;

    &--active {
      font-weight: 600;
      color: #ddcab0;
    }
  }

  &__school-name {
    margin-bottom: 5rpx;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__news-list {
    margin-top: 20rpx;
  }

  &__events {
    padding-top: 10rpx;
  }

  &__loading-more {
    padding: 20rpx 0;
    font-size: 24rpx;
    color: #999;
    text-align: center;
  }
}
</style>
