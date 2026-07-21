<template>
  <view class="home-page">
    <page-nav-bar title-key="nav.homeTitle" variant="dark" :show-back="false">
      <template #left>
        <image
          class="home-page__lang motion-pressable"
          :src="languageIcon"
          mode="widthFix"
          @tap="toggleLanguage" />
      </template>
    </page-nav-bar>

    <student-switcher />

    <page-skeleton v-if="loading && banners.length === 0 && !noticeActive" />

    <error-state
      v-else-if="error && banners.length === 0 && !noticeActive"
      :title="t('home.loadError')"
      :description="error"
      @retry="loadHomeData" />

    <scroll-view
      v-else
      class="home-page__scroll"
      scroll-y
      :class="pageEnterClass"
      :show-scrollbar="false"
      @scrolltolower="handleScrollToLower">
      <home-notice-bar :active="noticeActive" :items="noticeItems" @tap="showNoticeDetail" />
      <home-mini-program-menu @pending="showPendingToast" />
      <home-subsystem-grid v-if="isLoggedIn" :current-student="currentStudent" />
      <home-banner-swiper :items="banners" />
      <home-votes
        :votes="votes"
        :swiper-height="voteSwiperHeight"
        @vote="handleVoteClick"
        @swiper-change="handleSwiperChange" />
      <home-feed-tabs
        :active-tab="feedActiveTab"
        :feed-loading="feedLoading"
        :feed-error="feedError"
        :recommend-activities="feedRecommendActivities"
        :recommendation-discussions="recommendationDiscussions"
        :recommendation-articles="recommendationArticles"
        :recommend-loaded="recommendLoaded"
        :discussion-tags="discussionTags"
        :selected-tag-id="selectedTagId"
        :discussions="discussions"
        :news-schools="newsSchools"
        :selected-news-school-id="selectedNewsSchoolId"
        :news-articles="newsArticles"
        :event-articles="eventArticles"
        :parent-course-articles="parentCourseArticles"
        :show-recommend-skeleton="showRecommendSkeleton"
        :show-news-skeleton="showNewsSkeleton"
        :show-event-skeleton="showEventSkeleton"
        :show-parent-course-skeleton="showParentCourseSkeleton"
        :default-main-image="feedDefaultMainImage"
        @switch-tab="feedSwitchTab"
        @toggle-discussion-tag="toggleDiscussionTag"
        @toggle-news-school="toggleNewsSchool"
        @recommend-activity-tap="handleRecommendTap"
        @discussion-tap="handleDiscussionTap"
        @update-discussion-item="updateDiscussionItem"
        @retry="refreshFeed" />
      <view class="home-page__bottom-spacer" />
    </scroll-view>

    <home-login-prompt v-if="showLoginPrompt" @login="goLogin" />
    <!-- #ifdef MP-WEIXIN -->
    <!-- 仅触发 custom-tab-bar/index.vue 编译；底栏由微信框架 custom-tab-bar 挂载 -->
    <custom-tab-bar v-if="false" />
    <!-- #endif -->
    <!-- #ifdef H5 -->
    <custom-tab-bar />
    <!-- #endif -->
  </view>
</template>

<script setup lang="ts">
import { onPullDownRefresh, onShareAppMessage, onShareTimeline, onShow } from '@dcloudio/uni-app'
import { contentApi } from '@/api'
import { homeApi } from '@/api'
import CustomTabBar from '@/custom-tab-bar/index.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import StudentSwitcher from '@/components/common/student-switcher.vue'
import HomeBannerSwiper from '@/pages/home/components/home-banner-swiper.vue'
import HomeLoginPrompt from '@/pages/home/components/home-login-prompt.vue'
import HomeMiniProgramMenu from '@/pages/home/components/home-mini-program-menu.vue'
import HomeNoticeBar from '@/pages/home/components/home-notice-bar.vue'
import HomeFeedTabs from '@/pages/home/components/home-feed-tabs.vue'
import HomeSubsystemGrid from '@/pages/home/components/home-subsystem-grid.vue'
import HomeVotes from '@/pages/home/components/home-votes.vue'
import { useAuth } from '@/composables/use-auth'
import { refreshCustomTabBar } from '@/utils/custom-tab-bar-bridge'
import { useHomeFeed } from '@/pages/home/use-home-feed'
import { useLocaleSwitcher } from '@/composables/use-locale'
import { usePageEnter } from '@/composables/use-page-enter'
import { useStudentContext } from '@/composables/use-student-context'
import type {
  HomeAnnouncement,
  HomeBannerSlide,
  HomeDiscussionDisplay,
  HomeRecommendActivity
} from '@/types/modules/home'
import type { VoteClickPayload, VoteTopic } from '@/types/modules/content'
import type { StudentItem } from '@/types/modules/user'
import { HOME_PAGE, LOGIN_PAGE, authNavigate } from '@/utils/auth-router'
import { getMediaUrl } from '@/utils/modules/media'
import { passesHomeMiniappCampusFilter } from '@/utils/modules/home-miniapp-normalize'
import { isStudentInSchool, STUDENT_STATUS_LEAVE } from '@/utils/modules/student-status'
import { getBindStudentList, getShowTouristFlag, setShowTouristFlag } from '@/utils/storage'
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

const HOME_SHARE_IMAGE = getMediaUrl('share.jpg')

function pickLocalizedText(locale: string, cnContent?: string, enContent?: string): string {
  if (locale === 'zh-CN') {
    return cnContent || enContent || ''
  }
  return enContent || cnContent || ''
}

/** Banner/推荐聚合参数：兼容后端 `admissonNo` 拼写；仅在校且已绑定校区才传 externId。 */
function buildAggregateParams(currentStudent: StudentItem | null, parentId?: string | number) {
  const params: { externId?: string; admissionNo?: string; parentId?: string | number } = {}
  if (parentId != null && parentId !== '') {
    params.parentId = parentId
  }
  if (!currentStudent) {
    return params
  }
  const admissionNo = currentStudent.admission_no ?? currentStudent.admissonNo
  if (admissionNo) {
    params.admissionNo = String(admissionNo)
  }
  if (isStudentInSchool(currentStudent) && currentStudent?.school?.extern_id) {
    params.externId = currentStudent.school.extern_id
  }
  return params
}

const { t, locale } = useI18n()
const { isLoggedIn, profile, trySilentWechatLogin, loginWithExternalToken } = useAuth()
const { currentStudent, students, fetchStudents } = useStudentContext()
const { setLocale } = useLocaleSwitcher()

const loading = ref(false)
const error = ref('')
const announcements = ref<HomeAnnouncement[]>([])
const banners = ref<HomeBannerSlide[]>([])
const noticeActive = computed(() => announcements.value.length > 0)

const contentReady = computed(
  () => !(loading.value && banners.value.length === 0 && !noticeActive.value)
)
const { pageEnterClass } = usePageEnter('fade', contentReady)

const votes = ref<VoteTopic[]>([])
const voteSwiperHeight = ref('240rpx')
const currentVoteSwiperIndex = ref(0)

/** 仅展示 visible 且截止日晚于今日零点的投票（与旧首页一致，按自然日判断）。 */
function filterActiveVotes(topics: VoteTopic[]): VoteTopic[] {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const today = `${now.getFullYear()}-${month}-${day}`
  const todayTime = new Date(today).getTime()
  return topics.filter((item) => {
    const closeTime = new Date(item.closed_at).getTime()
    return item.visible && closeTime > todayTime
  })
}

function scheduleVoteSwiperHeightUpdate(index: number) {
  setTimeout(() => {
    uni
      .createSelectorQuery()
      .select(`#home-vote-panel-${index}`)
      .boundingClientRect((rect) => {
        const box = Array.isArray(rect) ? rect[0] : rect
        if (box && typeof box.height === 'number' && box.height > 0) {
          voteSwiperHeight.value = `${box.height + 15}px`
        }
      })
      .exec()
  }, 300)
}

async function loadHomeVotes() {
  const response = await contentApi.votes.get()
  if (response.code !== 0 || !Array.isArray(response.data)) {
    votes.value = []
    return
  }
  votes.value = filterActiveVotes(response.data)
  if (votes.value.length > 0) {
    currentVoteSwiperIndex.value = 0
    scheduleVoteSwiperHeightUpdate(0)
  }
}

function handleSwiperChange(event: { detail: { current: number } }) {
  currentVoteSwiperIndex.value = event.detail.current
  scheduleVoteSwiperHeightUpdate(event.detail.current)
}

async function handleVoteClick(payload: VoteClickPayload) {
  if (!isLoggedIn.value || profile.value?.id == null) {
    uni.showToast({ title: t('home.pleaseLogInVote'), icon: 'none' })
    return
  }

  const parentId = profile.value.id
  const canVoteResponse = await contentApi.canVote.get(payload.topicid, parentId)
  if (canVoteResponse.code !== 0 || !canVoteResponse.data) {
    return
  }

  const canVoteResult = canVoteResponse.data
  if (!canVoteResult.result) {
    // reason: 1=已截止，2=今日次数用尽或不可重复投
    if (canVoteResult.reason === 1) {
      uni.showToast({ title: t('home.voteOver'), icon: 'none' })
      return
    }
    if (canVoteResult.reason === 2) {
      const topic = votes.value.find((item) => item.id === payload.topicid)
      uni.showToast({
        title: topic?.multi_vote ? t('home.finishedVoteToday') : t('home.cantVote'),
        icon: 'none'
      })
    }
    return
  }

  const voteResponse = await contentApi.vote.post(payload.optionid, parentId)
  if (voteResponse.code !== 0 || !voteResponse.data) {
    return
  }

  const topic = votes.value.find((item) => item.id === payload.topicid)
  const option = topic?.options.find((item) => item.id === payload.optionid)
  if (topic && option) {
    option.total_vote_count += 1
    topic.topic_total_vote_count += 1
  }

  const voteResult = voteResponse.data
  if (voteResult.topic_option.topic.multi_vote) {
    const remaining =
      voteResult.topic_option.topic.vote_times_per_date - voteResult.voted_count_today
    uni.showToast({
      title: t('home.canVoteCount', {
        count: voteResult.topic_option.topic.vote_times_per_date,
        today: voteResult.voted_count_today,
        remaining
      }),
      icon: 'none'
    })
  } else {
    uni.showToast({ title: t('home.successfulVoting'), icon: 'none' })
  }

  scheduleVoteSwiperHeightUpdate(currentVoteSwiperIndex.value)
}

function showTouristToast(messageKey: 'tipsTouristFirst' | 'tipsTouristGone' | 'tipsStudentLeave') {
  setTimeout(() => {
    uni.showToast({ title: t(`home.${messageKey}`), icon: 'none' })
  }, 1000)
}

/** 对齐旧 `isTourist`：登录后每会话仅提示一次，按绑定/离校状态选文案。 */
function showTouristToastIfNeeded() {
  if (!isLoggedIn.value || getShowTouristFlag()) {
    return
  }
  setShowTouristFlag(true)

  const studentList = students.value
  const bindStudentList = getBindStudentList()

  if (!studentList.length) {
    if (!bindStudentList.length) {
      showTouristToast('tipsTouristFirst')
      return
    }
    // 本地仍有绑定记录但接口未返回学生 → 绑定已过期
    const hasIsaBinding = bindStudentList.some((item) => Boolean(item.is_isa))
    showTouristToast(hasIsaBinding ? 'tipsTouristGone' : 'tipsTouristFirst')
    return
  }

  const allLeave = studentList.every(
    (item) => Boolean(item.is_isa) && Number(item.status) === STUDENT_STATUS_LEAVE
  )
  if (allLeave) {
    showTouristToast('tipsStudentLeave')
  }
}

function getHomeSharePayload() {
  return {
    title: t('home.shareTitle'),
    path: '/pages/home/index',
    imageUrl: HOME_SHARE_IMAGE
  }
}

const {
  activeTab: feedActiveTab,
  feedLoading,
  feedError,
  recommendActivities: feedRecommendActivities,
  recommendationDiscussions,
  recommendationArticles,
  recommendLoaded,
  discussionTags,
  selectedTagId,
  discussions,
  newsSchools,
  selectedNewsSchoolId,
  newsArticles,
  eventArticles,
  parentCourseArticles,
  showRecommendSkeleton,
  showNewsSkeleton,
  showEventSkeleton,
  showParentCourseSkeleton,
  defaultMainImage: feedDefaultMainImage,
  refreshFeed,
  loadMore: loadFeedMore,
  switchTab: feedSwitchTab,
  toggleDiscussionTag,
  toggleNewsSchool,
  updateDiscussionItem
} = useHomeFeed({
  currentStudent,
  parentId: computed(() => profile.value?.id)
})

const trackedStudentKey = ref('')
const trackedLoggedIn = ref(false)

const noticeItems = computed(() =>
  announcements.value
    .map((item) => pickLocalizedText(locale.value, item.cnContent, item.enContent))
    .filter(Boolean)
)
const noticeText = computed(() => noticeItems.value.join('\n'))
const showLoginPrompt = computed(() => !isLoggedIn.value)
const languageIcon = computed(() =>
  locale.value === 'zh-CN' ? getMediaUrl('lang_en.png') : getMediaUrl('lang_ch.png')
)

async function loadHomeData() {
  loading.value = true
  error.value = ''
  try {
    const aggregateParams = buildAggregateParams(currentStudent.value, profile.value?.id)
    const admissionNo = aggregateParams.admissionNo
    const [announcementResponse, bannerResponse] = await Promise.all([
      homeApi.announcementList.get(admissionNo ? { admissionNo } : {}),
      homeApi.recommendBanner.get(aggregateParams)
    ])
    if (announcementResponse.code !== 0 && bannerResponse.code !== 0) {
      throw new Error(bannerResponse.message || announcementResponse.message || t('home.loadError'))
    }
    announcements.value = announcementResponse.code === 0 ? announcementResponse.data || [] : []
    if (bannerResponse.code === 0) {
      const bannerList = bannerResponse.data || []
      banners.value = currentStudent.value
        ? bannerList.filter((item) =>
            passesHomeMiniappCampusFilter(currentStudent.value, item.schoolId)
          )
        : bannerList
    } else {
      banners.value = []
    }
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('home.loadError')
  } finally {
    loading.value = false
  }
}

function toggleLanguage() {
  const nextLocale = locale.value === 'zh-CN' ? 'en-US' : 'zh-CN'
  setLocale(nextLocale)
  uni.reLaunch({ url: HOME_PAGE })
}

function showNoticeDetail() {
  if (!noticeText.value) {
    return
  }
  uni.showModal({
    title: t('home.noticeLabel'),
    content: noticeText.value,
    showCancel: false,
    confirmText: t('home.confirm')
  })
}

function goLogin() {
  authNavigate({
    url: LOGIN_PAGE,
    query: { redirect: HOME_PAGE }
  })
}

function showPendingToast() {
  uni.showToast({ title: t('home.miniProgramWeixinOnly'), icon: 'none' })
}

function handleRecommendTap(item: HomeRecommendActivity) {
  authNavigate({
    url: '/pages/activity/detail',
    query: { id: String(item.id), share: 0 }
  })
}

function handleDiscussionTap(item: HomeDiscussionDisplay) {
  authNavigate({
    url: '/pages/article/discussion',
    query: { id: String(item.id) },
    requireAuth: true
  })
}

function resolveStudentKey(student: StudentItem | null): string {
  if (!student) {
    return ''
  }
  return String(
    student.admission_no ?? student.admissonNo ?? student.student_id ?? student.id ?? ''
  )
}

async function reloadHomeContent() {
  await Promise.all([loadHomeData(), loadHomeVotes(), refreshFeed()])
}

function handleScrollToLower() {
  loadFeedMore()
}

watch(currentStudent, (student) => {
  const nextKey = resolveStudentKey(student)
  if (!nextKey || nextKey === trackedStudentKey.value) {
    return
  }
  trackedStudentKey.value = nextKey
  void reloadHomeContent()
})

async function bootstrapHomeContent() {
  trackedLoggedIn.value = isLoggedIn.value
  trackedStudentKey.value = resolveStudentKey(currentStudent.value)
  showTouristToastIfNeeded()
  await reloadHomeContent()
}

/** 对齐旧 `otherMiniApp`：爱莎学院小程序带 token 回流登录。 */
function readExternalMiniProgramSession(): { token: string; studentIndex: number } | null {
  const ISA_ACADEMY_APP_ID = 'wx02420a023de17c00'
  const EXTERNAL_MINIAPP_SCENE = 1037

  // #ifdef MP-WEIXIN
  const options = (
    uni as unknown as {
      getLaunchOptionsSync?: () => {
        scene?: number
        referrerInfo?: {
          appId?: string
          extraData?: Record<string, unknown> | null
        }
      }
    }
  ).getLaunchOptionsSync?.()
  if (!options?.referrerInfo) {
    return null
  }
  const { appId, extraData } = options.referrerInfo
  if (appId !== ISA_ACADEMY_APP_ID || options.scene !== EXTERNAL_MINIAPP_SCENE || !extraData) {
    return null
  }
  const from = String(extraData.from ?? '')
  const token = String(extraData.token ?? '')
  if (from !== 'isa_academy' || !token) {
    return null
  }
  const rawStudentIndex = Number(extraData.currentStudentId ?? 0)
  return {
    token,
    studentIndex: Number.isFinite(rawStudentIndex) && rawStudentIndex >= 0 ? rawStudentIndex : 0
  }
  // #endif

  // #ifndef MP-WEIXIN
  // eslint-disable-next-line no-unreachable -- uni-app conditional compilation
  return null
  // #endif
}

onMounted(() => {
  void (async () => {
    const externalSession = readExternalMiniProgramSession()
    if (externalSession) {
      await loginWithExternalToken(externalSession.token, externalSession.studentIndex)
      await bootstrapHomeContent()
      return
    }

    if (!isLoggedIn.value) {
      const silentLoggedIn = await trySilentWechatLogin()
      if (silentLoggedIn) {
        await fetchStudents().catch(() => undefined)
      }
    } else {
      await fetchStudents().catch(() => undefined)
    }

    await bootstrapHomeContent()
  })()
})

onShareAppMessage(() => getHomeSharePayload())

onShareTimeline(() => {
  const payload = getHomeSharePayload()
  return {
    title: payload.title,
    query: '',
    imageUrl: payload.imageUrl
  }
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.homeTitle') })
  refreshCustomTabBar()
  const loggedInNow = isLoggedIn.value
  if (loggedInNow !== trackedLoggedIn.value) {
    trackedLoggedIn.value = loggedInNow
    if (loggedInNow) {
      void (async () => {
        await fetchStudents().catch(() => undefined)
        await bootstrapHomeContent()
      })()
    } else {
      void reloadHomeContent()
    }
    return
  }

  const nextKey = resolveStudentKey(currentStudent.value)
  if (nextKey && nextKey !== trackedStudentKey.value) {
    trackedStudentKey.value = nextKey
    showTouristToastIfNeeded()
    void reloadHomeContent()
  }
})

onPullDownRefresh(async () => {
  await reloadHomeContent()
  uni.stopPullDownRefresh()
})
</script>

<style scoped lang="scss">
.home-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  overflow: hidden;
  background: #fff;

  &__lang {
    width: 46rpx;
    height: 46rpx;
  }

  &__scroll {
    flex: 1;
    height: 0;
  }

  &__bottom-spacer {
    height: calc(180rpx + env(safe-area-inset-bottom));
  }
}
</style>
