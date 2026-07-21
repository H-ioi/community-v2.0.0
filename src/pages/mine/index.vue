<template>
  <view class="mine-page">
    <page-nav-bar title-key="nav.mineTitle" variant="dark" :show-back="false" />
    <student-switcher />

    <view
      v-if="showMagicNo"
      class="mine-page__overlay motion-overlay-fade"
      :class="{ 'motion-overlay-active': magicOverlayActive }"
      @tap="hideMagicNo">
      <view
        class="mine-page__magic-dialog motion-dialog-enter"
        :class="{ 'motion-overlay-active': magicOverlayActive }"
        @tap.stop>
        <view class="mine-page__magic-header">
          <text class="mine-page__magic-title">{{ t('mine.magicNoTitle') }}</text>
          <text class="mine-page__magic-close motion-pressable" @tap="hideMagicNo">×</text>
        </view>
        <view class="mine-page__magic-row">
          <input v-model="magicNo" class="mine-page__magic-input" type="text" />
          <view class="mine-page__magic-submit motion-pressable" @tap="verifyMagicNo">
            {{ t('mine.magicNoSubmit') }}
          </view>
        </view>
      </view>
    </view>

    <page-skeleton v-if="isLoggedIn && pageLoading && !pageError" />

    <error-state
      v-else-if="isLoggedIn && pageError"
      :title="t('mine.loadError')"
      :description="pageError"
      @retry="refreshPageData" />

    <view v-else class="mine-page__body" :class="pageEnterClass">
      <view class="mine-page__hero">
        <view
          class="mine-page__profile"
          :class="{ 'mine-page__profile--tap': isLoggedIn && hasBoundStudent }"
          @tap="handleProfileTap">
          <view class="mine-page__avatar-wrap">
            <view v-if="isLoggedIn && displayStudent" class="mine-page__avatar-text">
              {{ avatarInitial }}
            </view>
            <image v-else class="mine-page__avatar-image" :src="nullHeadIconUrl" mode="widthFix" />
          </view>

          <view class="mine-page__info">
            <view class="mine-page__name-row">
              <text class="mine-page__name">
                {{ isLoggedIn && displayStudent ? displayName : t('mine.notLoggedIn') }}
              </text>
              <app-icon icon="right-copy" color="rgba(255,255,255,0.6)" size="32rpx" />
            </view>
            <text v-if="isLoggedIn && schoolName" class="mine-page__school">{{ schoolName }}</text>
            <view v-if="isLoggedIn && admissionLabel" class="mine-page__id-pill">
              <text class="mine-page__id-text">{{ admissionLabel }}</text>
            </view>
          </view>

          <view
            v-if="!isLoggedIn"
            class="mine-page__login-btn motion-pressable"
            @tap.stop="goLogin">
            {{ t('mine.login') }}
          </view>
        </view>
      </view>

      <view class="mine-page__content">
        <view
          v-for="item in masterMenuItems"
          :key="item.id"
          class="mine-page__card mine-page__family motion-pressable"
          @tap="handleMenuTap(item)">
          <view class="mine-page__family-icon">
            <app-icon :icon="item.icon" color="#162839" size="40rpx" />
          </view>
          <text class="mine-page__family-label">{{ item.label }}</text>
          <app-icon icon="right-copy" color="#74777d" size="32rpx" />
        </view>

        <view class="mine-page__card mine-page__main">
          <view class="mine-page__grid">
            <view
              v-for="item in gridMenuItems"
              :key="item.id"
              class="mine-page__grid-item motion-pressable"
              @tap="handleMenuTap(item)">
              <app-icon :icon="item.icon" color="#44607b" size="48rpx" />
              <text class="mine-page__grid-label">{{ item.label }}</text>
            </view>
          </view>

          <view class="mine-page__list">
            <view
              v-for="item in listMenuItems"
              :key="item.id"
              class="mine-page__list-row motion-pressable"
              @tap="handleMenuTap(item)">
              <view class="mine-page__list-left">
                <app-icon :icon="item.icon" color="#43474c" size="40rpx" />
                <text class="mine-page__list-label">{{ item.label }}</text>
              </view>
              <app-icon icon="right-copy" color="#c4c6cd" size="32rpx" />
            </view>
          </view>
        </view>

        <view
          v-if="showLogout"
          class="mine-page__card mine-page__logout motion-pressable"
          @tap="handleLogoutTap">
          <app-icon icon="tuichudenglu" color="#ba1a1a" size="36rpx" />
          <text class="mine-page__logout-text">{{ t('mine.logout') }}</text>
        </view>
      </view>
    </view>

    <!-- #ifdef H5 -->
    <custom-tab-bar />
    <!-- #endif -->
  </view>
</template>

<script setup lang="ts">
// #ifdef H5
import CustomTabBar from '@/custom-tab-bar/index.vue'
// #endif
import { activityApi, authApi, userApi } from '@/api'
import AppIcon from '@/components/common/app-icon.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import StudentSwitcher from '@/components/common/student-switcher.vue'
import { useAuth } from '@/composables/use-auth'
import { useOverlayEnter } from '@/composables/use-overlay-enter'
import { usePageEnter } from '@/composables/use-page-enter'
import { useStudentContext } from '@/composables/use-student-context'
import { useUserStore } from '@/stores/modules/user'
import type { StudentItem } from '@/types/modules/user'
import {
  HOME_PAGE,
  LOGIN_PAGE,
  authNavigate,
  authNavigateTo,
  authReLaunch
} from '@/utils/auth-router'
import { refreshCustomTabBar } from '@/utils/custom-tab-bar-bridge'
import { resolveStudentSchoolExternId } from '@/utils/modules/activity-campus'
import { getMediaUrl } from '@/utils/modules/media'
import { setNavDirection } from '@/utils/storage'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const MY_REGISTRATION_PAGE = '/pages/mine-sub/my-registration'
/** 对齐旧 schoolIds.wuhan：仅武汉校区显示缴费记录入口 */
const WUHAN_SCHOOL_EXTERN_IDS = ['ISAWH-AC', 'CL6-0003', 'CL6-0002', 'CL6-0001']

type MineMenuId =
  | 'orderList'
  | 'orders'
  | 'favored'
  | 'comment'
  | 'liked'
  | 'customerService'
  | 'setting'
  | 'userGuidance'
  | 'staff'
  | 'logout'
  | 'familyMembers'

interface MineMenuItem {
  id: MineMenuId
  label: string
  show: boolean
  /** iconfont 类名后缀，如 `shezhi` → `icon-shezhi` */
  icon: string
}

const nullHeadIconUrl = getMediaUrl('null_head_icon.png')

const { t } = useI18n()
const { pageEnterClass } = usePageEnter('fade')
const { isLoggedIn, logout } = useAuth()
const userStore = useUserStore()
const { profile } = storeToRefs(userStore)
const { students, currentStudent, fetchStudents } = useStudentContext()

const isMaster = ref(false)
const showMagicNo = ref(false)
const magicNo = ref('')
const verifyingMagicNo = ref(false)
const pageLoading = ref(false)
const pageError = ref('')

const { overlayActive: magicOverlayActive } = useOverlayEnter(showMagicNo)

const hasBoundStudent = computed(() => students.value.length > 0)
/** 武汉校区 externId 时展示「订单列表」入口 */
const showOrderList = computed(() => {
  if (!isLoggedIn.value || !hasBoundStudent.value || !currentStudent.value) {
    return false
  }
  const externId = resolveStudentSchoolExternId(currentStudent.value)
  const normalized = String(externId).trim()
  return normalized !== '' && WUHAN_SCHOOL_EXTERN_IDS.includes(normalized)
})

const displayStudent = computed<StudentItem | null>(() => {
  if (!isLoggedIn.value) {
    return null
  }
  if (hasBoundStudent.value && currentStudent.value) {
    return currentStudent.value
  }
  const phone = profile.value?.phone_number ?? profile.value?.phone
  if (!phone) {
    return null
  }
  return { admission_no: phone, en_name: '', cn_name: '' }
})

const avatarInitial = computed(() => {
  const student = displayStudent.value
  if (!student) {
    return ''
  }
  const name = student.en_name || student.cn_name || student.name || ''
  if (name) {
    return name.charAt(0).toUpperCase()
  }
  const admissionNo = student.admission_no ?? student.admissonNo ?? ''
  return admissionNo.charAt(0)
})

const displayName = computed(() => {
  const student = displayStudent.value
  if (!student) {
    return t('mine.notLoggedIn')
  }
  return student.en_name || student.cn_name || student.name || t('mine.notLoggedIn')
})

const schoolName = computed(() => {
  const student = displayStudent.value
  const school = student?.school
  if (!school) {
    return ''
  }
  return school.en_name || school.cn_name || school.name || ''
})

const admissionLabel = computed(() => {
  const student = displayStudent.value
  if (!student?.admission_no && !student?.admissonNo) {
    return ''
  }
  return `${t('mine.idPrefix')}${student.admission_no ?? student.admissonNo}`
})

const masterMenuItems = computed<MineMenuItem[]>(() => {
  const items: MineMenuItem[] = [
    {
      id: 'familyMembers',
      label: t('mine.familyMembers'),
      show: isMaster.value,
      icon: 'huiyuan1'
    }
  ]
  return items.filter((item): item is MineMenuItem => item.show)
})

const gridMenuItems = computed<MineMenuItem[]>(() => {
  const items: MineMenuItem[] = [
    { id: 'orders', label: t('mine.myRegistration'), show: true, icon: 'wenjuan' },
    { id: 'favored', label: t('mine.myCollection'), show: true, icon: 'shoucang' },
    { id: 'comment', label: t('mine.myComment'), show: true, icon: 'pinglun' },
    { id: 'liked', label: t('mine.myLike'), show: true, icon: 'dianzan' }
  ]
  return items.filter((item): item is MineMenuItem => item.show)
})

const listMenuItems = computed<MineMenuItem[]>(() => {
  const items: MineMenuItem[] = [
    { id: 'orderList', label: t('mine.orderList'), show: showOrderList.value, icon: 'yinhangka' },
    {
      id: 'customerService',
      label: t('mine.customerService'),
      show: true,
      icon: 'xiaoxizhongxin'
    },
    { id: 'setting', label: t('mine.mySetting'), show: true, icon: 'shezhi' },
    { id: 'userGuidance', label: t('mine.userGuidance'), show: true, icon: 'yonghuzhiyin' },
    { id: 'staff', label: t('mine.staff'), show: true, icon: 'qinghuiyuan' }
  ]
  return items.filter((item): item is MineMenuItem => item.show)
})

const showLogout = computed(() => isLoggedIn.value)

async function loadProfile() {
  const response = await authApi.verifyToken.post()
  if (response.code === 0) {
    userStore.setProfile(response.data)
  }
}

async function refreshPageData() {
  if (!isLoggedIn.value) {
    isMaster.value = false
    pageLoading.value = false
    pageError.value = ''
    return
  }
  pageLoading.value = true
  pageError.value = ''
  try {
    await Promise.all([
      loadProfile().catch(() => undefined),
      fetchStudents().catch(() => undefined)
    ])
    const phone = profile.value?.phone_number ?? profile.value?.phone ?? ''
    if (!phone) {
      isMaster.value = false
      return
    }
    const masterResponse = await userApi.isMaster.get(phone)
    isMaster.value = masterResponse.data === true
  } catch (loadError) {
    pageError.value = loadError instanceof Error ? loadError.message : t('mine.loadError')
  } finally {
    pageLoading.value = false
  }
}

function hideMagicNo() {
  showMagicNo.value = false
  magicNo.value = ''
}

async function verifyMagicNo() {
  const code = magicNo.value.trim()
  if (!code || verifyingMagicNo.value) {
    return
  }
  verifyingMagicNo.value = true
  try {
    const response = await activityApi.verifyMagicNo.get(code)
    hideMagicNo()
    const verified = Boolean(
      response.data && typeof response.data === 'object' && 'result' in response.data
        ? response.data.result
        : response.data
    )
    if (!verified) {
      uni.showToast({ title: t('mine.magicNoInvalid'), icon: 'none' })
      return
    }
    authNavigate({
      url: '/pages/qrcode-scen/index',
      query: { magicNo: code }
    })
  } catch {
    hideMagicNo()
    uni.showToast({ title: t('mine.magicNoInvalid'), icon: 'none' })
  } finally {
    verifyingMagicNo.value = false
  }
}

function goLogin() {
  setNavDirection('forward')
  authNavigate({
    url: LOGIN_PAGE,
    query: { redirect: '/pages/mine/index' }
  })
}

function goUserInfo() {
  if (!isLoggedIn.value || !hasBoundStudent.value) {
    return
  }
  authNavigateTo('/pages/profile/userinfo', true)
}

function goSetting() {
  authNavigateTo('/pages/mine-sub/setting', true)
}

function goFamilyMembers() {
  authNavigateTo('/pages/family-member/list', true)
}

function goMyRegistration() {
  authNavigateTo(MY_REGISTRATION_PAGE, true)
}

function goOrderList() {
  authNavigateTo('/pages/taidiorder/list', true)
}

function goMyMessageBoard(type: 'favored' | 'comment' | 'liked') {
  authNavigate({
    url: '/pages/mine-sub/my-message-board',
    requireAuth: true,
    query: { type }
  })
}

function goCustomerService() {
  authNavigate({
    url: '/pages/message/index'
  })
}

function handleLogoutTap() {
  confirmLogout()
}

function handleMenuTap(item: MineMenuItem) {
  if (item.id === 'userGuidance') {
    const guidanceUrl = t('mine.userGuidanceUrl')
    if (guidanceUrl) {
      authNavigate({ url: '/pages/common/web-view', query: { url: guidanceUrl } })
    }
    return
  }
  if (item.id === 'staff') {
    showMagicNo.value = true
    return
  }
  if (item.id === 'customerService') {
    goCustomerService()
    return
  }
  switch (item.id) {
    case 'setting':
      goSetting()
      return
    case 'orders':
      goMyRegistration()
      return
    case 'orderList':
      goOrderList()
      return
    case 'favored':
    case 'comment':
    case 'liked':
      goMyMessageBoard(item.id)
      return
    case 'familyMembers':
      goFamilyMembers()
      return
    case 'logout':
      confirmLogout()
  }
}

function confirmLogout() {
  uni.showModal({
    title: '',
    content: t('mine.exitLoginConfirm'),
    confirmText: t('mine.confirm'),
    cancelText: t('mine.cancel'),
    success: async (result) => {
      if (!result.confirm) {
        return
      }
      try {
        await logout()
        uni.showToast({
          title: t('mine.logoutSuccess'),
          icon: 'none',
          complete: () => {
            authReLaunch(HOME_PAGE)
          }
        })
      } catch {
        authReLaunch(HOME_PAGE)
      }
    }
  })
}

function handleProfileTap() {
  if (isLoggedIn.value && hasBoundStudent.value) {
    goUserInfo()
  }
}

onLoad((query) => {
  if (typeof query?.activity_id === 'string' && query.activity_id) {
    authNavigate({
      url: MY_REGISTRATION_PAGE,
      requireAuth: true,
      query: { activity_id: query.activity_id }
    })
  }
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.mineTitle') })
  void refreshPageData()
  refreshCustomTabBar()
})
</script>

<style scoped lang="scss">
.mine-page {
  min-height: 100vh;
  padding-bottom: calc(280rpx + env(safe-area-inset-bottom));
  background: #f5f3f4;

  &__overlay {
    position: fixed;
    inset: 0;
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgb(0 0 0 / 45%);
  }

  &__magic-dialog {
    box-sizing: border-box;
    width: 80%;
    padding: 30rpx;
    background: #fff;
    border-radius: 20rpx;
  }

  &__magic-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 20rpx;
  }

  &__magic-title {
    font-size: 28rpx;
    color: #333;
  }

  &__magic-close {
    font-size: 36rpx;
    line-height: 1;
    color: #666;
  }

  &__magic-row {
    display: flex;
    align-items: stretch;
  }

  &__magic-input {
    flex: 1;
    min-width: 0;
    height: 56rpx;
    padding: 10rpx 8rpx;
    font-size: 28rpx;
    border: 1rpx solid #2a3f54;
    border-right: none;
    border-radius: 10rpx 0 0 10rpx;
  }

  &__magic-submit {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 200rpx;
    font-size: 28rpx;
    color: #fff;
    background: #2a3f54;
    border: 1rpx solid #2a3f54;
    border-radius: 0 10rpx 10rpx 0;
  }

  &__body {
    display: flex;
    flex-direction: column;
    min-height: calc(100vh - 200rpx);
  }

  &__hero {
    padding: 32rpx 48rpx 80rpx;
    background: #2a3f54;
  }

  &__profile {
    display: flex;
    align-items: center;

    &--tap:active {
      opacity: 0.92;
    }
  }

  &__avatar-wrap {
    flex-shrink: 0;
    margin-right: 40rpx;
  }

  &__avatar-text {
    box-sizing: border-box;
    width: 160rpx;
    height: 160rpx;
    font-size: 56rpx;
    font-weight: 700;
    line-height: 160rpx;
    color: #fff;
    text-align: center;
    background: rgb(255 255 255 / 10%);
    border: 4rpx solid rgb(181 200 223 / 30%);
    border-radius: 50%;
    box-shadow: 0 8rpx 24rpx rgb(0 0 0 / 12%);
  }

  &__avatar-image {
    width: 160rpx;
  }

  &__info {
    flex: 1;
    min-width: 0;
  }

  &__name-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16rpx;
  }

  &__name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-size: 36rpx;
    font-weight: 700;
    color: #fff;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__school {
    display: block;
    margin-top: 8rpx;
    font-size: 26rpx;
    line-height: 36rpx;
    color: rgb(255 255 255 / 80%);
  }

  &__id-pill {
    display: inline-flex;
    margin-top: 16rpx;
    padding: 4rpx 16rpx;
    background: rgb(255 255 255 / 10%);
    border: 1rpx solid rgb(255 255 255 / 10%);
    border-radius: 999rpx;
  }

  &__id-text {
    font-size: 22rpx;
    font-weight: 500;
    line-height: 32rpx;
    color: rgb(255 255 255 / 90%);
    letter-spacing: 0.04em;
  }

  &__login-btn {
    flex-shrink: 0;
    margin-left: 20rpx;
    padding: 12rpx 32rpx;
    font-size: 28rpx;
    color: #fff;
    white-space: nowrap;
    background: #d4ab85;
    border-radius: 999rpx;
  }

  &__content {
    flex: 1;
    padding: 0 32rpx 32rpx;
    margin-top: -48rpx;
  }

  &__card {
    overflow: hidden;
    background: #fff;
    border: 1rpx solid rgb(196 198 205 / 30%);
    border-radius: 24rpx;
    box-shadow: 0 8rpx 40rpx -8rpx rgb(0 0 0 / 5%);
  }

  &__family {
    display: flex;
    align-items: center;
    padding: 32rpx;
    margin-bottom: 24rpx;

    &:active {
      background: #f5f3f4;
    }
  }

  &__family-icon {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 80rpx;
    height: 80rpx;
    margin-right: 24rpx;
    background: #d1e4fb;
    border-radius: 16rpx;
  }

  &__family-label {
    flex: 1;
    min-width: 0;
    font-size: 32rpx;
    font-weight: 700;
    line-height: 48rpx;
    color: #1b1c1d;
  }

  &__main {
    margin-bottom: 24rpx;
  }

  &__grid {
    display: flex;
    border-bottom: 1rpx solid rgb(196 198 205 / 10%);
  }

  &__grid-item {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 32rpx 8rpx;
    border-right: 1rpx solid rgb(196 198 205 / 10%);

    &:last-child {
      border-right: none;
    }

    &:active {
      background: #f5f3f4;
    }
  }

  &__grid-label {
    margin-top: 16rpx;
    font-size: 22rpx;
    font-weight: 500;
    line-height: 32rpx;
    color: #1b1c1d;
    text-align: center;
  }

  &__list-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 32rpx;
    border-bottom: 1rpx solid rgb(196 198 205 / 10%);

    &:last-child {
      border-bottom: none;
    }

    &:active {
      background: #f5f3f4;
    }
  }

  &__list-left {
    display: flex;
    flex: 1;
    gap: 24rpx;
    align-items: center;
    min-width: 0;
  }

  &__list-label {
    font-size: 28rpx;
    line-height: 40rpx;
    color: #1b1c1d;
  }

  &__logout {
    display: flex;
    gap: 16rpx;
    align-items: center;
    justify-content: center;
    padding: 32rpx;

    &:active {
      background: rgb(186 26 26 / 6%);
    }
  }

  &__logout-text {
    font-size: 28rpx;
    font-weight: 600;
    line-height: 40rpx;
    color: #ba1a1a;
  }
}
</style>
