<template>
  <view class="activity-student-item-page">
    <page-nav-bar title-key="nav.activityStudentItemTitle" variant="light" />

    <auth-gate class="activity-student-item-page__gate">
      <view class="activity-student-item-page__body" :class="pageEnterClass">
        <scroll-view class="activity-student-item-page__scroll" scroll-y :show-scrollbar="false">
          <view class="activity-student-item-page__card">
            <view class="activity-student-item-page__row">
              <text class="activity-student-item-page__label">
                {{ t('activity.studentFormName') }}
              </text>
              <input
                v-model="form.name"
                class="activity-student-item-page__input"
                type="text"
                :placeholder="t('form.pleaseEnter')"
                placeholder-class="activity-student-item-page__placeholder" />
            </view>

            <picker
              mode="selector"
              :range="genderLabels"
              :value="genderIndex"
              @change="handleGenderChange">
              <view class="activity-student-item-page__row activity-student-item-page__row--click">
                <text class="activity-student-item-page__label">
                  {{ t('activity.studentFormGender') }}
                </text>
                <text
                  class="activity-student-item-page__value"
                  :class="{ 'activity-student-item-page__value--placeholder': !form.gender }">
                  {{ genderDisplay || t('form.pleaseSelect') }}
                </text>
                <app-icon
                  icon="right-copy"
                  color="#B8BDC7"
                  size="32rpx"
                  class="activity-student-item-page__arrow" />
              </view>
            </picker>

            <picker
              mode="date"
              :value="form.birthday || today"
              :end="today"
              @change="handleBirthdayChange">
              <view class="activity-student-item-page__row activity-student-item-page__row--click">
                <text class="activity-student-item-page__label">
                  {{ t('activity.studentFormBirthday') }}
                </text>
                <text
                  class="activity-student-item-page__value"
                  :class="{ 'activity-student-item-page__value--placeholder': !form.birthday }">
                  {{ form.birthday || t('form.pleaseSelect') }}
                </text>
                <app-icon
                  icon="right-copy"
                  color="#B8BDC7"
                  size="32rpx"
                  class="activity-student-item-page__arrow" />
              </view>
            </picker>

            <view class="activity-student-item-page__row">
              <text class="activity-student-item-page__label">
                {{ t('activity.studentFormSchool') }}
              </text>
              <input
                v-model="form.school_name"
                class="activity-student-item-page__input"
                type="text"
                :placeholder="t('form.pleaseEnter')"
                placeholder-class="activity-student-item-page__placeholder" />
            </view>
          </view>
        </scroll-view>

        <view class="activity-student-item-page__footer">
          <view
            class="activity-student-item-page__submit motion-pressable"
            :class="{ 'activity-student-item-page__submit--disabled': submitting }"
            @tap="handleSubmit">
            {{ t('common.confirm') }}
          </view>
        </view>
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { activityApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import { authNavigateBack } from '@/composables/auth-router'
import { usePageEnter } from '@/composables/use-page-enter'
import { useUserStore } from '@/stores/modules/user'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const NAME_PATTERN = /^[\u4e00-\u9fa5a-zA-Z\s·]{2,15}$/

const { t } = useI18n()
const userStore = useUserStore()

const studentId = ref<string | number | null>(null)
const questionnaireId = ref(0)
const submitting = ref(false)
const today = new Date().toISOString().slice(0, 10)

const form = ref({
  name: '',
  gender: 0,
  birthday: '',
  school_name: ''
})

const genderLabels = computed(() => [
  t('activity.studentGenderMale'),
  t('activity.studentGenderFemale')
])
const genderIndex = computed(() => (form.value.gender > 0 ? form.value.gender - 1 : 0))
const genderDisplay = computed(() => {
  if (!form.value.gender) {
    return ''
  }
  return genderLabels.value[form.value.gender - 1] || ''
})

const contentReady = computed(() => true)
const { pageEnterClass } = usePageEnter('slide-right', contentReady)

function handleGenderChange(event: { detail: { value: string | number } }) {
  form.value.gender = Number(event.detail.value) + 1
}

function handleBirthdayChange(event: { detail: { value: string } }) {
  form.value.birthday = event.detail.value
}

function validateForm(): string {
  const name = form.value.name.trim()
  if (!name) {
    return t('activity.studentNameRequired')
  }
  if (!NAME_PATTERN.test(name)) {
    return t('activity.studentNameInvalid')
  }
  if (!form.value.gender) {
    return t('activity.studentGenderRequired')
  }
  if (!form.value.birthday) {
    return t('activity.studentBirthdayRequired')
  }
  const school = form.value.school_name.trim()
  if (!school) {
    return t('activity.studentSchoolRequired')
  }
  if (school.length > 30) {
    return t('activity.studentSchoolTooLong')
  }
  return ''
}

async function handleSubmit() {
  if (submitting.value) {
    return
  }
  const validationMessage = validateForm()
  if (validationMessage) {
    uni.showToast({ title: validationMessage, icon: 'none' })
    return
  }

  const parentId = Number(userStore.profile?.id || 0)
  if (!parentId) {
    uni.showToast({ title: t('publicGate.authRequiredTitle'), icon: 'none' })
    return
  }

  submitting.value = true
  uni.showLoading({ mask: true })
  try {
    const payload = {
      name: form.value.name.trim(),
      gender: form.value.gender,
      birthDate: form.value.birthday,
      school: form.value.school_name.trim(),
      parentId,
      questionnaireId: questionnaireId.value,
      ...(studentId.value ? { id: studentId.value } : {})
    }
    const response = await activityApi.saveActivityStudentSurvey.post(payload)

    if (response.code !== 0 || !response.data) {
      throw new Error(response.message || t('activity.studentSaveFailed'))
    }

    uni.showToast({
      title: studentId.value ? t('activity.studentEditSuccess') : t('activity.studentAddSuccess'),
      icon: 'none',
      duration: 1500
    })
    setTimeout(() => {
      authNavigateBack()
    }, 300)
  } catch (submitError) {
    uni.showToast({
      title: submitError instanceof Error ? submitError.message : t('activity.studentSaveFailed'),
      icon: 'none'
    })
  } finally {
    uni.hideLoading()
    submitting.value = false
  }
}

onLoad((query) => {
  studentId.value = query?.id ? query.id : null
  questionnaireId.value = Number(query?.questionnaireId || 0)
  form.value = {
    name: typeof query?.name === 'string' ? query.name : '',
    gender: Number(query?.gender || 0),
    birthday: typeof query?.birthday === 'string' ? query.birthday : '',
    school_name: typeof query?.school_name === 'string' ? query.school_name : ''
  }
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.activityStudentItemTitle') })
})
</script>

<style scoped lang="scss">
.activity-student-item-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #f5f7fb;

  &__gate {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }

  &__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }

  &__scroll {
    flex: 1;
    height: 0;
    min-height: 0;
    padding: 24rpx 24rpx 0;
    box-sizing: border-box;
  }

  &__card {
    overflow: hidden;
    background: #fff;
    border-radius: 20rpx;
  }

  &__row {
    display: flex;
    gap: 16rpx;
    align-items: center;
    min-height: 104rpx;
    padding: 0 24rpx;
    border-bottom: 1rpx solid #f0f0f0;

    &:last-child {
      border-bottom: none;
    }

    &--click {
      justify-content: space-between;
    }
  }

  &__label {
    flex-shrink: 0;
    width: 180rpx;
    font-size: 30rpx;
    font-weight: 500;
    color: #222;
  }

  &__input,
  &__value {
    flex: 1;
    min-width: 0;
    font-size: 30rpx;
    color: #222;
    text-align: right;
  }

  &__input {
    height: 104rpx;
  }

  &__value--placeholder,
  &__placeholder {
    color: #b8b8b8;
  }

  &__arrow {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
  }

  &__footer {
    flex-shrink: 0;
    padding: 20rpx 36rpx calc(env(safe-area-inset-bottom) + 20rpx);
    background: #f5f6fa;
  }

  &__submit {
    height: 84rpx;
    font-size: 32rpx;
    font-weight: 500;
    line-height: 84rpx;
    color: #fff;
    text-align: center;
    background: linear-gradient(90deg, #314b67 0%, #243a52 100%);
    border-radius: 42rpx;

    &--disabled {
      opacity: 0.6;
    }
  }
}
</style>
