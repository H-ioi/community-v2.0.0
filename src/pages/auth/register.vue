<template>
  <view class="register-page">
    <page-nav-bar title-key="nav.registerTitle" variant="light" />
    <view class="register-page__form" :class="pageEnterClass">
      <view class="register-page__row">
        <view
          class="register-page__input-row"
          :class="{ 'register-page__input-row--invalid': emailInvalid }">
          <input
            v-model="email"
            class="register-page__input"
            type="text"
            :placeholder="t('auth.emailPlaceholder')"
            placeholder-class="register-page__placeholder"
            @blur="touchField('email')" />
          <view v-if="email.trim()" class="register-page__clear motion-pressable" @tap="email = ''">
            <text class="register-page__clear-icon">×</text>
          </view>
        </view>
      </view>

      <view class="register-page__row">
        <view
          class="register-page__input-row"
          :class="{ 'register-page__input-row--invalid': phoneInvalid }">
          <input
            v-model="phone"
            class="register-page__input"
            type="number"
            maxlength="11"
            :placeholder="t('auth.accountPlaceholder')"
            placeholder-class="register-page__placeholder"
            @blur="touchField('phone')" />
          <view v-if="phone.trim()" class="register-page__clear motion-pressable" @tap="phone = ''">
            <text class="register-page__clear-icon">×</text>
          </view>
        </view>
      </view>

      <view class="register-page__row">
        <view
          class="register-page__input-row register-page__input-row--code"
          :class="{ 'register-page__input-row--invalid': verificationInvalid }">
          <input
            v-model="verificationCode"
            class="register-page__input register-page__input--code"
            type="number"
            maxlength="6"
            :placeholder="t('auth.verificationCodePlaceholder')"
            placeholder-class="register-page__placeholder"
            @blur="touchField('verification')" />
          <view
            v-if="!verificationWaiting"
            class="register-page__code-btn motion-pressable"
            :class="{ 'register-page__code-btn--disabled': verificationCountdownDisabled }"
            @tap="handleGetVerificationCode">
            {{ t('auth.getVerificationCode') }}
          </view>
          <view v-else class="register-page__code-btn register-page__code-btn--waiting">
            {{ verificationSeconds }} {{ t('auth.second') }}
          </view>
        </view>
      </view>
    </view>

    <view class="register-page__footer">
      <button
        class="register-page__submit motion-pressable"
        :loading="submitting"
        :disabled="submitting"
        @tap="handleSubmit">
        {{ t('auth.register') }}
      </button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onLoad, onShow, onUnload } from '@dcloudio/uni-app'
import { authApi } from '@/api'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import { useAuth } from '@/composables/use-auth'
import { usePageEnter } from '@/composables/use-page-enter'
import type { RegisterGuestStudent } from '@/types/modules/user'
import { authReLaunch, buildUrl } from '@/utils/auth-router'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

type FieldKey = 'email' | 'phone' | 'verification'

const verificationCooldown = 60
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const REGISTER_PENDING_STUDENTS_KEY = 'cm_register_pending_students'

const { t } = useI18n()
const { pageEnterClass } = usePageEnter('slide-up')
const { register } = useAuth()
const pageFrom = ref('')
const pendingStudents = ref<RegisterGuestStudent[] | null>(null)

const email = ref('')
const phone = ref('')
const verificationCode = ref('')
const submitting = ref(false)
const sendingVerificationCode = ref(false)
const showErrors = ref(false)
const touched = ref<Record<FieldKey, boolean>>({
  email: false,
  phone: false,
  verification: false
})
const verificationWaiting = ref(false)
const verificationSeconds = ref(verificationCooldown)
const verificationSentPhone = ref('')
let verificationTimer: ReturnType<typeof setInterval> | null = null

const emailValue = computed(() => email.value.trim())
const phoneValue = computed(() => phone.value.trim())
const emailInvalid = computed(
  () =>
    (showErrors.value || touched.value.email) &&
    (!emailValue.value || !emailPattern.test(emailValue.value))
)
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

onLoad((query) => {
  pageFrom.value = typeof query?.pageFrom === 'string' ? query.pageFrom : ''
  try {
    const raw = uni.getStorageSync(REGISTER_PENDING_STUDENTS_KEY)
    if (typeof raw === 'string' && raw) {
      pendingStudents.value = JSON.parse(raw) as RegisterGuestStudent[]
      uni.removeStorageSync(REGISTER_PENDING_STUDENTS_KEY)
    }
  } catch {
    pendingStudents.value = null
  }
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.registerTitle') })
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

function resolveRegisterErrorMessage(message: string) {
  // 后端以英文 key 返回占用冲突，映射到 i18n
  if (message === 'email_registered') {
    return t('auth.emailAlreadyRegistered')
  }
  if (message === 'phone_registered') {
    return t('auth.phoneAlreadyRegistered')
  }
  return message || t('auth.registerFailed')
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
    // 注册前须确认手机号未占用（与登录页 phoneExists 判断相反）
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
  } catch (error) {
    const message = error instanceof Error ? error.message : t('auth.verificationSentFail')
    uni.showToast({ title: message, icon: 'none' })
  } finally {
    sendingVerificationCode.value = false
  }
}

async function handleSubmit() {
  showErrors.value = true
  touched.value.email = true
  touched.value.phone = true
  touched.value.verification = true
  if (!emailValue.value) {
    uni.showToast({ title: t('auth.emailRequired'), icon: 'none' })
    return
  }
  if (!emailPattern.test(emailValue.value)) {
    uni.showToast({ title: t('auth.emailInvalid'), icon: 'none' })
    return
  }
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
    await register({
      email: emailValue.value,
      phone: phoneValue.value,
      verificationCode: verificationCode.value.trim(),
      students: pendingStudents.value ?? undefined
    })
    handleRegisterSuccess()
  } catch (error) {
    const rawMessage = error instanceof Error ? error.message : ''
    uni.showToast({ title: resolveRegisterErrorMessage(rawMessage), icon: 'none' })
  } finally {
    submitting.value = false
  }
}

function handleRegisterSuccess() {
  // 活动详情引导注册：注册成功后退回活动栈（login→register→活动详情）
  if (pageFrom.value === 'activity_details') {
    uni.showToast({
      title: t('auth.registerSuccess'),
      icon: 'none',
      complete: () => {
        uni.navigateBack({ delta: 3 })
      }
    })
    return
  }
  const query = pageFrom.value ? { pageFrom: pageFrom.value } : undefined
  authReLaunch(buildUrl('/pages/auth/register-success', query))
}
</script>

<style scoped lang="scss">
.register-page {
  box-sizing: border-box;
  min-height: 100vh;
  padding: 40rpx;
  background: #f5f5f5;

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

  &__footer {
    margin-top: 80rpx;
    padding: 0 16rpx;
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
