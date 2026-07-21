<template>
  <view class="payment-page">
    <page-nav-bar title-key="nav.paymentTitle" variant="light" :auto-back="false" />

    <page-skeleton v-if="loading" :rows="4" />

    <error-state v-else-if="error" :title="error" @retry="retryPayment" />

    <view v-else class="payment-page__body" :class="pageEnterClass">
      <view class="payment-page__status">
        <text class="payment-page__status-text">{{ t('payment.processing') }}</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { activityApi } from '@/api'
import { paymentApi } from '@/api'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { usePageEnter } from '@/composables/use-page-enter'
import type {
  TaidiiPaymentRequest,
  TaidiiPaymentRouteQuery,
  TaidiiWxMiniPayRequest
} from '@/types/modules/payment'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const OPENID_STORAGE_KEY = 'cm_openid'
const PAYMENT_POLL_INTERVAL_MS = 1500
const PAYMENT_POLL_MAX_ATTEMPTS = 3

const { t } = useI18n()

const routeQuery = ref<TaidiiPaymentRouteQuery>({})
const loading = ref(true)
const error = ref('')
const paying = ref(false)

// 缴费深链可能触发 onLoad 多次，防止重复拉起支付
let hasStarted = false

const contentReady = computed(() => !loading.value && !error.value && paying.value)
const { pageEnterClass } = usePageEnter('slide-right', contentReady)

function sleep(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms)
  })
}

function resolveTaidiiWxPayParams(
  prepay: TaidiiWxMiniPayRequest | null | undefined
): TaidiiWxMiniPayRequest | null {
  if (!prepay) {
    return null
  }
  if (prepay.timeStamp && prepay.nonceStr && prepay.package && prepay.paySign) {
    return prepay
  }
  const nested = prepay as TaidiiWxMiniPayRequest & { data?: TaidiiWxMiniPayRequest }
  if (nested.data?.timeStamp) {
    return nested.data
  }
  return prepay
}

function requestTaidiiWxPayment(
  prepay: TaidiiWxMiniPayRequest | null | undefined
): Promise<boolean> {
  const params = resolveTaidiiWxPayParams(prepay)
  if (!params?.timeStamp || !params.nonceStr || !params.package || !params.paySign) {
    return Promise.resolve(false)
  }

  return new Promise((resolve) => {
    uni.requestPayment({
      provider: 'wxpay',
      timeStamp: String(params.timeStamp),
      nonceStr: String(params.nonceStr),
      package: String(params.package),
      signType: params.signType || 'MD5',
      paySign: String(params.paySign),
      success: () => resolve(true),
      fail: () => resolve(false)
    })
  })
}

function finishAfterPayment(isSuccess: boolean) {
  uni.showModal({
    title: t('payment.tipTitle'),
    content: isSuccess ? t('payment.paySuccess') : t('payment.payFailed'),
    showCancel: false,
    complete: (res) => {
      if (!res.confirm) {
        return
      }
      // 泰笛缴费外链场景：支付完成后退出小程序（对齐旧 payment 页）
      // #ifdef MP-WEIXIN
      uni.exitMiniProgram({})
      // #endif
      // #ifndef MP-WEIXIN
      uni.navigateBack({
        fail: () => {
          uni.reLaunch({ url: '/pages/home/index' })
        }
      })
      // #endif
    }
  })
}

async function resolveOpenId(): Promise<string> {
  const cached = uni.getStorageSync(OPENID_STORAGE_KEY)
  if (typeof cached === 'string' && cached) {
    return cached
  }
  // #ifdef MP-WEIXIN
  const code = await new Promise<string>((resolve) => {
    uni.login({
      provider: 'weixin',
      success: (res) => resolve(res.code || ''),
      fail: () => resolve('')
    })
  })
  if (!code) {
    return ''
  }
  const response = await activityApi.openIdForPay.get(code)
  const openid = response.data?.openid || ''
  if (openid) {
    uni.setStorageSync(OPENID_STORAGE_KEY, openid)
  }
  return openid
  // #endif
  // eslint-disable-next-line no-unreachable -- uni-app conditional compilation
  return ''
}

function buildPaymentRequest(
  query: TaidiiPaymentRouteQuery,
  openid: string
): TaidiiPaymentRequest | null {
  if (!query.paymentLinkId) {
    return null
  }
  const payload: TaidiiPaymentRequest = {
    payment_link_id: query.paymentLinkId,
    wechat_open_id: openid
  }
  if (query.studentId) {
    payload.student_id = query.studentId
  }
  if (query.isEncrypted) {
    payload.is_encrypted = query.isEncrypted
  }
  if (query.splitAmount) {
    payload.split_amount = query.splitAmount
  }
  return payload
}

async function fetchPrepayWithRetry(payload: TaidiiPaymentRequest) {
  let lastMessage = ''
  for (let attempt = 0; attempt < PAYMENT_POLL_MAX_ATTEMPTS; attempt += 1) {
    const response = await paymentApi.invoicePaymentDetail.get(payload)
    if (response.code === 0 && response.data?.wechat_mini_pay_request) {
      return response.data.wechat_mini_pay_request
    }
    lastMessage = response.message || t('payment.networkError')
    if (attempt < PAYMENT_POLL_MAX_ATTEMPTS - 1) {
      await sleep(PAYMENT_POLL_INTERVAL_MS)
    }
  }
  throw new Error(lastMessage)
}

async function startPayment(query: TaidiiPaymentRouteQuery) {
  if (!query.paymentLinkId) {
    error.value = t('payment.missingPaymentLink')
    loading.value = false
    return
  }

  loading.value = true
  error.value = ''
  paying.value = false

  try {
    const openid = await resolveOpenId()
    if (!openid) {
      throw new Error(t('payment.openidRequired'))
    }

    const payload = buildPaymentRequest(query, openid)
    if (!payload) {
      throw new Error(t('payment.missingPaymentLink'))
    }

    loading.value = false
    paying.value = true

    const prepay = await fetchPrepayWithRetry(payload)
    const paid = await requestTaidiiWxPayment(prepay)
    finishAfterPayment(paid)
  } catch (paymentError) {
    paying.value = false
    error.value = paymentError instanceof Error ? paymentError.message : t('payment.networkError')
  } finally {
    loading.value = false
  }
}

function retryPayment() {
  if (hasStarted && paying.value) {
    return
  }
  void startPayment(routeQuery.value)
}

onLoad((query) => {
  routeQuery.value = (query || {}) as TaidiiPaymentRouteQuery
  if (hasStarted) {
    return
  }
  hasStarted = true
  void startPayment(routeQuery.value)
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.paymentTitle') })
})
</script>

<style scoped lang="scss">
page {
  background: #f8f8f8;
}

.payment-page {
  min-height: 100vh;
  background: #f8f8f8;

  &__body {
    padding: 48rpx 32rpx;
  }

  &__status {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 320rpx;
    padding: 32rpx;
    background: #fff;
    border-radius: 16rpx;
  }

  &__status-text {
    font-size: 30rpx;
    line-height: 42rpx;
    color: #666;
    text-align: center;
  }
}
</style>
