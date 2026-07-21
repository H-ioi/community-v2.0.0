<template>
  <view class="school-page">
    <page-nav-bar :title="navTitle" variant="dark" :show-back="false" />
    <student-switcher v-if="isLoggedIn" />

    <template v-if="!isLoggedIn">
      <view class="school-page__guest">
        <image class="school-page__guest-bg" :src="notLoginBgUrl" mode="widthFix" />
        <view class="school-page__guest-action">
          <view class="school-page__login-btn motion-pressable" @tap="goLogin">
            {{ t('school.login') }}
          </view>
        </view>
      </view>
    </template>

    <scroll-view
      v-else
      class="school-page__scroll"
      scroll-y
      :class="pageEnterClass"
      :show-scrollbar="false">
      <template v-if="canShowSchoolTab">
        <view class="school-page__principal motion-pressable" @tap="openPrincipalColumn">
          <view class="school-page__principal-left">
            <image
              class="school-page__principal-icon"
              :src="principalColumnIconUrl"
              mode="widthFix" />
            <text class="school-page__principal-title">{{ t('school.principalColumn') }}</text>
          </view>
          <view class="school-page__principal-right">
            <view v-if="unreadCount > 0" class="school-page__principal-badge">
              {{ unreadCount }}
            </view>
            <text class="school-page__principal-arrow">›</text>
          </view>
        </view>

        <view class="school-page__timeline-card">
          <text class="school-page__tab-title">{{ t('school.moments') }}</text>

          <page-skeleton v-if="loading && moments.length === 0" />

          <error-state
            v-else-if="error && moments.length === 0"
            :title="t('school.loadError')"
            :description="error"
            @retry="loadMoments" />

          <view v-else-if="moments.length > 0" class="school-page__timeline-list">
            <view
              :class="{
                'motion-list-stagger': listStaggerEnabled,
                'motion-enter-active': listEnterActive
              }">
              <school-timeline-item
                v-for="item in moments"
                :key="item.id"
                class="motion-list-item"
                :item="item" />
            </view>
          </view>

          <empty-state v-else :title="t('school.noData')" />
        </view>
      </template>

      <!-- canShowSchoolTab=false：非在读爱莎生（游客/离校）仅展示占位图 -->
      <view v-else class="school-page__isa-only">
        <image class="school-page__isa-only-image" :src="justIsaStudentImageUrl" mode="widthFix" />
      </view>

      <view class="school-page__bottom-spacer" />
    </scroll-view>

    <!-- #ifdef H5 -->
    <custom-tab-bar />
    <!-- #endif -->
  </view>
</template>

<script setup lang="ts">
import { contentApi } from '@/api'
// #ifdef H5
import CustomTabBar from '@/custom-tab-bar/index.vue'
// #endif
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import StudentSwitcher from '@/components/common/student-switcher.vue'
import SchoolTimelineItem from '@/pages/school/components/school-timeline-item.vue'
import { useAuth } from '@/composables/use-auth'
import { useListStagger } from '@/composables/use-list-stagger'
import { usePageEnter } from '@/composables/use-page-enter'
import { useStudentContext } from '@/composables/use-student-context'
import { refreshCustomTabBar } from '@/utils/custom-tab-bar-bridge'
import { useUserStore } from '@/stores/modules/user'
import type { SchoolMomentItem } from '@/types/modules/school'
import type { StudentItem } from '@/types/modules/user'
import { LOGIN_PAGE, authNavigate, authNavigateTo } from '@/utils/auth-router'
import { getMediaUrl } from '@/utils/modules/media'
import { onShow } from '@dcloudio/uni-app'
import { storeToRefs } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

const principalColumnIconUrl = getMediaUrl('principal_Column.png')
/** type=4 为「简报」类动态，时间轴不展示（与旧校园页一致）。 */
const MOMENT_EXCLUDED_TYPE = 4

function pickStudentName(locale: string, student: StudentItem | null): string {
  if (!student) {
    return ''
  }
  if (locale === 'zh-CN') {
    return student.cn_name || student.ch_name || student.name || student.en_name || ''
  }
  return student.en_name || student.cn_name || student.ch_name || student.name || ''
}

const { t, locale } = useI18n()
const { isLoggedIn } = useAuth()
const { currentStudent, canShowSchoolTab } = useStudentContext()
const userStore = useUserStore()
const { schoolContentUnreadCount } = storeToRefs(userStore)

const loading = ref(false)
const error = ref('')
const moments = ref<SchoolMomentItem[]>([])

const contentReady = computed(() => {
  if (!isLoggedIn.value || !canShowSchoolTab.value) {
    return true
  }
  return !(loading.value && moments.value.length === 0)
})
const { pageEnterClass } = usePageEnter('fade', contentReady)
const listStaggerReady = computed(() => moments.value.length > 0 && !loading.value)
const { listStaggerEnabled, listEnterActive } = useListStagger(listStaggerReady)

const navTitle = computed(() => {
  if (!isLoggedIn.value) {
    return ''
  }
  const name = pickStudentName(locale.value, currentStudent.value)
  return name ? `${t('school.goodMorning')}${name}` : ''
})

const unreadCount = computed(() => schoolContentUnreadCount.value)

const notLoginBgUrl = computed(() =>
  locale.value === 'zh-CN' ? getMediaUrl('not_login_ch.png') : getMediaUrl('not_login_en.png')
)

const justIsaStudentImageUrl = computed(() =>
  locale.value === 'zh-CN'
    ? getMediaUrl('justIsaStudent_ch.png')
    : getMediaUrl('justIsaStudent_en.png')
)

async function loadMoments() {
  const student = currentStudent.value
  if (!student || !canShowSchoolTab.value) {
    moments.value = []
    return
  }
  loading.value = true
  error.value = ''
  try {
    const response = await contentApi.momentList.get({
      admissionNo: student.admission_no || student.admissonNo,
      externId: student.school?.extern_id,
      current: 1,
      size: 50,
      push: 1
    })
    if (response.code !== 0) {
      throw new Error(response.message || t('school.loadError'))
    }
    moments.value = (response.data || []).filter((item) => item.type !== MOMENT_EXCLUDED_TYPE)
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('school.loadError')
  } finally {
    loading.value = false
  }
}

function goLogin() {
  authNavigate({
    url: LOGIN_PAGE,
    query: { redirect: '/pages/school/index' }
  })
}

function openPrincipalColumn() {
  authNavigateTo('/pages/student/principalcolumn/list', true)
}

async function refreshPageData() {
  if (!isLoggedIn.value) {
    moments.value = []
    return
  }
  await userStore.fetchSchoolContentUnread()
  if (canShowSchoolTab.value) {
    await loadMoments()
  } else {
    moments.value = []
  }
}

watch(currentStudent, () => {
  refreshPageData()
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.schoolTitle') })
  refreshCustomTabBar()
  refreshPageData()
})
</script>

<style scoped lang="scss">
.school-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  overflow: hidden;
  background: #fcfcfc;

  &__scroll {
    flex: 1;
    height: 0;
  }

  &__guest {
    position: relative;
    flex: 1;
    min-height: 0;
  }

  &__guest-bg {
    display: block;
    width: 100%;
  }

  &__guest-action {
    position: absolute;
    right: 0;
    bottom: calc(180rpx + env(safe-area-inset-bottom));
    left: 0;
    padding: 0 40rpx;
  }

  &__login-btn {
    height: 88rpx;
    font-size: 32rpx;
    line-height: 88rpx;
    color: #fff;
    text-align: center;
    background: #2a3f54;
    border-radius: 12rpx;
  }

  &__principal {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 88rpx;
    padding: 20rpx;
    margin: 30rpx 30rpx 0;
    background: #edf5fd;
    border-radius: 6rpx;
    box-sizing: border-box;
  }

  &__principal-left {
    display: flex;
    flex: 1;
    align-items: center;
    min-width: 0;
  }

  &__principal-icon {
    width: 50rpx;
    margin-right: 10rpx;
  }

  &__principal-title {
    overflow: hidden;
    font-size: 28rpx;
    font-weight: 500;
    color: #000;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__principal-right {
    display: flex;
    flex-shrink: 0;
    align-items: center;
  }

  &__principal-badge {
    min-width: 42rpx;
    height: 42rpx;
    padding: 0 8rpx;
    margin-right: 8rpx;
    font-size: 24rpx;
    line-height: 42rpx;
    color: #fff;
    text-align: center;
    background: #ff5b00;
    border-radius: 50%;
    box-sizing: border-box;
  }

  &__principal-arrow {
    font-size: 36rpx;
    color: #666;
  }

  &__timeline-card {
    padding: 30rpx;
    margin: 20rpx 30rpx 0;
    background: #f7f7f7;
    border-radius: 20rpx;
    box-sizing: border-box;
  }

  &__tab-title {
    display: block;
    margin-bottom: 20rpx;
    font-size: 32rpx;
    font-weight: 600;
    color: #424242;
  }

  &__timeline-list {
    margin-top: 10rpx;
  }

  &__isa-only {
    padding: 20% 40rpx 0;
  }

  &__isa-only-image {
    display: block;
    width: 100%;
  }

  &__bottom-spacer {
    height: calc(180rpx + env(safe-area-inset-bottom));
  }
}
</style>
