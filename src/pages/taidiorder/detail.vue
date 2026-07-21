<template>
  <view class="taidi-order-detail-page">
    <auth-gate>
      <page-nav-bar :title="pageTitle" variant="surface" />

      <scroll-view
        class="taidi-order-detail-page__scroll"
        scroll-y
        :class="pageEnterClass"
        :show-scrollbar="false">
        <page-skeleton v-if="loading" :rows="5" />

        <error-state
          v-else-if="error"
          :title="t('taidiorder.loadError')"
          :description="error"
          @retry="loadDetail" />

        <template v-else-if="detail">
          <template v-if="recordType === 'payment'">
            <view
              v-for="(info, index) in paymentInfoList"
              :key="`payment-${index}`"
              class="taidi-order-detail-page__block">
              <view class="taidi-order-detail-page__date">{{ info.payment_date || '' }}</view>

              <view class="taidi-order-detail-page__card">
                <view class="taidi-order-detail-page__card-title">
                  {{ t('taidiorder.paymentInfo') }}
                </view>
                <view class="taidi-order-detail-page__row">
                  <text class="taidi-order-detail-page__label">
                    {{ t('taidiorder.studentName') }}
                  </text>
                  <text class="taidi-order-detail-page__value">
                    {{ detail.student_name || '' }}
                  </text>
                </view>
                <view class="taidi-order-detail-page__row">
                  <text class="taidi-order-detail-page__label">
                    {{ t('taidiorder.orderSchool') }}
                  </text>
                  <text class="taidi-order-detail-page__value">{{ schoolName }}</text>
                </view>
                <view class="taidi-order-detail-page__row">
                  <text class="taidi-order-detail-page__label">{{ t('taidiorder.billNo') }}</text>
                  <text class="taidi-order-detail-page__value">{{ billNo }}</text>
                </view>
              </view>

              <view class="taidi-order-detail-page__card">
                <view class="taidi-order-detail-page__card-title">
                  {{ t('taidiorder.paymentDetailedInfo') }}
                </view>
                <view
                  v-for="(payItem, payIndex) in detail.items || []"
                  :key="`item-${payIndex}`"
                  class="taidi-order-detail-page__row">
                  <text class="taidi-order-detail-page__pay-label">
                    {{ payItem.fee_name || '' }}
                  </text>
                  <text class="taidi-order-detail-page__pay-value">
                    ￥{{ payItem.amount ?? '0.00' }}
                  </text>
                </view>
                <view class="taidi-order-detail-page__row">
                  <text class="taidi-order-detail-page__label">
                    {{ t('taidiorder.totalAmount') }}
                  </text>
                  <text class="taidi-order-detail-page__value">
                    ￥{{ detail.total_amount ?? '0.00' }}
                  </text>
                </view>
              </view>

              <view class="taidi-order-detail-page__card taidi-order-detail-page__card--last">
                <view class="taidi-order-detail-page__card-title">
                  {{ t('taidiorder.paymentInfo') }}
                </view>
                <view class="taidi-order-detail-page__row">
                  <text class="taidi-order-detail-page__label">
                    {{ t('taidiorder.paymentMethod') }}
                  </text>
                  <text class="taidi-order-detail-page__value">
                    {{ formatPaymentMethod(info) }}
                  </text>
                </view>
                <view class="taidi-order-detail-page__row">
                  <text class="taidi-order-detail-page__label">
                    {{ t('taidiorder.deductionPayment') }}
                  </text>
                  <text class="taidi-order-detail-page__value">
                    ￥{{ info.offset_amount ?? '0.00' }}
                  </text>
                </view>
                <view class="taidi-order-detail-page__row">
                  <text class="taidi-order-detail-page__label">
                    {{ t('taidiorder.paidAmount') }}
                  </text>
                  <text class="taidi-order-detail-page__value">
                    ￥{{ info.paid_amount ?? '0.00' }}
                  </text>
                </view>
              </view>
            </view>
          </template>

          <template v-else>
            <view
              v-for="(info, index) in refundInfoList"
              :key="`refund-${index}`"
              class="taidi-order-detail-page__block">
              <view class="taidi-order-detail-page__date">{{ info.refund_date || '' }}</view>

              <view class="taidi-order-detail-page__card">
                <view class="taidi-order-detail-page__card-title">
                  {{ t('taidiorder.refundInfo') }}
                </view>
                <view class="taidi-order-detail-page__row">
                  <text class="taidi-order-detail-page__label">
                    {{ t('taidiorder.studentName') }}
                  </text>
                  <text class="taidi-order-detail-page__value">
                    {{ detail.student_name || '' }}
                  </text>
                </view>
                <view class="taidi-order-detail-page__row">
                  <text class="taidi-order-detail-page__label">
                    {{ t('taidiorder.orderSchool') }}
                  </text>
                  <text class="taidi-order-detail-page__value">{{ schoolName }}</text>
                </view>
                <view class="taidi-order-detail-page__row">
                  <text class="taidi-order-detail-page__label">{{ t('taidiorder.billNo') }}</text>
                  <text class="taidi-order-detail-page__value">{{ billNo }}</text>
                </view>
              </view>

              <view class="taidi-order-detail-page__card">
                <view class="taidi-order-detail-page__card-title">
                  {{ t('taidiorder.refundDetailedInfo') }}
                </view>
                <view
                  v-for="(payItem, payIndex) in detail.items || []"
                  :key="`item-${payIndex}`"
                  class="taidi-order-detail-page__row">
                  <text class="taidi-order-detail-page__pay-label">
                    {{ payItem.fee_name || '' }}
                  </text>
                  <text class="taidi-order-detail-page__pay-value">
                    ￥{{ payItem.amount ?? '0.00' }}
                  </text>
                </view>
                <view class="taidi-order-detail-page__row">
                  <text class="taidi-order-detail-page__label">
                    {{ t('taidiorder.totalAmount') }}
                  </text>
                  <text class="taidi-order-detail-page__value">
                    ￥{{ detail.total_amount ?? '0.00' }}
                  </text>
                </view>
              </view>

              <view class="taidi-order-detail-page__card taidi-order-detail-page__card--last">
                <view class="taidi-order-detail-page__card-title">
                  {{ t('taidiorder.refundAmount') }}
                </view>
                <view class="taidi-order-detail-page__row">
                  <text class="taidi-order-detail-page__label">
                    {{ t('taidiorder.refundAmount') }}
                  </text>
                  <text class="taidi-order-detail-page__value">
                    ￥{{ info.refund_amount ?? '0.00' }}
                  </text>
                </view>
                <view class="taidi-order-detail-page__row">
                  <text class="taidi-order-detail-page__label">
                    {{ t('taidiorder.refundDestination') }}
                  </text>
                  <text class="taidi-order-detail-page__value">
                    {{ formatRefundDestination(info) }}
                  </text>
                </view>
              </view>
            </view>
          </template>
        </template>

        <empty-state v-else :title="t('taidiorder.noData')" />

        <view class="taidi-order-detail-page__bottom" />
      </scroll-view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { onLoad } from '@dcloudio/uni-app'
import { taidiorderApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { usePageEnter } from '@/composables/use-page-enter'
import type {
  TaidiOrderDetail,
  TaidiOrderPaymentInfo,
  TaidiOrderRecordType,
  TaidiOrderRefundInfo
} from '@/types/modules/taidiorder'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t, locale } = useI18n()

const loading = ref(true)
const error = ref('')
const recordType = ref<TaidiOrderRecordType>('payment')
const registrationNo = ref('')
const invoiceId = ref('')
const creditId = ref('')
const detail = ref<TaidiOrderDetail | null>(null)

const contentReady = computed(() => !loading.value && Boolean(detail.value))
const { pageEnterClass } = usePageEnter('slide-right', contentReady)

const isZhLocale = computed(() => String(locale.value).toLowerCase().startsWith('zh'))

const pageTitle = computed(() =>
  recordType.value === 'payment' ? t('taidiorder.paymentDetailed') : t('taidiorder.refundDetailed')
)

const paymentInfoList = computed(() => detail.value?.payment_info || [])
const refundInfoList = computed(() => detail.value?.refund_info || [])

const schoolName = computed(() => {
  if (!detail.value) {
    return ''
  }
  return isZhLocale.value
    ? detail.value.center_name || detail.value.center_name_en || ''
    : detail.value.center_name_en || detail.value.center_name || ''
})

const billNo = computed(() => {
  if (!detail.value) {
    return ''
  }
  // 缴费单用 invoice_no，退费单用 credit_no
  return recordType.value === 'payment'
    ? detail.value.invoice_no || ''
    : detail.value.credit_no || ''
})

function formatPaymentMethod(info: TaidiOrderPaymentInfo) {
  const methods = info.payment_method || []
  return methods
    .map((item) => (isZhLocale.value ? item.cn || item.en || '' : item.en || item.cn || ''))
    .filter(Boolean)
    .join(',')
}

function formatRefundDestination(info: TaidiOrderRefundInfo) {
  // 后端 refund_type 中文枚举「抵扣」表示退至账户抵扣余额
  if (info.refund_type === '抵扣') {
    return t('taidiorder.deduction')
  }
  return t('taidiorder.personalAccount')
}

async function loadDetail() {
  if (!registrationNo.value) {
    detail.value = null
    error.value = ''
    loading.value = false
    return
  }
  loading.value = true
  error.value = ''
  try {
    const response =
      recordType.value === 'payment'
        ? await taidiorderApi.paymentRecordsDetail.get({
            registration_no: registrationNo.value,
            invoice_id: invoiceId.value
          })
        : await taidiorderApi.refundRecordsDetail.get({
            registration_no: registrationNo.value,
            credit_id: creditId.value
          })
    if (response.code !== 0) {
      throw new Error(response.message || t('taidiorder.loadError'))
    }
    detail.value = response.data
  } catch (loadError) {
    detail.value = null
    error.value = loadError instanceof Error ? loadError.message : t('taidiorder.loadError')
  } finally {
    loading.value = false
  }
}

onLoad((query) => {
  recordType.value = query?.type === 'refund' ? 'refund' : 'payment'
  registrationNo.value = typeof query?.registration_no === 'string' ? query.registration_no : ''
  invoiceId.value = typeof query?.invoice_id === 'string' ? query.invoice_id : ''
  creditId.value = typeof query?.credit_id === 'string' ? query.credit_id : ''
  void loadDetail()
})
</script>

<style scoped lang="scss">
.taidi-order-detail-page {
  min-height: 100vh;
  background: #f6f7fb;

  &__scroll {
    height: calc(100vh - 88rpx);
  }

  &__block {
    padding: 20rpx;
  }

  &__date {
    margin-bottom: 20rpx;
    font-size: 30rpx;
    font-weight: 500;
    color: #000;
    line-height: 42rpx;
  }

  &__card {
    margin-bottom: 20rpx;
    padding: 30rpx 20rpx 10rpx;
    background: #fff;
    border-radius: 8rpx;

    &--last {
      padding-bottom: 20rpx;
    }
  }

  &__card-title {
    font-size: 30rpx;
    font-weight: 700;
    color: #000;
    line-height: 42rpx;
  }

  &__row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin-top: 20rpx;
  }

  &__label,
  &__value,
  &__pay-label,
  &__pay-value {
    font-size: 30rpx;
    line-height: 42rpx;
  }

  &__label,
  &__pay-label {
    color: #666;
  }

  &__value,
  &__pay-value {
    flex: 1;
    margin-left: 20rpx;
    color: #000;
    text-align: right;
    word-break: break-all;
  }

  &__pay-label {
    flex: 1;
    margin-right: 20rpx;
    text-align: left;
    word-break: break-all;
  }

  &__pay-value {
    flex: none;
    margin-left: 0;
    white-space: nowrap;
  }

  &__bottom {
    height: 60rpx;
  }
}
</style>
