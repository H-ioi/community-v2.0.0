<template>
  <view class="change-number-page">
    <auth-gate>
      <page-nav-bar title-key="nav.changeNumberTitle" variant="light" />

      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('setting.changeNumberLoadError')"
        :description="error"
        @retry="loadPage" />

      <template v-else>
        <view class="change-number-page__form" :class="pageEnterClass">
          <view v-if="currentPhone" class="change-number-page__hint">
            {{ t('setting.changeNumberCurrentPhone', { phone: currentPhone }) }}
          </view>

          <view class="change-number-page__row">
            <view
              class="change-number-page__input-row"
              :class="{ 'change-number-page__input-row--invalid': phoneInvalid }">
              <input
                v-model="phone"
                class="change-number-page__input"
                type="number"
                maxlength="11"
                :placeholder="t('setting.changeNumberPlaceholder')"
                placeholder-class="change-number-page__placeholder"
                @blur="touchField('phone')" />
              <view
                v-if="phone.trim()"
                class="change-number-page__clear motion-pressable"
                @tap="phone = ''">
                <text class="change-number-page__clear-icon">×</text>
              </view>
            </view>
          </view>

          <view class="change-number-page__row">
            <view
              class="change-number-page__input-row change-number-page__input-row--code"
              :class="{ 'change-number-page__input-row--invalid': verificationInvalid }">
              <input
                v-model="verificationCode"
                class="change-number-page__input change-number-page__input--code"
                type="number"
                maxlength="6"
                :placeholder="t('auth.verificationCodePlaceholder')"
                placeholder-class="change-number-page__placeholder"
                @blur="touchField('verification')" />
              <view
                v-if="!verificationWaiting"
                class="change-number-page__code-btn motion-pressable"
                :class="{ 'change-number-page__code-btn--disabled': verificationCountdownDisabled }"
                @tap="handleGetVerificationCode">
                {{ t('auth.getVerificationCode') }}
              </view>
              <view
                v-else
                class="change-number-page__code-btn change-number-page__code-btn--waiting">
                {{ verificationSeconds }} {{ t('auth.second') }}
              </view>
            </view>
          </view>
        </view>

        <view class="change-number-page__footer">
          <button
            class="change-number-page__submit motion-pressable"
            :loading="submitting"
            :disabled="submitting"
            @tap="handleSubmit">
            {{ t('setting.changeNumberSubmit') }}
          </button>
        </view>
      </template>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { onShow, onUnload } from '@dcloudio/uni-app'
import { authApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useAuth } from '@/composables/use-auth'
import { usePageEnter } from '@/composables/use-page-enter'
import { HOME_PAGE, authReLaunch } from '@/utils/auth-router'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

type FieldKey = 'phone' | 'verification'

const verificationCooldown = 60

const { t } = useI18n()
const { pageEnterClass } = usePageEnter('slide-right')
const { fetchProfile, logout } = useAuth()

const phone = ref('')
const verificationCode = ref('')
const submitting = ref(false)
const sendingVerificationCode = ref(false)
const loading = ref(true)
const error = ref('')
const showErrors = ref(false)
const touched = ref<Record<FieldKey, boolean>>({
  phone: false,
  verification: false
})
const verificationWaiting = ref(false)
const verificationSeconds = ref(verificationCooldown)
const verificationSentPhone = ref('')
const currentPhone = ref('')
let verificationTimer: ReturnType<typeof setInterval> | null = null

const phoneValue = computed(() => phone.value.trim())
const phoneInvalid = computed(
  () =>
    (showErrors.value || touched.value.phone) &&
    (!phoneValue.value || !/^\d{11}$/.test(phoneValue.value))
)
const verificationInvalid = computed(
  () => (showErrors.value || touched.value.verification) && !verificationCode.value.trim()
)
const verificationCountdownDisabled = computed(
  () => submitting.value || sendingVerificationCode.value || !phoneValue.value
)

onUnload(() => {
  stopVerificationCountdown()
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.changeNumberTitle') })
  void loadPage()
})

function touchField(field: FieldKey) {
  touched.value[field] = true
}

function stopVerificationCountdown() {
  if (verificationTimer) {
    clearInterval(verificationTimer)
    verificationTimer = null
  }
  verificationWaiting.value = false
  verificationSeconds.value = verificationCooldown
}

function startVerificationCountdown() {
  stopVerificationCountdown()
  verificationWaiting.value = true
  verificationSeconds.value = verificationCooldown
  verificationTimer = setInterval(() => {
    if (verificationSeconds.value <= 1) {
      stopVerificationCountdown()
      return
    }
    verificationSeconds.value -= 1
  }, 1000)
}

function resolveErrorMessage(message: string) {
  if (message === 'phone_registered') {
    return t('auth.phoneAlreadyRegistered')
  }
  return message || t('setting.changeNumberFailed')
}

async function loadPage() {
  loading.value = true
  error.value = ''
  try {
    const response = await fetchProfile()
    if (response.code === 401) {
      loading.value = false
      return
    }
    if (response.code !== 0) {
      error.value = response.message || t('setting.changeNumberLoadError')
      return
    }
    currentPhone.value = response.data?.phone_number ?? response.data?.phone ?? ''
  } catch (loadError) {
    error.value =
      loadError instanceof Error ? loadError.message : t('setting.changeNumberLoadError')
  } finally {
    loading.value = false
  }
}

async function handleGetVerificationCode() {
  if (verificationWaiting.value || verificationCountdownDisabled.value) {
    return
  }
  touched.value.phone = true
  if (!phoneValue.value) {
    uni.showToast({ title: t('auth.phoneRequired'), icon: 'none' })
    return
  }
  if (!/^\d{11}$/.test(phoneValue.value)) {
    uni.showToast({ title: t('auth.phoneInvalid'), icon: 'none' })
    return
  }
  if (currentPhone.value && phoneValue.value === currentPhone.value) {
    uni.showToast({ title: t('setting.changeNumberSamePhone'), icon: 'none' })
    return
  }

  sendingVerificationCode.value = true
  try {
    const phoneExists = await authApi.exists.post(phoneValue.value)
    if (phoneExists) {
      uni.showToast({ title: t('auth.phoneAlreadyRegistered'), icon: 'none' })
      return
    }
    const response = await authApi.sendCode.post(phoneValue.value)
    if (response.code !== 0) {
      uni.showToast({ title: response.message || t('auth.verificationSentFail'), icon: 'none' })
      return
    }
    verificationSentPhone.value = phoneValue.value
    uni.showToast({ title: t('auth.verificationSent'), icon: 'none' })
    startVerificationCountdown()
  } catch (sendError) {
    const message = sendError instanceof Error ? sendError.message : t('auth.verificationSentFail')
    uni.showToast({ title: message, icon: 'none' })
  } finally {
    sendingVerificationCode.value = false
  }
}

async function handleSubmit() {
  showErrors.value = true
  touched.value.phone = true
  touched.value.verification = true
  if (!phoneValue.value) {
    uni.showToast({ title: t('auth.phoneRequired'), icon: 'none' })
    return
  }
  if (!/^\d{11}$/.test(phoneValue.value)) {
    uni.showToast({ title: t('auth.phoneInvalid'), icon: 'none' })
    return
  }
  if (!verificationCode.value.trim()) {
    uni.showToast({ title: t('auth.verificationCodeRequired'), icon: 'none' })
    return
  }
  if (verificationSentPhone.value !== phoneValue.value) {
    uni.showToast({ title: t('auth.verificationMismatch'), icon: 'none' })
    return
  }

  submitting.value = true
  try {
    const response = await authApi.resetPhoneNumber.post({
      phone: phoneValue.value,
      verificationCode: verificationCode.value.trim()
    })
    if (response.code !== 0) {
      uni.showToast({ title: resolveErrorMessage(response.message), icon: 'none' })
      return
    }

    await logout()
    uni.showToast({
      title: t('setting.changeNumberSuccess'),
      icon: 'none',
      complete: () => {
        authReLaunch(HOME_PAGE)
      }
    })
  } catch (submitError) {
    const message =
      submitError instanceof Error ? submitError.message : t('setting.changeNumberFailed')
    uni.showToast({ title: message, icon: 'none' })
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped lang="scss">
.change-number-page {
  box-sizing: border-box;
  min-height: 100vh;
  padding: 40rpx;
  background: #fff;

  &__hint {
    margin-bottom: 24rpx;
    font-size: 26rpx;
    line-height: 1.5;
    color: #8c9091;
  }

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

    &--code {
      padding-right: 16rpx;
    }
  }

  &__input {
    flex: 1;
    min-width: 0;
    height: 96rpx;
    font-size: 28rpx;
    color: #333;

    &--code {
      margin-right: 16rpx;
    }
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

  &__code-btn {
    flex-shrink: 0;
    min-width: 180rpx;
    padding: 0 12rpx;
    font-size: 26rpx;
    line-height: 96rpx;
    color: #2a3f54;
    text-align: center;
    white-space: nowrap;

    &--disabled {
      opacity: 0.45;
    }

    &--waiting {
      color: #8c9091;
    }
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
