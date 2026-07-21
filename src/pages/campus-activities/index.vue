<template>
  <view class="campus-activities-page">
    <page-nav-bar title-key="nav.campusActivitiesTitle" variant="surface" :show-back="false" />
    <student-switcher />

    <view class="campus-activities-page__main">
      <auth-gate class="campus-activities-page__gate">
        <view class="campus-activities-page__content">
          <activity-filter-bar
            :groups="filterGroups"
            :active-key="activeFilterKey"
            :active-group="activeFilterGroup"
            :is-active="isFilterActive"
            :is-selected="isOptionSelected"
            @toggle="toggleFilterPanel"
            @toggle-option="toggleFilterValue"
            @reset="resetFilters"
            @apply="applyFilters" />

          <view class="campus-activities-page__body">
            <view
              v-if="activeFilterKey"
              class="campus-activities-page__mask"
              @tap="closeFilterPanel" />
            <scroll-view
              class="campus-activities-page__scroll"
              scroll-y
              :show-scrollbar="false"
              @scrolltolower="loadMore">
              <page-skeleton v-if="loading && list.length === 0" />

              <error-state
                v-else-if="error && list.length === 0"
                :title="t('activity.loadError')"
                :description="error"
                @retry="refreshList" />

              <view v-else :class="['campus-activities-page__results', pageEnterClass]">
                <view v-if="isEmpty" class="campus-activities-page__empty">
                  <image
                    class="campus-activities-page__empty-image"
                    :src="emptyEventsImageUrl"
                    mode="widthFix" />
                  <text class="campus-activities-page__empty-text">
                    {{ t('activity.emptyTitle') }}
                  </text>
                </view>

                <view
                  v-else
                  :class="{
                    'motion-list-stagger': listStaggerEnabled,
                    'motion-enter-active': listEnterActive
                  }">
                  <activity-card
                    v-for="item in list"
                    :key="item.id"
                    class="motion-list-item"
                    :item="item"
                    @select="handleActivitySelect" />
                  <view v-if="finished && list.length > 0" class="campus-activities-page__footer">
                    {{ t('activity.noMore') }}
                  </view>
                </view>
              </view>
              <view class="campus-activities-page__bottom-spacer" />
            </scroll-view>
          </view>
        </view>
      </auth-gate>
    </view>

    <!-- #ifdef H5 -->
    <custom-tab-bar />
    <!-- #endif -->
  </view>
</template>

<script setup lang="ts">
import { activityApi } from '@/api'
import { onLoad, onPullDownRefresh, onShow } from '@dcloudio/uni-app'
// #ifdef H5
import CustomTabBar from '@/custom-tab-bar/index.vue'
// #endif
import AuthGate from '@/components/common/auth-gate.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import StudentSwitcher from '@/components/common/student-switcher.vue'
import { useAuth } from '@/composables/use-auth'
import { useListStagger } from '@/composables/use-list-stagger'
import { usePageEnter } from '@/composables/use-page-enter'
import { usePagination } from '@/composables/use-pagination'
import { useStudentContext } from '@/composables/use-student-context'
import ActivityCard from '@/pages/campus-activities/components/activity-card.vue'
import ActivityFilterBar from '@/pages/campus-activities/components/activity-filter-bar.vue'
import type {
  ActivityFilterGroup,
  ActivityFilterOption,
  ActivityFilterState,
  ActivityListItem,
  ActivityListQuery,
  ActivitySchoolOption
} from '@/types/modules/activity'
import { authNavigate } from '@/utils/auth-router'
import { refreshCustomTabBar } from '@/utils/custom-tab-bar-bridge'
import { resolveStudentSchoolExternId } from '@/utils/modules/activity-campus'
import { getMediaUrl } from '@/utils/modules/media'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

const PAGE_SIZE = 10
const emptyEventsImageUrl = getMediaUrl('null_list.png')

/** 活动列表默认校区筛选：对齐旧 consts.contiguousCampus */
const TIANHE_SCHOOL_IDS = ['ISALW', 'CL5-0002', 'CL5-0001']
const WUHAN_SCHOOL_IDS = ['ISAWH-AC', 'CL6-0003', 'CL6-0002', 'CL6-0001']

function buildDefaultCampusFilter(externId?: string): string[] {
  if (!externId) {
    return []
  }
  if (TIANHE_SCHOOL_IDS.includes(externId)) {
    return [...TIANHE_SCHOOL_IDS, 'ISA', 'ISAIEG']
  }
  if (WUHAN_SCHOOL_IDS.includes(externId)) {
    return [...WUHAN_SCHOOL_IDS, 'ISA', 'ISAIEG']
  }
  return [externId, 'ISAIEG', 'ISA']
}

function getSchoolOptionId(item: ActivitySchoolOption): string | undefined {
  const rawId = item.externId || item.extern_id || item.schoolId || item.id
  if (rawId === undefined || rawId === null || rawId === '') {
    return undefined
  }
  return String(rawId)
}

function getSchoolOptionName(item: ActivitySchoolOption, locale: string): string {
  const cnName = item.cnName || item.cn_name || item.name || ''
  const enName = item.enName || item.en_name || item.name || cnName
  return locale === 'zh-CN' ? cnName || enName : enName || cnName
}

function buildPublishMonth(monthValue?: string) {
  if (!monthValue) {
    return undefined
  }
  if (String(monthValue).includes('-')) {
    return String(monthValue)
  }
  const month = String(Number(monthValue) || 0).padStart(2, '0')
  if (month === '00') {
    return undefined
  }
  return `${new Date().getFullYear()}-${month}`
}

function buildSearchQuery(filterState: ActivityFilterState): Partial<ActivityListQuery> {
  const query: Partial<ActivityListQuery> = {}
  if (filterState.campus.length > 0) {
    query.schoolId = filterState.campus
  }
  if (filterState.state.length > 0) {
    query.status = filterState.state
  }
  const publishMonth = buildPublishMonth(filterState.time[0])
  if (publishMonth) {
    query.publishMonth = publishMonth
  }
  // 筛选 id 1/2 映射后端 priceType：0 免费、1 付费
  if (filterState.price[0] === 1) {
    query.priceType = 0
  } else if (filterState.price[0] === 2) {
    query.priceType = 1
  }
  return query
}

const { t, locale } = useI18n()
const { isLoggedIn, profile } = useAuth()
const { currentStudent } = useStudentContext()
const lastAdmissionNo = ref('')

const pagination = usePagination<ActivityListItem>({ pageSize: PAGE_SIZE })
const { list, loading, error, finished, isEmpty, loadPage, refresh } = pagination

const contentReady = computed(() => !(loading.value && list.value.length === 0))
const { pageEnterClass } = usePageEnter('fade', contentReady)
const listStaggerReady = computed(() => list.value.length > 0 && !loading.value)
const { listStaggerEnabled, listEnterActive } = useListStagger(listStaggerReady)

const filterState = ref<ActivityFilterState>({ campus: [], state: [], time: [], price: [] })
const schoolOptions = ref<ActivityFilterOption[]>([])
const activeFilterKey = ref<keyof ActivityFilterState | ''>('')
const initialized = ref(false)

const monthOptions = computed<ActivityFilterOption[]>(() => {
  const labels = t('activity.monthLabels').split(',')
  return labels.map((name, index) => ({ id: String(index + 1), name: name.trim() }))
})

const filterGroups = computed<ActivityFilterGroup[]>(() => [
  { key: 'campus', titleKey: 'activity.filterCampus', col: 3, options: schoolOptions.value },
  {
    key: 'state',
    titleKey: 'activity.filterState',
    col: 3,
    options: [
      { id: 1, name: t('activity.stateRegistering') },
      { id: 2, name: t('activity.statePublished') },
      { id: 3, name: t('activity.stateEnded') }
    ]
  },
  { key: 'time', titleKey: 'activity.filterTime', col: 4, options: monthOptions.value },
  {
    key: 'price',
    titleKey: 'activity.filterPrice',
    col: 3,
    options: [
      { id: 1, name: t('activity.priceFree') },
      { id: 2, name: t('activity.pricePaid') }
    ]
  }
])

const activeFilterGroup = computed(() =>
  filterGroups.value.find((group) => group.key === activeFilterKey.value)
)

function isFilterActive(key: keyof ActivityFilterState) {
  return filterState.value[key].length > 0
}

async function loadSchoolOptions() {
  const response = await activityApi.schoolList.get()
  if (response.code !== 0) {
    throw new Error(response.message || t('activity.loadError'))
  }
  const options: ActivityFilterOption[] = []
  for (const item of response.data || []) {
    const id = getSchoolOptionId(item)
    if (!id) {
      continue
    }
    options.push({ id, name: getSchoolOptionName(item, locale.value) })
  }
  schoolOptions.value = options
}

async function fetchPage(page: number, pageSize: number) {
  const mobile = profile.value?.phone_number || profile.value?.phone || ''
  const query: ActivityListQuery = {
    mobile,
    current: page,
    size: pageSize,
    ...buildSearchQuery(filterState.value)
  }
  const response = await activityApi.listPage.get(query)
  if (response.code !== 0) {
    throw new Error(response.message || t('activity.loadError'))
  }
  const pageResult = response.data
  const effectiveTotal =
    pageResult.total > 0
      ? pageResult.total
      : // 后端 total 为 0 时按本页条数推断是否还有下一页
        page * pageSize + (pageResult.data.length < pageSize ? 0 : 1)
  return { list: pageResult.data, total: effectiveTotal }
}

async function refreshList() {
  await refresh(fetchPage)
}

async function loadMore() {
  await loadPage(fetchPage)
}

function applyDefaultCampusFilter() {
  const externId = resolveStudentSchoolExternId(currentStudent.value)
  const campusList = buildDefaultCampusFilter(externId)
  if (campusList.length === 0) {
    return false
  }
  filterState.value.campus = campusList
  return true
}

async function initialize() {
  if (initialized.value) {
    return
  }
  try {
    await loadSchoolOptions()
    const hasDefaultCampus = applyDefaultCampusFilter()
    if (!hasDefaultCampus) {
      filterState.value = { campus: [], state: [], time: [], price: [] }
    }
    await refreshList()
    initialized.value = true
  } catch (initError) {
    initialized.value = false
    await refresh(async () => {
      throw initError instanceof Error ? initError : new Error(t('activity.loadError'))
    })
  }
}

async function reloadForStudentChange() {
  applyDefaultCampusFilter()
  await refreshList()
}

function toggleFilterPanel(key: keyof ActivityFilterState) {
  activeFilterKey.value = activeFilterKey.value === key ? '' : key
}

function closeFilterPanel() {
  activeFilterKey.value = ''
}

function toggleFilterValue(
  key: keyof ActivityFilterState,
  optionId: string | number,
  multiple: boolean
) {
  const normalizedId = key === 'state' || key === 'price' ? Number(optionId) : String(optionId)
  const currentValues = [...filterState.value[key]] as Array<string | number>
  const exists = currentValues.some((value) => value === normalizedId)
  if (multiple) {
    filterState.value[key] = exists
      ? (currentValues.filter((value) => value !== normalizedId) as never)
      : ([...currentValues, normalizedId] as never)
    return
  }
  filterState.value[key] = exists ? ([] as never) : ([normalizedId] as never)
}

function isOptionSelected(key: keyof ActivityFilterState, optionId: string | number) {
  const normalizedId = key === 'state' || key === 'price' ? Number(optionId) : String(optionId)
  return filterState.value[key].some((value) => value === normalizedId)
}

function resetFilters() {
  if (!activeFilterKey.value) {
    return
  }
  filterState.value[activeFilterKey.value] = [] as never
}

async function applyFilters() {
  closeFilterPanel()
  await refreshList()
}

const ACTIVITY_DETAIL_PAGE = '/pages/activity/detail'

function openActivityDetail(id: string | number) {
  authNavigate({
    url: ACTIVITY_DETAIL_PAGE,
    query: { id: String(id) }
  })
}

function handleActivitySelect(item: ActivityListItem) {
  openActivityDetail(item.id)
}

onLoad((query) => {
  if (query?.id) {
    openActivityDetail(query.id)
  }
})

async function syncStudentAdmission() {
  const admissionNo = currentStudent.value?.admission_no || ''
  if (!isLoggedIn.value || !initialized.value || !admissionNo) {
    lastAdmissionNo.value = admissionNo
    return
  }
  if (admissionNo === lastAdmissionNo.value) {
    return
  }
  lastAdmissionNo.value = admissionNo
  await reloadForStudentChange()
}

onShow(async () => {
  // #ifdef MP-WEIXIN
  uni.hideHomeButton?.()
  // #endif
  uni.setNavigationBarTitle({ title: t('nav.campusActivitiesTitle') })
  refreshCustomTabBar()
  if (!isLoggedIn.value) {
    initialized.value = false
    return
  }
  await initialize()
  await syncStudentAdmission()
})

watch(
  () => currentStudent.value?.admission_no,
  () => {
    void syncStudentAdmission()
  }
)

onPullDownRefresh(async () => {
  await refreshList()
  uni.stopPullDownRefresh()
})
</script>

<style scoped lang="scss">
.campus-activities-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
  background: #f5f7fb;

  &__main,
  &__gate,
  &__content {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }

  &__gate {
    overflow: hidden;
  }

  &__body {
    position: relative;
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }

  &__mask {
    position: absolute;
    inset: 0;
    z-index: 10;
    background: rgb(0 0 0 / 20%);
  }

  &__scroll {
    flex: 1;
    height: 100%;
    min-height: 0;
    padding-top: 6rpx;
  }

  &__empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 120rpx 40rpx;
  }

  &__empty-image {
    width: 280rpx;
  }

  &__empty-text {
    margin-top: 24rpx;
    font-size: 28rpx;
    color: #666;
  }

  &__footer {
    padding: 24rpx 0 40rpx;
    font-size: 26rpx;
    color: #999;
    text-align: center;
  }

  &__bottom-spacer {
    height: calc(180rpx + env(safe-area-inset-bottom));
  }
}
</style>
