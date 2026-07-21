<template>
  <view class="family-member-form-page">
    <auth-gate>
      <page-nav-bar title-key="nav.familyMemberEditTitle" variant="light" />
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('familyMember.loadError')"
        :description="error"
        @retry="loadPageData" />

      <view v-else class="family-member-form-page__body" :class="pageEnterClass">
        <view class="family-member-form-page__card">
          <view class="family-member-form-page__field">
            <text class="family-member-form-page__label">{{ t('familyMember.familyStatus') }}</text>
            <input
              v-model="relationships"
              class="family-member-form-page__input"
              type="text"
              maxlength="32"
              :placeholder="t('familyMember.pleaseEnter')"
              placeholder-class="family-member-form-page__placeholder" />
          </view>
          <view class="family-member-form-page__field">
            <text class="family-member-form-page__label">{{ t('familyMember.mobileNumber') }}</text>
            <input
              v-model="telephoneNumber"
              class="family-member-form-page__input"
              type="number"
              maxlength="32"
              :placeholder="t('familyMember.pleaseEnter')"
              placeholder-class="family-member-form-page__placeholder" />
          </view>
        </view>

        <view class="family-member-form-page__card">
          <text class="family-member-form-page__section-title">
            {{ t('familyMember.selectLinkedStudents') }}
          </text>
          <checkbox-group
            v-if="studentList.length > 0"
            class="family-member-form-page__checkbox-group"
            @change="handleStudentChange">
            <label
              v-for="item in studentList"
              :key="String(item.studentId ?? item.admissonNo ?? item.studentName)"
              class="family-member-form-page__checkbox-item">
              <view class="family-member-form-page__checkbox-info">
                <text class="family-member-form-page__student-name">{{ item.studentName }}</text>
                <view class="family-member-form-page__student-meta">
                  <text v-if="item.admissonNo">{{ item.admissonNo }}</text>
                  <text v-if="item.grade">{{ item.grade }}</text>
                </view>
                <text v-if="item.school" class="family-member-form-page__student-school">{{
                  item.school
                }}</text>
              </view>
              <checkbox
                :value="String(item.studentId)"
                :checked="selectedStudentIds.includes(String(item.studentId))"
                color="#2a3f54" />
            </label>
          </checkbox-group>
          <empty-state
            v-else
            class="family-member-form-page__empty"
            :title="t('familyMember.noLinkedStudents')" />
        </view>
      </view>

      <view v-if="!error" class="family-member-form-page__footer">
        <button
          class="family-member-form-page__submit motion-pressable"
          :loading="submitting"
          :disabled="submitting || loading"
          @tap="handleSubmit">
          {{ t('familyMember.confirm') }}
        </button>
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { onLoad } from '@dcloudio/uni-app'
import { familyMemberApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { usePageEnter } from '@/composables/use-page-enter'
import { useUserStore } from '@/stores/modules/user'
import type { FamilyMemberStudent } from '@/types/modules/family-member'
import { authNavigateBack } from '@/utils/auth-router'
import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const userStore = useUserStore()
const { profile } = storeToRefs(userStore)

const loading = ref(false)
const submitting = ref(false)
const error = ref('')

const contentReady = computed(() => !loading.value)
const { pageEnterClass } = usePageEnter('slide-right', contentReady)
const familymembersId = ref<string | number>('')
const parentId = ref<string | number>('')
const relationships = ref('')
const telephoneNumber = ref('')
const studentList = ref<FamilyMemberStudent[]>([])
const selectedStudentIds = ref<string[]>([])

onLoad((query) => {
  // 列表页通过 query 带入成员字段，避免编辑前再请求详情接口
  if (query?.familymembersId) {
    familymembersId.value = query.familymembersId
  }
  if (query?.parentId) {
    parentId.value = query.parentId
  }
  if (typeof query?.relationships === 'string') {
    relationships.value = query.relationships
  }
  if (typeof query?.telephoneNumber === 'string') {
    telephoneNumber.value = query.telephoneNumber
  }
  void loadPageData()
})

async function loadPageData() {
  error.value = ''
  const telephone = profile.value?.phone_number ?? profile.value?.phone ?? ''
  if (!telephone) {
    error.value = t('mine.pleaseSignIn')
    return
  }
  if (!familymembersId.value) {
    error.value = t('familyMember.loadError')
    return
  }

  loading.value = true
  try {
    const [studentResponse, selectedResponse] = await Promise.all([
      familyMemberApi.studentAllList.get(telephone),
      familyMemberApi.memberStudentIds.get(familymembersId.value)
    ])

    if (studentResponse.code !== 0) {
      throw new Error(studentResponse.message || t('familyMember.loadError'))
    }
    if (selectedResponse.code !== 0) {
      throw new Error(selectedResponse.message || t('familyMember.loadError'))
    }

    studentList.value = studentResponse.data ?? []
    selectedStudentIds.value = (selectedResponse.data ?? []).map((item) => String(item))
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('familyMember.loadError')
  } finally {
    loading.value = false
  }
}

function handleStudentChange(event: { detail: { value: string[] } }) {
  selectedStudentIds.value = event.detail.value ?? []
}

function validateForm() {
  if (!relationships.value.trim()) {
    uni.showToast({ title: t('familyMember.relationshipRequired'), icon: 'none' })
    return false
  }
  if (!telephoneNumber.value.trim()) {
    uni.showToast({ title: t('familyMember.mobileRequired'), icon: 'none' })
    return false
  }
  return true
}

async function handleSubmit() {
  if (!validateForm()) {
    return
  }

  submitting.value = true
  try {
    const response = await familyMemberApi.edit.get({
      relationships: relationships.value.trim(),
      telephoneNumber: telephoneNumber.value.trim(),
      parentId: parentId.value,
      familymembersId: familymembersId.value,
      studentIds: selectedStudentIds.value
    })

    if (response.code !== 0 || !response.data) {
      uni.showToast({
        title: response.message || t('familyMember.submitFailed'),
        icon: 'none'
      })
      return
    }

    uni.showToast({
      title: t('familyMember.success'),
      icon: 'none',
      complete: () => {
        authNavigateBack()
      }
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : t('familyMember.submitFailed')
    uni.showToast({ title: message, icon: 'none' })
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped lang="scss">
.family-member-form-page {
  min-height: 100vh;
  padding-bottom: calc(140rpx + env(safe-area-inset-bottom));
  background: #f6f7fb;

  &__body {
    padding: 20rpx;
  }

  &__card {
    padding: 30rpx;
    margin-bottom: 40rpx;
    background: #fff;
    border-radius: 12rpx;
  }

  &__field {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 30rpx;
    margin-bottom: 30rpx;
    border-bottom: 1rpx solid #ececec;

    &:last-child {
      padding-bottom: 0;
      margin-bottom: 0;
      border-bottom: none;
    }
  }

  &__label {
    flex-shrink: 0;
    margin-right: 20rpx;
    font-size: 30rpx;
    color: #333;
    white-space: nowrap;
  }

  &__input {
    flex: 1;
    min-width: 0;
    font-size: 30rpx;
    color: #333;
    text-align: right;
  }

  &__placeholder {
    font-size: 30rpx;
    color: #8c9091;
  }

  &__section-title {
    display: block;
    margin-bottom: 30rpx;
    font-size: 30rpx;
    font-weight: 500;
    line-height: 42rpx;
    color: #000;
  }

  &__checkbox-group {
    display: flex;
    flex-direction: column;
    gap: 40rpx;
  }

  &__checkbox-item {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
  }

  &__checkbox-info {
    flex: 1;
    min-width: 0;
    margin-right: 20rpx;
  }

  &__student-name {
    display: block;
    font-size: 30rpx;
    font-weight: 500;
    line-height: 42rpx;
    color: #333;
  }

  &__student-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 12rpx;
    margin-top: 8rpx;
    font-size: 26rpx;
    line-height: 36rpx;
    color: #666;
  }

  &__student-school {
    display: block;
    margin-top: 8rpx;
    font-size: 26rpx;
    line-height: 36rpx;
    color: #666;
  }

  &__empty {
    margin-top: 20rpx;
  }

  &__footer {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    padding: 6rpx 20rpx calc(40rpx + env(safe-area-inset-bottom));
    background: #fff;
    box-shadow: 0 -4rpx 14rpx rgb(0 0 0 / 15%);
  }

  &__submit {
    width: 100%;
    height: 88rpx;
    margin: 0;
    padding: 0;
    font-size: 32rpx;
    font-weight: 500;
    line-height: 88rpx;
    color: #fff;
    background: #2a3f54;
    border: none;
    border-radius: 12rpx;

    &::after {
      border: none;
    }
  }
}
</style>
