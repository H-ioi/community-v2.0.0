<template>
  <view class="family-member-page">
    <auth-gate>
      <page-nav-bar title-key="nav.familyMemberListTitle" variant="dark" />
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('familyMember.loadError')"
        :description="error"
        @retry="loadFamilyMembers" />

      <view v-else class="family-member-page__content" :class="pageEnterClass">
        <view class="family-member-page__card">
          <view class="family-member-page__admin motion-pressable" @tap="goBindStudents">
            <!-- 主账号（管理员）：点击进学号绑定页，与下方家庭成员列表职责分离 -->
            <image class="family-member-page__admin-avatar" :src="emptyAvatarUrl" mode="widthFix" />
            <text class="family-member-page__admin-name">
              {{ t('familyMember.administrator') }}
            </text>
            <text class="family-member-page__admin-phone">{{ masterPhone }}</text>
            <text v-if="masterStudentNames" class="family-member-page__student-names">
              {{ masterStudentNames }}
            </text>
          </view>

          <view
            v-if="memberList.length > 0"
            :class="{
              'family-member-page__list': true,
              'motion-list-stagger': listStaggerEnabled,
              'motion-enter-active': listEnterActive
            }">
            <view
              v-for="item in memberList"
              :key="String(item.familymembersId ?? item.telephoneNumber)"
              class="family-member-page__swipe motion-list-item">
              <view
                class="family-member-page__delete"
                :style="{ width: `${swipeWidth}px` }"
                @tap.stop="confirmDeleteMember(item)">
                <text class="family-member-page__delete-icon">🗑</text>
              </view>
              <view
                class="family-member-page__item"
                :style="{ transform: `translateX(${getSwipeOffset(item)}px)` }"
                @touchstart="onTouchStart($event, item)"
                @touchmove="onTouchMove($event, item)"
                @touchend="onTouchEnd(item)"
                @tap="goEditMember(item)">
                <image
                  class="family-member-page__item-avatar"
                  :src="emptyAvatarUrl"
                  mode="widthFix" />
                <view class="family-member-page__item-body">
                  <text class="family-member-page__item-relation">{{ item.relationships }}</text>
                  <text class="family-member-page__item-phone">{{ item.telephoneNumber }}</text>
                  <text
                    v-if="formatStudentNames(item.commonFamilymembersStudentDTOList)"
                    class="family-member-page__student-names">
                    {{ formatStudentNames(item.commonFamilymembersStudentDTOList) }}
                  </text>
                </view>
                <image
                  class="family-member-page__item-arrow"
                  :src="menuMoreIconUrl"
                  mode="widthFix" />
              </view>
            </view>
          </view>

          <empty-state
            v-else
            class="family-member-page__empty"
            :title="t('familyMember.emptyMembers')" />

          <view class="family-member-page__footer">
            <view class="family-member-page__add-btn motion-pressable" @tap="goAddMember">
              {{ t('familyMember.addMember') }}
            </view>
          </view>
        </view>
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app'
import { familyMemberApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useListStagger } from '@/composables/use-list-stagger'
import { usePageEnter } from '@/composables/use-page-enter'
import { useUserStore } from '@/stores/modules/user'
import type { FamilyMemberItem, FamilyMemberStudent } from '@/types/modules/family-member'
import { authNavigate } from '@/utils/auth-router'
import { getMediaUrl } from '@/utils/modules/media'
import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const emptyAvatarUrl = getMediaUrl('icon_empty_avatar.png')
const menuMoreIconUrl = getMediaUrl('my_more.png')
const swipeWidth = 45

const { t } = useI18n()
const userStore = useUserStore()
const { profile } = storeToRefs(userStore)

const loading = ref(false)
const error = ref('')
const parentId = ref<string | number>('')
const masterPhone = ref('')
const masterStudentNames = ref('')
const memberList = ref<FamilyMemberItem[]>([])

const contentReady = computed(() => !loading.value)
const { pageEnterClass } = usePageEnter('slide-right', contentReady)
const listStaggerReady = computed(() => !loading.value && memberList.value.length > 0)
const { listStaggerEnabled, listEnterActive } = useListStagger(listStaggerReady)
const swipeOffsets = ref<Record<string, number>>({})
const activeSwipeKey = ref('')
let touchStartX = 0

const phoneNumber = computed(() => profile.value?.phone_number ?? profile.value?.phone ?? '')

function getMemberKey(item: FamilyMemberItem) {
  return String(item.familymembersId ?? item.telephoneNumber ?? '')
}

function formatStudentNames(students?: FamilyMemberStudent[]) {
  if (!students?.length) {
    return ''
  }
  return students
    .map((item) => item.studentName)
    .filter(Boolean)
    .join(', ')
}

function getSwipeOffset(item: FamilyMemberItem) {
  return swipeOffsets.value[getMemberKey(item)] ?? 0
}

function resetSwipe(key = '') {
  if (key) {
    swipeOffsets.value[key] = 0
    if (activeSwipeKey.value === key) {
      activeSwipeKey.value = ''
    }
    return
  }
  swipeOffsets.value = {}
  activeSwipeKey.value = ''
}

function onTouchStart(event: TouchEvent, item: FamilyMemberItem) {
  const key = getMemberKey(item)
  touchStartX = event.touches[0]?.clientX ?? 0
  if (activeSwipeKey.value && activeSwipeKey.value !== key) {
    resetSwipe(activeSwipeKey.value)
  }
}

function onTouchMove(event: TouchEvent, item: FamilyMemberItem) {
  const key = getMemberKey(item)
  const currentX = event.touches[0]?.clientX ?? 0
  const delta = currentX - touchStartX
  const currentOffset = swipeOffsets.value[key] ?? 0

  if (delta < 0) {
    swipeOffsets.value[key] = Math.max(delta, -swipeWidth)
    activeSwipeKey.value = key
    return
  }

  if (currentOffset < 0) {
    swipeOffsets.value[key] = Math.min(0, currentOffset + delta)
  }
}

function onTouchEnd(item: FamilyMemberItem) {
  const key = getMemberKey(item)
  const offset = swipeOffsets.value[key] ?? 0
  swipeOffsets.value[key] = offset < -swipeWidth / 2 ? -swipeWidth : 0
  activeSwipeKey.value = swipeOffsets.value[key] === 0 ? '' : key
}

function goAddMember() {
  if (!parentId.value) {
    uni.showToast({ title: t('familyMember.loadError'), icon: 'none' })
    return
  }
  resetSwipe()
  authNavigate({
    url: '/pages/family-member/add',
    requireAuth: true,
    query: { parentId: parentId.value }
  })
}

function goEditMember(item: FamilyMemberItem) {
  // 左滑露出删除按钮时，点击行仅收起滑条，不进入编辑（对齐旧版 swipe-cell 交互）
  if ((swipeOffsets.value[getMemberKey(item)] ?? 0) < 0) {
    resetSwipe(getMemberKey(item))
    return
  }
  if (!item.familymembersId) {
    return
  }
  authNavigate({
    url: '/pages/family-member/edit',
    requireAuth: true,
    query: {
      familymembersId: item.familymembersId,
      parentId: parentId.value,
      relationships: item.relationships ?? '',
      telephoneNumber: item.telephoneNumber ?? ''
    }
  })
}

function goBindStudents() {
  resetSwipe()
  authNavigate({
    url: '/pages/family-member/student',
    requireAuth: true
  })
}

function confirmDeleteMember(item: FamilyMemberItem) {
  if (!item.familymembersId) {
    return
  }

  uni.showModal({
    title: '',
    content: t('familyMember.deleteConfirm'),
    confirmText: t('familyMember.confirm'),
    cancelText: t('familyMember.cancel'),
    success: async (result) => {
      if (!result.confirm) {
        resetSwipe(getMemberKey(item))
        return
      }
      await deleteMember(item)
    }
  })
}

async function deleteMember(item: FamilyMemberItem) {
  if (!item.familymembersId) {
    return
  }

  try {
    const response = await familyMemberApi.remove.get(item.familymembersId)
    if (response.code !== 0 || !response.data) {
      uni.showToast({
        title: response.message || t('familyMember.deleteFailed'),
        icon: 'none'
      })
      resetSwipe(getMemberKey(item))
      return
    }

    uni.showToast({ title: t('familyMember.success'), icon: 'none' })
    resetSwipe()
    await loadFamilyMembers()
  } catch (loadError) {
    const message = loadError instanceof Error ? loadError.message : t('familyMember.deleteFailed')
    uni.showToast({ title: message, icon: 'none' })
    resetSwipe(getMemberKey(item))
  }
}

async function loadFamilyMembers() {
  const telephoneNumber = phoneNumber.value
  if (!telephoneNumber) {
    error.value = t('mine.pleaseSignIn')
    return
  }

  loading.value = true
  error.value = ''
  resetSwipe()

  try {
    // 成员列表与主账号已绑学生分接口：后者用于顶部管理员卡展示，优先于列表内嵌学生数据
    const [listResponse, studentResponse] = await Promise.all([
      familyMemberApi.list.get(telephoneNumber),
      familyMemberApi.studentAllList.get(telephoneNumber)
    ])

    if (listResponse.code !== 0) {
      throw new Error(listResponse.message || t('familyMember.loadError'))
    }

    const userData = listResponse.data
    parentId.value = userData?.parentId ?? ''
    masterPhone.value = userData?.masterTelephoneNumber ?? telephoneNumber
    masterStudentNames.value = formatStudentNames(
      studentResponse.data?.length
        ? studentResponse.data
        : userData?.commonFamilymembersStudentDTOList // studentAllList 空时回退列表接口内嵌数据
    )
    memberList.value = userData?.commonFamilymembersDTOList ?? []
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('familyMember.loadError')
  } finally {
    loading.value = false
  }
}

onShow(() => {
  void loadFamilyMembers()
})
</script>

<style scoped lang="scss">
.family-member-page {
  min-height: 100vh;
  background: #2a3f54;

  &__content {
    box-sizing: border-box;
    padding: 24rpx 26rpx 60rpx;
  }

  &__card {
    background: #44607b;
    border-radius: 20rpx;
  }

  &__admin {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 80rpx 20rpx 0;
  }

  &__admin-avatar {
    position: absolute;
    top: 0;
    left: 50%;
    width: 100rpx;
    height: 100rpx;
    background: #2a3f54;
    border-radius: 50%;
    transform: translate(-50%, -50%);
  }

  &__admin-name {
    font-size: 40rpx;
    font-weight: 500;
    line-height: 56rpx;
    color: #fff;
  }

  &__admin-phone {
    font-size: 24rpx;
    line-height: 34rpx;
    color: rgb(255 255 255 / 67%);
  }

  &__student-names {
    max-width: 460rpx;
    margin-top: 10rpx;
    overflow: hidden;
    font-size: 26rpx;
    line-height: 36rpx;
    color: #d4ab85;
    text-align: center;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__list {
    margin-bottom: 60rpx;
  }

  &__swipe {
    position: relative;
    overflow: hidden;
  }

  &__delete {
    position: absolute;
    top: 0;
    right: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    background: #df3752;
  }

  &__delete-icon {
    font-size: 40rpx;
    line-height: 1;
    color: #fff;
  }

  &__item {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    height: 158rpx;
    padding: 0 30rpx;
    background: #44607b;
    border-bottom: 2rpx solid rgb(255 255 255 / 8%);
    transition: transform 0.15s ease;

    &:active {
      background: #2c3d53;
    }
  }

  &__item-avatar {
    flex-shrink: 0;
    width: 76rpx;
    height: 76rpx;
    margin-right: 20rpx;
    background: #44607b;
    border-radius: 50%;
  }

  &__item-body {
    flex: 1;
    min-width: 0;
  }

  &__item-relation {
    display: block;
    font-size: 30rpx;
    line-height: 42rpx;
    color: #fff;
  }

  &__item-phone {
    display: block;
    font-size: 24rpx;
    line-height: 34rpx;
    color: rgb(255 255 255 / 67%);
  }

  &__item-arrow {
    flex-shrink: 0;
    width: 14rpx;
    margin-left: 10rpx;
  }

  &__empty {
    padding: 40rpx 32rpx 20rpx;
  }

  &__footer {
    display: flex;
    align-items: center;
    justify-content: center;
    padding-bottom: 30rpx;
  }

  &__add-btn {
    padding: 12rpx 30rpx;
    font-size: 30rpx;
    color: #d4ab85;
    border: 2rpx solid #d4ab85;
    border-radius: 34rpx;
  }
}
</style>
