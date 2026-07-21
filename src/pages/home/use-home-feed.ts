/**
 * 首页 Feed Tab 编排：推荐 / 留言板 / 资讯 / 活动 / 家长课程。
 * 依赖 `currentStudent`、`parentId` 构建聚合参数；切换学生后须 `refreshFeed`。
 */
import { homeApi } from '@/api'
import type {
  HomeArticleDisplay,
  HomeDiscussionDisplay,
  HomeDiscussionTag,
  HomeFeedTabIndex,
  HomeNewsSchoolStat,
  HomeRecommendActivity
} from '@/types/modules/home'
import type { StudentItem } from '@/types/modules/user'
import { ACTIVITY_DEFAULT_COVER } from '@/utils/modules/activity-display'
import {
  mapArticleForReminderItem,
  passesHomeMiniappCampusFilter,
  pickCampusIdForFilter,
  pickRecommendActivityCover
} from '@/utils/modules/home-miniapp-normalize'
import {
  mapDiscussionForInformationItem,
  normalizeDiscussionRowForHome
} from '@/utils/modules/content-feed-normalize'
import { isStudentInSchool } from '@/utils/modules/student-status'
import { computed, ref, type ComputedRef, type Ref } from 'vue'
import { useI18n } from 'vue-i18n'

const PAGE_SIZE = 10

function filterDiscussionList(
  list: Record<string, unknown>[],
  currentStudent: StudentItem | null
): Record<string, unknown>[] {
  const schoolId = currentStudent?.school?.extern_id ?? null
  return list.filter((item) => {
    const visible = item.visible
    if (visible === 1 || visible === true) {
      return true
    }
    if (!schoolId) {
      return false
    }
    if (item.school === schoolId) {
      return true
    }
    if (
      item.school &&
      typeof item.school === 'object' &&
      (item.school as { extern_id?: string }).extern_id === schoolId
    ) {
      return true
    }
    if (typeof item.school === 'string' && item.school.trim() !== '') {
      return passesHomeMiniappCampusFilter(currentStudent, item.school)
    }
    return false
  })
}

interface UseHomeFeedOptions {
  currentStudent: Ref<StudentItem | null>
  parentId: ComputedRef<string | number | undefined>
}

interface CategoryArticleTabState {
  articles: Ref<HomeArticleDisplay[]>
  page: Ref<number>
  finished: Ref<boolean>
}

function buildFeedAggregateParams(currentStudent: StudentItem | null, parentId?: string | number) {
  const params: {
    externId?: string
    admissionNo?: string
    parentId?: string | number
    studentStatus?: number
    recommended?: boolean
    tagIds?: string | number
  } = { recommended: true, studentStatus: 0 }
  /** studentStatus：0=非在校/游客，1=爱莎在校生（影响 content 可见性） */
  if (parentId != null && parentId !== '') {
    params.parentId = parentId
  }
  if (currentStudent?.school?.extern_id) {
    params.externId = currentStudent.school.extern_id
  }
  if (currentStudent?.admission_no) {
    params.admissionNo = String(currentStudent.admission_no)
  }
  if (currentStudent) {
    params.studentStatus = isStudentInSchool(currentStudent) ? 1 : 0
  }
  return params
}

function isPaginatedFeedTab(tab: HomeFeedTabIndex): tab is 2 | 3 | 4 {
  return tab === 2 || tab === 3 || tab === 4
}

export function useHomeFeed(options: UseHomeFeedOptions) {
  const { t } = useI18n()
  const activeTab = ref<HomeFeedTabIndex>(0)
  const feedLoading = ref(false)
  const feedError = ref('')

  const recommendActivities = ref<Array<HomeRecommendActivity & { schoolId?: string }>>([])
  const recommendationDiscussions = ref<HomeDiscussionDisplay[]>([])
  const recommendationArticles = ref<HomeArticleDisplay[]>([])
  const recommendLoaded = ref(false)

  const discussionTags = ref<HomeDiscussionTag[]>([])
  const selectedTagId = ref<string | number | null>(null)
  const discussions = ref<HomeDiscussionDisplay[]>([])
  const discussionFinished = ref(false)

  const newsSchools = ref<HomeNewsSchoolStat[]>([])
  const selectedNewsSchoolId = ref<string | null>(null)
  const newsArticles = ref<HomeArticleDisplay[]>([])
  const newsPage = ref(1)
  const newsFinished = ref(false)

  const eventArticles = ref<HomeArticleDisplay[]>([])
  const eventPage = ref(1)
  const eventFinished = ref(false)

  const parentCourseArticles = ref<HomeArticleDisplay[]>([])
  const parentCoursePage = ref(1)
  const parentCourseFinished = ref(false)

  const showRecommendSkeleton = computed(
    () => activeTab.value === 0 && feedLoading.value && !recommendLoaded.value
  )
  const showNewsSkeleton = computed(
    () => activeTab.value === 2 && feedLoading.value && newsArticles.value.length === 0
  )
  const showEventSkeleton = computed(
    () => activeTab.value === 3 && feedLoading.value && eventArticles.value.length === 0
  )
  const showParentCourseSkeleton = computed(
    () => activeTab.value === 4 && feedLoading.value && parentCourseArticles.value.length === 0
  )
  const filteredRecommendationArticles = computed(() =>
    recommendationArticles.value.filter((item) => {
      const categoryId = Number(item.categoryId)
      return categoryId === 1 || categoryId === 3
    })
  )

  function mapRecommendActivities(
    activities: unknown[],
    currentStudent: StudentItem | null
  ): Array<HomeRecommendActivity & { schoolId?: string }> {
    const mapped: Array<HomeRecommendActivity & { schoolId?: string }> = []
    activities.forEach((item) => {
      const record = item as Record<string, unknown>
      const image = pickRecommendActivityCover(record)
      if (!image) {
        return
      }
      mapped.push({
        id: String(record.id ?? ''),
        image,
        schoolId: pickCampusIdForFilter(record)
      })
    })
    if (!currentStudent) {
      return mapped
    }
    return mapped.filter((item) => passesHomeMiniappCampusFilter(currentStudent, item.schoolId))
  }

  async function loadRecommendTab() {
    try {
      const aggregateParams = buildFeedAggregateParams(
        options.currentStudent.value,
        options.parentId.value
      )
      const response = await homeApi.recommendedAggregatePayload.get(aggregateParams)
      if (response.code !== 0 || !response.data) {
        throw new Error(response.message || t('home.loadError'))
      }
      const aggregate = response.data
      const activities = aggregate.activities || aggregate.activity || []
      recommendActivities.value = mapRecommendActivities(
        Array.isArray(activities) ? activities : [],
        options.currentStudent.value
      )

      const rawDiscussions =
        aggregate.discussions || aggregate.discussion || aggregate.recommendDiscussions || []
      const normalizedDiscussions = (Array.isArray(rawDiscussions) ? rawDiscussions : []).map(
        (item) => normalizeDiscussionRowForHome(item as Record<string, unknown>)
      )
      const visibleDiscussions = filterDiscussionList(
        normalizedDiscussions,
        options.currentStudent.value
      )
      recommendationDiscussions.value = visibleDiscussions.map((item) =>
        mapDiscussionForInformationItem(item)
      )

      const rawArticles =
        aggregate.articles || aggregate.article || aggregate.recommendArticles || []
      recommendationArticles.value = (Array.isArray(rawArticles) ? rawArticles : []).map((item) =>
        mapArticleForReminderItem(item as Record<string, unknown>)
      )
    } finally {
      recommendLoaded.value = true
    }
  }

  async function ensureDiscussionTags() {
    if (discussionTags.value.length > 0) {
      return
    }
    const response = await homeApi.discussionTagList.get()
    if (response.code === 0) {
      discussionTags.value = response.data || []
    }
  }

  async function loadMessageBoardTab() {
    await ensureDiscussionTags()
    if (discussionFinished.value) {
      return
    }
    const params = buildFeedAggregateParams(options.currentStudent.value, options.parentId.value)
    params.recommended = false
    if (selectedTagId.value != null) {
      params.tagIds = selectedTagId.value
    }
    const response = await homeApi.discussionList.get(params)
    if (response.code !== 0) {
      throw new Error(response.message || t('home.loadError'))
    }
    const rows = response.data || []
    discussions.value = rows.map((item) =>
      mapDiscussionForInformationItem(
        normalizeDiscussionRowForHome(item as Record<string, unknown>)
      )
    )
    discussionFinished.value = true
  }

  async function ensureNewsSchools() {
    if (newsSchools.value.length > 0) {
      return
    }
    const externId = options.currentStudent.value?.school?.extern_id
    const response = await homeApi.articleCategoryStats.get({
      categoryId: 1,
      externId: externId || null
    })
    if (response.code === 0) {
      newsSchools.value = (response.data || []).filter((item) => item.count > 0)
    }
  }

  async function loadCategoryArticleTab(
    categoryId: number,
    state: CategoryArticleTabState,
    append: boolean,
    externId?: string
  ) {
    if (!append) {
      state.page.value = 1
      state.finished.value = false
      state.articles.value = []
    }
    if (state.finished.value) {
      return
    }
    const student = options.currentStudent.value
    const response = await homeApi.categoryArticleList.post({
      categoryId,
      current: state.page.value,
      size: PAGE_SIZE,
      externId,
      admissionNo: student?.admission_no ? String(student.admission_no) : undefined
    })
    if (response.code !== 0 || !response.data) {
      throw new Error(response.message || t('home.loadError'))
    }
    const page = response.data
    state.articles.value = append ? [...state.articles.value, ...page.list] : page.list
    const loadedCount = state.articles.value.length
    state.finished.value = loadedCount >= page.total || page.list.length < PAGE_SIZE
    if (!state.finished.value) {
      state.page.value += 1
    }
  }

  async function loadNewsTab(append = false) {
    await ensureNewsSchools()
    const student = options.currentStudent.value
    await loadCategoryArticleTab(
      1,
      {
        articles: newsArticles,
        page: newsPage,
        finished: newsFinished
      },
      append,
      selectedNewsSchoolId.value || student?.school?.extern_id
    )
  }

  async function loadEventTab(append = false) {
    const student = options.currentStudent.value
    await loadCategoryArticleTab(
      2,
      {
        articles: eventArticles,
        page: eventPage,
        finished: eventFinished
      },
      append,
      student?.school?.extern_id
    )
  }

  async function loadParentCourseTab(append = false) {
    const student = options.currentStudent.value
    await loadCategoryArticleTab(
      3,
      {
        articles: parentCourseArticles,
        page: parentCoursePage,
        finished: parentCourseFinished
      },
      append,
      student?.school?.extern_id
    )
  }

  async function loadActiveTab(append = false) {
    if (activeTab.value === 0) {
      if (recommendLoaded.value) {
        return
      }
      await loadRecommendTab()
      return
    }
    if (activeTab.value === 1) {
      await loadMessageBoardTab()
      return
    }
    if (activeTab.value === 2) {
      await loadNewsTab(append)
      return
    }
    if (activeTab.value === 3) {
      await loadEventTab(append)
      return
    }
    await loadParentCourseTab(append)
  }

  function getActiveCategoryTabState(): CategoryArticleTabState | null {
    if (activeTab.value === 2) {
      return { articles: newsArticles, page: newsPage, finished: newsFinished }
    }
    if (activeTab.value === 3) {
      return { articles: eventArticles, page: eventPage, finished: eventFinished }
    }
    if (activeTab.value === 4) {
      return {
        articles: parentCourseArticles,
        page: parentCoursePage,
        finished: parentCourseFinished
      }
    }
    return null
  }

  async function initFeed() {
    feedLoading.value = true
    feedError.value = ''
    try {
      await loadActiveTab()
    } catch (error) {
      feedError.value = error instanceof Error ? error.message : t('home.loadError')
    } finally {
      feedLoading.value = false
    }
  }

  async function refreshFeed() {
    recommendLoaded.value = false
    discussionFinished.value = false
    newsFinished.value = false
    eventFinished.value = false
    parentCourseFinished.value = false
    newsPage.value = 1
    eventPage.value = 1
    parentCoursePage.value = 1
    recommendationDiscussions.value = []
    recommendationArticles.value = []
    discussions.value = []
    newsArticles.value = []
    eventArticles.value = []
    parentCourseArticles.value = []
    await initFeed()
  }

  async function switchTab(index: HomeFeedTabIndex) {
    if (activeTab.value === index) {
      return
    }
    activeTab.value = index
    feedLoading.value = true
    feedError.value = ''
    try {
      await loadActiveTab()
    } catch (error) {
      feedError.value = error instanceof Error ? error.message : t('home.loadError')
    } finally {
      feedLoading.value = false
    }
  }

  async function loadMore() {
    if (feedLoading.value || !isPaginatedFeedTab(activeTab.value)) {
      return
    }
    const state = getActiveCategoryTabState()
    if (!state || state.finished.value) {
      return
    }
    feedLoading.value = true
    feedError.value = ''
    try {
      await loadActiveTab(true)
    } catch (error) {
      feedError.value = error instanceof Error ? error.message : t('home.loadError')
    } finally {
      feedLoading.value = false
    }
  }

  async function toggleDiscussionTag(tagId: string | number) {
    selectedTagId.value = selectedTagId.value === tagId ? null : tagId
    discussionFinished.value = false
    discussions.value = []
    feedLoading.value = true
    feedError.value = ''
    try {
      await loadMessageBoardTab()
    } catch (error) {
      feedError.value = error instanceof Error ? error.message : t('home.loadError')
    } finally {
      feedLoading.value = false
    }
  }

  async function toggleNewsSchool(schoolId: string) {
    selectedNewsSchoolId.value = selectedNewsSchoolId.value === schoolId ? null : schoolId
    newsFinished.value = false
    newsPage.value = 1
    newsArticles.value = []
    feedLoading.value = true
    feedError.value = ''
    try {
      await loadNewsTab(false)
    } catch (error) {
      feedError.value = error instanceof Error ? error.message : t('home.loadError')
    } finally {
      feedLoading.value = false
    }
  }

  function updateDiscussionItem(updated: HomeDiscussionDisplay) {
    const patchList = (items: HomeDiscussionDisplay[]) => {
      const index = items.findIndex((row) => row.id === updated.id)
      if (index >= 0) {
        items[index] = updated
      }
    }
    patchList(recommendationDiscussions.value)
    patchList(discussions.value)
  }

  return {
    activeTab,
    feedLoading,
    feedError,
    recommendActivities,
    recommendationDiscussions,
    recommendationArticles: filteredRecommendationArticles,
    recommendLoaded,
    discussionTags,
    selectedTagId,
    discussions,
    discussionFinished,
    newsSchools,
    selectedNewsSchoolId,
    newsArticles,
    newsFinished,
    eventArticles,
    eventFinished,
    parentCourseArticles,
    parentCourseFinished,
    showRecommendSkeleton,
    showNewsSkeleton,
    showEventSkeleton,
    showParentCourseSkeleton,
    defaultMainImage: ACTIVITY_DEFAULT_COVER,
    refreshFeed,
    switchTab,
    loadMore,
    toggleDiscussionTag,
    toggleNewsSchool,
    updateDiscussionItem
  }
}
