<template>
  <view class="change-email-page">
    <auth-gate>
      <page-nav-bar title-key="nav.changeEmailTitle" variant="light" />

      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('setting.changeEmailLoadError')"
        :description="error"
        @retry="loadPage" />

      <template v-else>
        <view class="change-email-page__form" :class="pageEnterClass">
          <view class="change-email-page__row">
            <view
              class="change-email-page__input-row"
              :class="{ 'change-email-page__input-row--invalid': emailInvalid }">
              <input
                v-model="email"
                class="change-email-page__input"
                type="text"
                :placeholder="t('setting.changeEmailPlaceholder')"
                placeholder-class="change-email-page__placeholder"
                @blur="touchField" />
              <view
                v-if="email.trim()"
                class="change-email-page__clear motion-pressable"
                @tap="email = ''">
                <text class="change-email-page__clear-icon">×</text>
              </view>
            </view>
          </view>
        </view>

        <view class="change-email-page__footer">
          <button
            class="change-email-page__submit motion-pressable"
            :loading="submitting"
            :disabled="submitting"
            @tap="handleSubmit">
            {{ t('setting.changeEmailSubmit') }}
          </button>
        </view>
      </template>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app'
import { authApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useAuth } from '@/composables/use-auth'
import { usePageEnter } from '@/composables/use-page-enter'
import { useUserStore } from '@/stores/modules/user'
import { authNavigateBack } from '@/utils/auth-router'
import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const { t } = useI18n()
const { pageEnterClass } = usePageEnter('slide-right')
const { fetchProfile } = useAuth()
const userStore = useUserStore()
const { profile } = storeToRefs(userStore)

const email = ref('')
const submitting = ref(false)
const loading = ref(true)
const error = ref('')
const showErrors = ref(false)
const touched = ref(false)

const emailValue = computed(() => email.value.trim())
const emailInvalid = computed(
  () =>
    (showErrors.value || touched.value) &&
    (!emailValue.value || !emailPattern.test(emailValue.value))
)

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.changeEmailTitle') })
  void loadPage()
})

async function loadPage() {
  loading.value = true
  error.value = ''
  try {
    if (profile.value?.email) {
      email.value = profile.value.email
      return
    }
    const response = await fetchProfile()
    if (response.code === 401) {
      return
    }
    if (response.code !== 0) {
      error.value = response.message || t('setting.changeEmailLoadError')
      return
    }
    if (response.data?.email) {
      email.value = response.data.email
    }
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('setting.changeEmailLoadError')
  } finally {
    loading.value = false
  }
}

function touchField() {
  touched.value = true
}

function resolveErrorMessage(message: string) {
  // 后端业务码：邮箱已被其他账号占用
  if (message === 'email_registered') {
    return t('auth.emailAlreadyRegistered')
  }
  return message || t('setting.changeEmailFailed')
}

async function handleSubmit() {
  showErrors.value = true
  touched.value = true
  if (!emailValue.value) {
    uni.showToast({ title: t('auth.emailRequired'), icon: 'none' })
    return
  }
  if (!emailPattern.test(emailValue.value)) {
    uni.showToast({ title: t('auth.emailInvalid'), icon: 'none' })
    return
  }

  submitting.value = true
  try {
    const response = await authApi.resetEmail.post({ newEmail: emailValue.value })
    if (response.code !== 0) {
      uni.showToast({ title: resolveErrorMessage(response.message), icon: 'none' })
      return
    }

    if (profile.value) {
      // 改邮箱接口不返回完整 profile，本地先同步展示用邮箱
      userStore.setProfile({ ...profile.value, email: emailValue.value })
    }

    uni.showToast({
      title: t('setting.changeEmailSuccess'),
      icon: 'none',
      complete: () => {
        authNavigateBack()
      }
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : t('setting.changeEmailFailed')
    uni.showToast({ title: message, icon: 'none' })
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped lang="scss">
.change-email-page {
  box-sizing: border-box;
  min-height: 100vh;
  padding: 40rpx;
  background: #fff;

  &__form {
    border-radius: 24rpx;
    overflow: hidden;
  }

  &__row {
    margin-bottom: 2rpx;
    background: #fff;
  }

  &__input-row {
    display: flex;
    align-items: center;
    min-height: 96rpx;
    padding: 0 32rpx;

    &--invalid {
      box-shadow: inset 0 0 0 2rpx #dd524d;
    }
  }

  &__input {
    flex: 1;
    min-width: 0;
    height: 96rpx;
    font-size: 28rpx;
    color: #333;
  }

  &__placeholder {
    font-size: 28rpx;
    color: #8c9091;
  }

  &__clear {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 40rpx;
    height: 40rpx;
    margin-left: 16rpx;
  }

  &__clear-icon {
    font-size: 36rpx;
    line-height: 1;
    color: #2a3f54;
  }

  &__footer {
    margin-top: 80rpx;
    padding: 0 16rpx;
    padding-bottom: 40px;
  }

  &__submit {
    box-sizing: border-box;
    width: 100%;
    height: 90rpx;
    margin: 0;
    padding: 0;
    font-size: 34rpx;
    font-weight: 500;
    line-height: 90rpx;
    color: #fff;
    background: #2a3f54;
    border: none;
    border-radius: 100rpx;

    &::after {
      border: none;
    }
  }
}
</style>
