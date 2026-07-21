<template>
  <view class="family-member-student-page">
    <auth-gate>
      <page-nav-bar title-key="nav.familyMemberStudentTitle" variant="light" />
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('familyMember.loadError')"
        :description="error"
        @retry="loadPageData" />

      <view v-else class="family-member-student-page__body" :class="pageEnterClass">
        <view v-if="studentList.length > 0" class="family-member-student-page__card">
          <text class="family-member-student-page__section-title">
            {{ t('familyMember.selectLinkedStudents') }}
          </text>
          <checkbox-group
            class="family-member-student-page__checkbox-group"
            @change="handleStudentChange">
            <label
              v-for="item in studentList"
              :key="String(item.studentId ?? item.admissonNo ?? item.studentName)"
              class="family-member-student-page__checkbox-item">
              <view class="family-member-student-page__checkbox-info">
                <text class="family-member-student-page__student-name">{{ item.studentName }}</text>
                <view class="family-member-student-page__student-meta">
                  <text v-if="item.admissonNo">{{ item.admissonNo }}</text>
                  <text v-if="item.grade">{{ item.grade }}</text>
                </view>
                <text v-if="item.school" class="family-member-student-page__student-school">{{
                  item.school
                }}</text>
              </view>
              <!-- 主账号绑定走学号 admissionNo（非 studentId），与 add/edit 成员页 checkbox 取值不同 -->
              <checkbox
                :value="String(item.admissonNo)"
                :checked="selectedAdmissionNos.includes(String(item.admissonNo))"
                :disabled="lockedAdmissionNos.includes(String(item.admissonNo))"
                color="#2a3f54" />
            </label>
          </checkbox-group>
        </view>

        <empty-state
          v-else
          class="family-member-student-page__empty"
          :title="t('familyMember.noLinkedStudents')"
          :action-text="t('familyMember.manualAddStudent')"
          :animated="false"
          @action="goManualAddStudent" />
      </view>

      <view v-if="!error" class="family-member-student-page__footer">
        <button
          class="family-member-student-page__cancel motion-pressable"
          :disabled="submitting || loading"
          @tap="authNavigateBack">
          {{ t('familyMember.cancel') }}
        </button>
        <button
          class="family-member-student-page__submit motion-pressable"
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
import { onShow } from '@dcloudio/uni-app'
import { authApi } from '@/api'
import { familyMemberApi } from '@/api'
import { studentApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useAuth } from '@/composables/use-auth'
import { usePageEnter } from '@/composables/use-page-enter'
import { useUserStore } from '@/stores/modules/user'
import type {
  FamilyMemberBindStudentPayload,
  FamilyMemberStudent
} from '@/types/modules/family-member'
import type { RegisterGuestStudent } from '@/types/modules/user'
import { authNavigate, authNavigateBack } from '@/utils/auth-router'
import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const { fetchProfile } = useAuth()
const userStore = useUserStore()
const { profile } = storeToRefs(userStore)

const loading = ref(false)
const submitting = ref(false)
const error = ref('')

const contentReady = computed(() => !loading.value && !error.value)
const { pageEnterClass } = usePageEnter('slide-right', contentReady)
const studentList = ref<FamilyMemberStudent[]>([])
const selectedAdmissionNos = ref<string[]>([])
const lockedAdmissionNos = ref<string[]>([])

onShow(() => {
  void loadPageData()
})

async function resolvePhoneNumber(): Promise<string> {
  let phone = profile.value?.phone_number ?? profile.value?.phone ?? ''
  if (phone) {
    return phone
  }

  await fetchProfile().catch(() => undefined)
  phone = profile.value?.phone_number ?? profile.value?.phone ?? ''
  return phone
}

function goManualAddStudent() {
  authNavigate({
    url: '/pages/auth/add-student',
    requireAuth: true,
    query: { from: 'family-member-student' }
  })
}

async function loadPageData() {
  error.value = ''
  const telephone = await resolvePhoneNumber()
  if (!telephone) {
    error.value = t('mine.pleaseSignIn')
    return
  }

  const isInitial = studentList.value.length === 0
  if (isInitial) {
    loading.value = true
  }

  try {
    const [platformStudentsResponse, listResponse, boundStudentsResponse] = await Promise.all([
      familyMemberApi.studentAllList.get(telephone),
      familyMemberApi.list.get(telephone),
      studentApi.list.get()
    ])

    if (platformStudentsResponse.code !== 0) {
      throw new Error(platformStudentsResponse.message || t('familyMember.loadError'))
    }

    const platformStudents = platformStudentsResponse.data ?? []
    const listEmbedded =
      listResponse.code === 0 ? (listResponse.data?.commonFamilymembersStudentDTOList ?? []) : []
    // 对齐 list.vue：get-addstudentsList 空时回退家庭成员列表内嵌学生
    studentList.value = platformStudents.length > 0 ? platformStudents : listEmbedded

    const boundStudentsRaw = boundStudentsResponse.code === 0 ? boundStudentsResponse.data : null
    const boundStudents = Array.isArray(boundStudentsRaw) ? boundStudentsRaw : []
    const admissionNos = studentList.value
      .map((item) => String(item.admissonNo ?? ''))
      .filter(Boolean)
    const matched = boundStudents
      .map((item) => String(item.admission_no ?? item.admissonNo ?? ''))
      .filter((admissionNo) => admissionNos.includes(admissionNo))

    // 已在平台绑定的学号锁定不可取消，防止误解绑当前登录上下文学生
    lockedAdmissionNos.value = matched
    selectedAdmissionNos.value = [...matched]
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('familyMember.loadError')
  } finally {
    loading.value = false
  }
}

function handleStudentChange(event: { detail: { value: string[] } }) {
  const changed = event.detail.value ?? []
  // 已绑定学号 checkbox 为 disabled，change 事件不会带回，需合并锁定项
  selectedAdmissionNos.value = [...new Set([...lockedAdmissionNos.value, ...changed])]
}

function validateForm() {
  if (selectedAdmissionNos.value.length === 0) {
    uni.showToast({ title: t('familyMember.selectStudentRequired'), icon: 'none' })
    return false
  }
  return true
}

async function handleSubmit() {
  if (!validateForm()) {
    return
  }

  uni.showModal({
    title: '',
    content: t('familyMember.saveConfirm'),
    confirmText: t('familyMember.confirm'),
    cancelText: t('familyMember.cancel'),
    success: async (result) => {
      if (!result.confirm) {
        return
      }
      await submitBindStudents()
    }
  })
}

async function submitBindStudents() {
  submitting.value = true
  try {
    // 走用户域 bind-students（非家庭成员 add-masterstudens）；is_isa 固定 true 对齐旧 student.vue
    const students: FamilyMemberBindStudentPayload[] = selectedAdmissionNos.value.map(
      (admissionNo) => ({
        is_isa: true,
        admission_no: admissionNo
      })
    )

    const response = await authApi.bindStudents.post(students as unknown as RegisterGuestStudent[])
    if (response.code !== 0) {
      uni.showToast({
        title: response.message || t('familyMember.submitFailed'),
        icon: 'none'
      })
      return
    }

    await userStore.fetchStudents().catch(() => undefined)
    await userStore.fetchSchoolContentUnread().catch(() => undefined)

    uni.showToast({
      title: t('familyMember.success'),
      icon: 'none',
      complete: () => {
        authNavigateBack()
      }
    })
  } catch (submitError) {
    const message =
      submitError instanceof Error ? submitError.message : t('familyMember.submitFailed')
    uni.showToast({ title: message, icon: 'none' })
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped lang="scss">
.family-member-student-page {
  min-height: 100vh;
  padding-bottom: calc(140rpx + env(safe-area-inset-bottom));
  background: #f6f7fb;

  &__body {
    padding: 20rpx;
  }

  &__card {
    padding: 30rpx;
    background: #fff;
    border-radius: 12rpx;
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
    margin-top: 80rpx;

    :deep(.empty-state__title) {
      max-width: 560rpx;
      font-weight: 400;
      color: #666;
    }

    :deep(.empty-state__action) {
      height: auto;
      padding: 18rpx 48rpx;
      margin-top: 24rpx;
      font-size: 28rpx;
      font-weight: 400;
      line-height: 40rpx;
      color: #666;
      background: #fff;
      border: 2rpx solid #d9d9d9;
      border-radius: 12rpx;
    }
  }

  &__footer {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 20;
    display: flex;
    gap: 20rpx;
    padding: 6rpx 20rpx calc(40rpx + env(safe-area-inset-bottom));
    background: #fff;
    box-shadow: 0 -4rpx 14rpx rgb(0 0 0 / 15%);
  }

  &__cancel,
  &__submit {
    flex: 1;
    height: 88rpx;
    margin: 0;
    padding: 0;
    font-size: 32rpx;
    font-weight: 500;
    line-height: 88rpx;
    border-radius: 12rpx;

    &::after {
      border: none;
    }
  }

  &__cancel {
    color: #666;
    background: #fff;
    border: 2rpx solid #d9d9d9;
  }

  &__submit {
    color: #fff;
    background: #2a3f54;
    border: none;
  }
}
</style>
