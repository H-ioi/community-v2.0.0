<template>
  <view class="login-page" :class="{ 'login-page--scrollable': showNormalForm }">
    <image class="login-page__bg" :src="loginBgUrl" mode="widthFix" />
    <view class="login-page__info">
      <view class="login-page__back motion-pressable" :style="backStyle" @tap="handleBack">
        <image class="login-page__back-icon" :src="iconBackUrl" mode="widthFix" />
      </view>
      <view class="login-page__form" :class="pageEnterClass">
        <view class="login-page__flip" :class="{ 'login-page__flip--back': showNormalForm }">
          <view class="login-page__flip-inner">
            <!-- #ifdef MP-WEIXIN -->
            <view
              class="login-page__footer login-page__flip-face login-page__flip-face--front"
              :class="{ 'login-page__flip-face--hidden': isNormalLogin }">
              <button
                class="login-page__phone-btn motion-pressable"
                open-type="getPhoneNumber"
                @getphonenumber="handleWechatPhoneLogin">
                {{ t('auth.wechatPhoneSubmit') }}
              </button>
              <button class="login-page__normal-btn motion-pressable" @tap="isNormalLogin = true">
                {{ t('auth.wechatNormalLogin') }}
              </button>
            </view>
            <!-- #endif -->
            <view
              class="login-page__fields login-page__flip-face login-page__flip-face--back"
              :class="{ 'login-page__flip-face--hidden': !showNormalForm }">
              <view class="login-page__field">
                <view
                  class="login-page__input-row"
                  :class="{ 'login-page__input-row--invalid': phoneInvalid }">
                  <image class="login-page__field-icon" :src="iconPhoneUrl" mode="widthFix" />
                  <input
                    v-model="phone"
                    class="login-page__input"
                    type="number"
                    maxlength="11"
                    :placeholder="t('auth.accountPlaceholder')"
                    placeholder-class="login-page__placeholder"
                    @blur="touchField('phone')" />
                </view>
              </view>
              <view v-if="loginMode" class="login-page__field">
                <view
                  class="login-page__input-row"
                  :class="{ 'login-page__input-row--invalid': passwordInvalid }">
                  <image class="login-page__field-icon" :src="iconLockUrl" mode="widthFix" />
                  <input
                    v-if="showPassword"
                    v-model="password"
                    class="login-page__input"
                    type="text"
                    :placeholder="t('auth.passwordPlaceholder')"
                    placeholder-class="login-page__placeholder"
                    @blur="touchField('password')" />
                  <input
                    v-else
                    v-model="password"
                    class="login-page__input"
                    password
                    :placeholder="t('auth.passwordPlaceholder')"
                    placeholder-class="login-page__placeholder"
                    @blur="touchField('password')" />
                  <image
                    class="login-page__field-icon login-page__field-icon--action motion-pressable"
                    :src="showPassword ? iconEyeOpenUrl : iconEyeCloseUrl"
                    mode="widthFix"
                    @tap="showPassword = !showPassword" />
                </view>
              </view>
              <view v-else class="login-page__field">
                <view
                  class="login-page__input-row"
                  :class="{ 'login-page__input-row--invalid': verificationInvalid }">
                  <image class="login-page__field-icon" :src="iconLockUrl" mode="widthFix" />
                  <input
                    v-model="verificationCode"
                    class="login-page__input"
                    type="number"
                    maxlength="6"
                    :placeholder="t('auth.verificationCodePlaceholder')"
                    placeholder-class="login-page__placeholder"
                    @blur="touchField('verification')" />
                  <view
                    v-if="!verificationWaiting"
                    class="login-page__code-btn motion-pressable"
                    :class="{ 'login-page__code-btn--disabled': verificationCountdownDisabled }"
                    @tap="handleGetVerificationCode">
                    {{ t('auth.getVerificationCode') }}
                  </view>
                  <view v-else class="login-page__code-btn login-page__code-btn--waiting">
                    {{ verificationSeconds }} {{ t('auth.second') }}
                  </view>
                </view>
              </view>
              <view class="login-page__mode-row">
                <view
                  class="login-page__mode-toggle motion-pressable"
                  @tap="loginMode = !loginMode">
                  {{ loginMode ? t('auth.verificationCodeLogin') : t('auth.passwordLogin') }}
                </view>
              </view>
              <button class="login-page__submit motion-pressable" @tap="handleSubmit">
                {{ t('auth.submit') }}
              </button>
              <view class="login-page__links">
                <text class="login-page__link motion-pressable" @tap="goRegister">
                  {{ t('auth.register') }}
                </text>
                <text class="login-page__link motion-pressable" @tap="goRetrievePassword">
                  {{ t('auth.forgetPassword') }}
                </text>
              </view>
              <!-- #ifdef MP-WEIXIN -->
              <view class="login-page__wechat-link-wrap">
                <button
                  class="login-page__wechat-link motion-pressable"
                  open-type="getPhoneNumber"
                  @getphonenumber="handleWechatPhoneLogin">
                  {{ t('auth.wechatPhoneSubmit') }}
                </button>
              </view>
              <!-- #endif -->
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onLoad, onShow, onUnload } from '@dcloudio/uni-app'
import { authApi } from '@/api'
import { useAuth } from '@/composables/use-auth'
import { usePageEnter } from '@/composables/use-page-enter'
import {
  HOME_PAGE,
  authNavigateBack,
  authReLaunch,
  authSwitchTab,
  buildUrl,
  isTabBarPage,
  normalizeRedirectPath
} from '@/utils/auth-router'
import { getWindowMetrics, isWeapp } from '@/utils/modules/platform'
import { getMediaUrl } from '@/utils/modules/media'
import { getRedirectPath, setNavDirection, setRedirectPath } from '@/utils/storage'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

interface WechatPhoneEvent {
  detail?: {
    code?: string
    encryptedData?: string
    encrypted_data?: string
    iv?: string
    errMsg?: string
  }
}

type FieldKey = 'phone' | 'password' | 'verification'

const verificationCooldown = 60

const { t, locale } = useI18n()
const { pageEnterClass } = usePageEnter('slide-up')
const { login, loginByVerificationCode, loginByWechatPhone } = useAuth()

function saveRedirect(path: string) {
  setRedirectPath(path)
}

function consumeRedirect(): string {
  const path = getRedirectPath()
  setRedirectPath('')
  return path
}

function navigateAfterLogin(fallback = HOME_PAGE) {
  const target =
    normalizeRedirectPath(consumeRedirect()) || normalizeRedirectPath(fallback) || HOME_PAGE
  if (isTabBarPage(target)) {
    authSwitchTab(target)
    return
  }
  authReLaunch(target)
}

const phone = ref('')
const password = ref('')
const verificationCode = ref('')
const loginMode = ref(false)
const showPassword = ref(false)
const submitting = ref(false)
const sendingVerificationCode = ref(false)
const showErrors = ref(false)
const touched = ref<Record<FieldKey, boolean>>({
  phone: false,
  password: false,
  verification: false
})
const verificationWaiting = ref(false)
const verificationSeconds = ref(verificationCooldown)
const verificationSentPhone = ref('')
let verificationTimer: ReturnType<typeof setInterval> | null = null

// 小程序默认展示微信手机号登录；H5 无 open-type，直接进账号表单
const isNormalLogin = ref(!isWeapp())
const wechatPhoneSubmitting = ref(false)
const statusBarHeight = ref(0)
const pageFrom = ref('')

const phoneValue = computed(() => phone.value.trim())
const phoneInvalid = computed(
  () =>
    (showErrors.value || touched.value.phone) &&
    (!phoneValue.value || !/^\d{11}$/.test(phoneValue.value))
)
const passwordInvalid = computed(
  () => loginMode.value && (showErrors.value || touched.value.password) && !password.value.trim()
)
const verificationInvalid = computed(
  () =>
    !loginMode.value &&
    (showErrors.value || touched.value.verification) &&
    !verificationCode.value.trim()
)
const verificationCountdownDisabled = computed(
  () => submitting.value || sendingVerificationCode.value || !phoneValue.value
)

const loginBgUrl = computed(() =>
  locale.value === 'en-US' ? getMediaUrl('login_bg_en.png') : getMediaUrl('login_bg_ch.png')
)
const iconBackUrl = getMediaUrl('icon_back.png')
const iconPhoneUrl = getMediaUrl('icon_phone.png')
const iconLockUrl = getMediaUrl('icon_lock.png')
const iconEyeOpenUrl = getMediaUrl('eye-open.png')
const iconEyeCloseUrl = getMediaUrl('eye-close.png')

const showNormalForm = computed(() => !isWeapp() || isNormalLogin.value)
const backStyle = computed(() => ({
  top: `calc(${statusBarHeight.value}px + 24rpx)`
}))

onUnload(() => {
  stopVerificationCountdown()
})

onLoad((query) => {
  statusBarHeight.value = getWindowMetrics().statusBarHeight
  const redirect = typeof query?.redirect === 'string' ? query.redirect : ''
  saveRedirect(normalizeRedirectPath(redirect))
  pageFrom.value = typeof query?.pageFrom === 'string' ? query.pageFrom : ''
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.loginTitle') })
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
  if (loginMode.value) {
    touched.value.password = true
  } else {
    touched.value.verification = true
  }
  if (!phoneValue.value) {
    uni.showToast({ title: t('auth.phoneRequired'), icon: 'none' })
    return
  }
  if (!/^\d{11}$/.test(phoneValue.value)) {
    uni.showToast({ title: t('auth.phoneInvalid'), icon: 'none' })
    return
  }
  if (loginMode.value && !password.value.trim()) {
    uni.showToast({ title: t('auth.passwordRequired'), icon: 'none' })
    return
  }
  if (!loginMode.value) {
    if (!verificationCode.value.trim()) {
      uni.showToast({ title: t('auth.verificationCodeRequired'), icon: 'none' })
      return
    }
    // 验证码须与本次发送时的手机号一致，防换号提交
    if (verificationSentPhone.value !== phoneValue.value) {
      uni.showToast({ title: t('auth.verificationMismatch'), icon: 'none' })
      return
    }
  }
  submitting.value = true
  uni.showLoading({ title: t('auth.loggingIn'), mask: true })
  try {
    if (loginMode.value) {
      await login({ account: phoneValue.value, password: password.value })
    } else {
      await loginByVerificationCode({
        account: phoneValue.value,
        verificationCode: verificationCode.value.trim()
      })
    }
    navigateAfterLogin()
  } catch (error) {
    const message = error instanceof Error ? error.message : t('auth.loginFailed')
    uni.showToast({ title: message, icon: 'none' })
  } finally {
    uni.hideLoading()
    submitting.value = false
  }
}

function handleBack() {
  // 小程序从账号表单返回时先翻回微信手机号面，而非直接出页
  if (isWeapp() && isNormalLogin.value) {
    isNormalLogin.value = false
    showErrors.value = false
    return
  }
  authNavigateBack()
}

function goRegister() {
  setNavDirection('forward')
  const query: Record<string, string> = {}
  if (pageFrom.value) {
    query.pageFrom = pageFrom.value
  }
  uni.navigateTo({ url: buildUrl('/pages/auth/register', query) })
}

function goRetrievePassword() {
  setNavDirection('forward')
  uni.navigateTo({ url: '/pages/auth/retrieve-password?type=retrievePassword' })
}

async function handleWechatPhoneLogin(event: WechatPhoneEvent) {
  if (wechatPhoneSubmitting.value) {
    return
  }
  const detail = event.detail
  const phoneCode = detail?.code
  const encryptedData = detail?.encryptedData ?? detail?.encrypted_data
  const iv = detail?.iv
  if (!phoneCode && (!encryptedData || !iv)) {
    uni.showToast({ title: t('auth.wechatPhoneFailed'), icon: 'none' })
    return
  }
  wechatPhoneSubmitting.value = true
  uni.showLoading({ title: t('auth.loggingIn'), mask: true })
  try {
    const code = await fetchWechatLoginCode()
    // 新版 getPhoneNumber 走 phone_code；旧版走 encryptedData + iv
    if (phoneCode) {
      await loginByWechatPhone({ openid_code: code, phone_code: phoneCode })
    } else if (encryptedData && iv) {
      await loginByWechatPhone({ openid_code: code, encrypted_data: encryptedData, iv })
    }
    navigateAfterLogin()
  } catch (error) {
    const message = error instanceof Error ? error.message : t('auth.loginFailed')
    uni.showToast({ title: message, icon: 'none' })
  } finally {
    uni.hideLoading()
    wechatPhoneSubmitting.value = false
  }
}

function fetchWechatLoginCode() {
  return new Promise<string>((resolve, reject) => {
    uni.login({
      provider: 'weixin',
      success: (res) => {
        if (res.code) {
          resolve(res.code)
          return
        }
        reject(new Error(t('auth.wechatCodeFailed')))
      },
      fail: () => {
        reject(new Error(t('auth.wechatCodeFailed')))
      }
    })
  })
}
</script>

<style scoped lang="scss">
.login-page {
  position: relative;
  width: 100%;
  min-height: 100vh;
  overflow: hidden;
  background-color: #fff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;

  &--scrollable {
    overflow: visible;
    padding-top: 140px;
  }

  &__bg {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 0;
    width: 100%;
    pointer-events: none;
  }

  &__info {
    position: relative;
    z-index: 1;
    width: calc(100% - 140rpx);
  }

  &__back {
    position: fixed;
    left: 50rpx;
    z-index: 3;
  }

  &__back-icon {
    width: 24rpx;
  }

  &__form {
    position: relative;
    z-index: 1;
  }

  &__flip {
    perspective: 1600rpx;
    overflow: hidden;

    &-inner {
      position: relative;
      transform-style: preserve-3d;
      transition: transform $motion-duration-slow $motion-ease-in-out;
    }

    &--back &-inner {
      transform: rotateY(180deg);
    }

    &-face {
      width: 100%;
      backface-visibility: hidden;
      transition:
        opacity $motion-duration-slow $motion-ease-in-out,
        visibility 0s linear 0s;

      &--back {
        transform: rotateY(180deg);
      }

      &--hidden {
        position: absolute;
        top: 0;
        left: 0;
        opacity: 0;
        visibility: hidden;
        pointer-events: none;
        transition:
          opacity $motion-duration-slow $motion-ease-in-out,
          visibility 0s linear $motion-duration-slow;
      }
    }
  }

  &__footer {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }

  &__phone-btn,
  &__normal-btn,
  &__submit {
    box-sizing: border-box;
    width: 100%;
    height: 90rpx;
    margin: 0;
    padding: 0;
    font-size: 34rpx;
    font-weight: 500;
    line-height: 90rpx;
    border-radius: 100rpx;

    &::after {
      border: none;
    }
  }

  &__phone-btn {
    color: #fff;
    background: #2a3f54;
    border: 2rpx solid #d0d0d0;
  }

  &__normal-btn {
    margin-top: 40rpx;
    color: #333;
    background: #fff;
    border: 2rpx solid #d0d0d0;
  }

  &__field {
    margin-bottom: 24rpx;
  }

  &__input-row {
    display: flex;
    align-items: center;
    height: 88rpx;
    padding: 0 24rpx;
    background: #fff;
    border: 2rpx solid #e5e7eb;
    border-radius: 12rpx;

    &--invalid {
      border-color: #dd524d;
    }
  }

  &__field-icon {
    flex-shrink: 0;
    width: 32rpx;
    margin-right: 16rpx;

    &--action {
      margin-right: 0;
      margin-left: 16rpx;
    }
  }

  &__input {
    flex: 1;
    min-width: 0;
    height: 88rpx;
    font-size: 28rpx;
    color: #333;
  }

  &__placeholder {
    font-size: 24rpx;
    color: #8c9091;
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

  &__mode-row {
    display: flex;
    justify-content: flex-end;
    margin-bottom: 40rpx;
  }

  &__mode-toggle {
    font-size: 28rpx;
    font-weight: 600;
    color: #2a3f54;
  }

  &__submit {
    display: block;
    color: #fff;
    background: #2a3f54;
    border: none;
  }

  &__links {
    display: flex;
    justify-content: space-between;
    margin-top: 40rpx;
    padding: 0 16rpx;
  }

  &__link {
    font-size: 28rpx;
    color: #666;
  }

  &__wechat-link-wrap {
    margin-top: 240px;
    text-align: center;
  }

  &__wechat-link {
    display: inline-block;
    padding: 0;
    font-size: 32rpx;
    font-weight: 500;
    line-height: 42rpx;
    color: #d3ac85;
    text-decoration: underline;
    background: transparent;
    border: none;

    &::after {
      border: none;
    }
  }
}
</style>
