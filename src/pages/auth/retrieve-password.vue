<template>
  <view class="retrieve-page">
    <auth-gate :enabled="pageType === 'change_password'">
      <page-nav-bar :title-key="navigationTitleKey" variant="light" />
      <view class="retrieve-page__form" :class="pageEnterClass">
        <view class="retrieve-page__row">
          <view
            class="retrieve-page__input-row"
            :class="{ 'retrieve-page__input-row--invalid': phoneInvalid }">
            <input
              v-model="phone"
              class="retrieve-page__input"
              type="number"
              maxlength="11"
              :placeholder="t('auth.accountPlaceholder')"
              placeholder-class="retrieve-page__placeholder"
              @blur="touchField('phone')" />
            <view
              v-if="phone.trim()"
              class="retrieve-page__clear motion-pressable"
              @tap="phone = ''">
              <text class="retrieve-page__clear-icon">×</text>
            </view>
          </view>
        </view>

        <view class="retrieve-page__row">
          <view
            class="retrieve-page__input-row retrieve-page__input-row--code"
            :class="{ 'retrieve-page__input-row--invalid': verificationInvalid }">
            <input
              v-model="verificationCode"
              class="retrieve-page__input retrieve-page__input--code"
              type="number"
              maxlength="6"
              :placeholder="t('auth.verificationCodePlaceholder')"
              placeholder-class="retrieve-page__placeholder"
              @blur="touchField('verification')" />
            <view
              v-if="!verificationWaiting"
              class="retrieve-page__code-btn motion-pressable"
              :class="{ 'retrieve-page__code-btn--disabled': verificationCountdownDisabled }"
              @tap="handleGetVerificationCode">
              {{ t('auth.getVerificationCode') }}
            </view>
            <view v-else class="retrieve-page__code-btn retrieve-page__code-btn--waiting">
              {{ verificationSeconds }} {{ t('auth.second') }}
            </view>
          </view>
        </view>

        <view class="retrieve-page__row">
          <view
            class="retrieve-page__input-row"
            :class="{ 'retrieve-page__input-row--invalid': passwordInvalid }">
            <input
              v-if="showPassword"
              v-model="password"
              class="retrieve-page__input"
              type="text"
              :placeholder="t('auth.setPasswordPlaceholder')"
              placeholder-class="retrieve-page__placeholder"
              @blur="touchField('password')" />
            <input
              v-else
              v-model="password"
              class="retrieve-page__input"
              password
              :placeholder="t('auth.setPasswordPlaceholder')"
              placeholder-class="retrieve-page__placeholder"
              @blur="touchField('password')" />
            <image
              class="retrieve-page__eye motion-pressable"
              :src="showPassword ? iconEyeOpenUrl : iconEyeCloseUrl"
              mode="widthFix"
              @tap="showPassword = !showPassword" />
          </view>
        </view>

        <view class="retrieve-page__row">
          <view
            class="retrieve-page__input-row"
            :class="{ 'retrieve-page__input-row--invalid': confirmPasswordInvalid }">
            <input
              v-if="showConfirmPassword"
              v-model="confirmPassword"
              class="retrieve-page__input"
              type="text"
              :placeholder="t('auth.confirmPasswordPlaceholder')"
              placeholder-class="retrieve-page__placeholder"
              @blur="touchField('confirmPassword')" />
            <input
              v-else
              v-model="confirmPassword"
              class="retrieve-page__input"
              password
              :placeholder="t('auth.confirmPasswordPlaceholder')"
              placeholder-class="retrieve-page__placeholder"
              @blur="touchField('confirmPassword')" />
            <image
              class="retrieve-page__eye motion-pressable"
              :src="showConfirmPassword ? iconEyeOpenUrl : iconEyeCloseUrl"
              mode="widthFix"
              @tap="showConfirmPassword = !showConfirmPassword" />
          </view>
        </view>
      </view>

      <view class="retrieve-page__footer">
        <button
          class="retrieve-page__submit motion-pressable"
          :loading="submitting"
          :disabled="submitting"
          @tap="handleSubmit">
          {{ submitLabel }}
        </button>
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { onLoad, onShow, onUnload } from '@dcloudio/uni-app'
import { authApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import { useAuth } from '@/composables/use-auth'
import { usePageEnter } from '@/composables/use-page-enter'
import { HOME_PAGE, authNavigateBack, authReLaunch } from '@/utils/auth-router'
import { getMediaUrl } from '@/utils/modules/media'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

type FieldKey = 'phone' | 'verification' | 'password' | 'confirmPassword'
/** retrievePassword=忘记密码；change_password=已登录改密（成功后强制登出回首页） */
type PageType = 'retrievePassword' | 'change_password'

const verificationCooldown = 60
/** 与注册/登录一致：6–12 位字母数字 */
const passwordPattern = /^[a-zA-Z0-9]{6,12}$/
const iconEyeOpenUrl = getMediaUrl('eye-open.png')
const iconEyeCloseUrl = getMediaUrl('eye-close.png')

const { t } = useI18n()
const { pageEnterClass } = usePageEnter('slide-up')
const { logout } = useAuth()
const pageType = ref<PageType>('retrievePassword')

const phone = ref('')
const verificationCode = ref('')
const password = ref('')
const confirmPassword = ref('')
const showPassword = ref(false)
const showConfirmPassword = ref(false)
const submitting = ref(false)
const sendingVerificationCode = ref(false)
const showErrors = ref(false)
const touched = ref<Record<FieldKey, boolean>>({
  phone: false,
  verification: false,
  password: false,
  confirmPassword: false
})
const verificationWaiting = ref(false)
const verificationSeconds = ref(verificationCooldown)
const verificationSentPhone = ref('')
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
const passwordInvalid = computed(
  () =>
    (showErrors.value || touched.value.password) &&
    (!password.value.trim() || !passwordPattern.test(password.value.trim()))
)
const confirmPasswordInvalid = computed(
  () =>
    (showErrors.value || touched.value.confirmPassword) &&
    (!confirmPassword.value.trim() || confirmPassword.value.trim() !== password.value.trim())
)
const verificationCountdownDisabled = computed(
  () => submitting.value || sendingVerificationCode.value || !phoneValue.value
)

const navigationTitleKey = computed(() =>
  pageType.value === 'change_password' ? 'nav.changePasswordTitle' : 'nav.retrievePasswordTitle'
)
const submitLabel = computed(() =>
  pageType.value === 'change_password'
    ? t('auth.changePasswordSubmit')
    : t('auth.retrievePasswordSubmit')
)

onUnload(() => {
  stopVerificationCountdown()
})

onLoad((query) => {
  pageType.value = query?.type === 'change_password' ? 'change_password' : 'retrievePassword'
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t(navigationTitleKey.value) })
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
  sendingVerificationCode.value = true
  try {
    const phoneExists = await authApi.exists.post(phoneValue.value)
    if (!phoneExists) {
      uni.showToast({ title: t('auth.accountDoesNotExist'), icon: 'none' })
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
  } catch (error) {
    const message = error instanceof Error ? error.message : t('auth.verificationSentFail')
    uni.showToast({ title: message, icon: 'none' })
  } finally {
    sendingVerificationCode.value = false
  }
}

async function handleSubmit() {
  showErrors.value = true
  touched.value.phone = true
  touched.value.verification = true
  touched.value.password = true
  touched.value.confirmPassword = true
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
  if (!password.value.trim()) {
    uni.showToast({ title: t('auth.passwordRequired'), icon: 'none' })
    return
  }
  if (!passwordPattern.test(password.value.trim())) {
    uni.showToast({ title: t('auth.passwordFormatInvalid'), icon: 'none' })
    return
  }
  if (!confirmPassword.value.trim()) {
    uni.showToast({ title: t('auth.confirmPasswordRequired'), icon: 'none' })
    return
  }
  if (confirmPassword.value.trim() !== password.value.trim()) {
    uni.showToast({ title: t('auth.passwordMismatch'), icon: 'none' })
    return
  }
  submitting.value = true
  try {
    const response = await authApi.resetPassword.post({
      phone: phoneValue.value,
      verificationCode: verificationCode.value.trim(),
      newPassword: password.value.trim()
    })
    if (response.code === 401) {
      uni.showToast({ title: t('auth.verificationLoginFailed'), icon: 'none' })
      return
    }
    if (response.code !== 0) {
      uni.showToast({ title: response.message || t('auth.resetPasswordFailed'), icon: 'none' })
      return
    }
    handleResetSuccess()
  } catch (error) {
    const message = error instanceof Error ? error.message : t('auth.resetPasswordFailed')
    uni.showToast({ title: message, icon: 'none' })
  } finally {
    submitting.value = false
  }
}

function handleResetSuccess() {
  uni.showToast({
    title: t('auth.resetPasswordSuccess'),
    icon: 'none',
    complete: async () => {
      if (pageType.value === 'change_password') {
        // 改密后旧 token 失效，清会话并回首页
        await logout()
        authReLaunch(HOME_PAGE)
        return
      }
      authNavigateBack()
    }
  })
}
</script>

<style scoped lang="scss">
.retrieve-page {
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

  &__row:last-child {
    margin-bottom: 0;
  }

  &__input-row {
    display: flex;
    align-items: center;
    min-height: 96rpx;
    padding: 0 32rpx;

    &--code {
      padding-right: 24rpx;
    }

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

    &--code {
      flex: 1;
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
    margin-left: 16rpx;
    font-size: 24rpx;
    font-weight: 600;
    color: #2a3f54;
    white-space: nowrap;

    &--disabled {
      color: #c0c0c0;
    }

    &--waiting {
      color: #999;
    }
  }

  &__eye {
    flex-shrink: 0;
    width: 32rpx;
    margin-left: 16rpx;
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
