<template>
  <view class="taidi-order-list">
    <view class="taidi-order-list__filters">
      <picker mode="date" fields="month" :value="monthPickerValue" @change="handleMonthChange">
        <view class="taidi-order-list__filter">
          <text
            class="taidi-order-list__filter-text"
            :class="{ 'taidi-order-list__filter-text--active': month !== defaultMonth }">
            {{ month || t('taidiorder.month') }}
          </text>
        </view>
      </picker>
      <view class="taidi-order-list__filter" @tap="openFilterPopup">
        <text
          class="taidi-order-list__filter-text"
          :class="{
            'taidi-order-list__filter-text--active':
              confirmedFeeTypeIds.length > 0 || confirmedStatusIds.length > 0
          }">
          {{ t('taidiorder.filtrate') }}
        </text>
      </view>
    </view>

    <view v-if="loading" class="taidi-order-list__loading">
      <page-skeleton :rows="3" />
    </view>

    <view v-else :class="['motion-enter-fade', { 'motion-enter-active': contentFadeActive }]">
      <view
        v-if="list.length > 0"
        :class="{
          'motion-list-stagger': listStaggerEnabled,
          'motion-enter-active': listEnterActive
        }">
        <view
          v-for="(item, index) in list"
          :key="getItemKey(item, index)"
          class="taidi-order-list__card motion-list-item motion-pressable"
          @tap="openDetail(item)">
          <view class="taidi-order-list__card-top">
            <text class="taidi-order-list__card-title">{{ formatFeeNames(item.fee_names) }}</text>
            <text class="taidi-order-list__card-amount">￥{{ item.total_amount ?? '0.00' }}</text>
          </view>

          <view
            v-if="recordType === 'payment' && hasPendingPayment(item)"
            class="taidi-order-list__row taidi-order-list__row--warning">
            <text class="taidi-order-list__label">{{ t('taidiorder.pendingPayment') }}：</text>
            <text class="taidi-order-list__value">￥{{ item.balance }}</text>
          </view>

          <view class="taidi-order-list__row">
            <text class="taidi-order-list__label">
              {{
                recordType === 'payment' ? t('taidiorder.paymentDate') : t('taidiorder.refundDate')
              }}：
            </text>
            <text class="taidi-order-list__value">{{ formatDates(item) }}</text>
          </view>
          <view class="taidi-order-list__row">
            <text class="taidi-order-list__label">{{ t('taidiorder.orderSchool') }}：</text>
            <text class="taidi-order-list__value">{{ formatSchoolName(item) }}</text>
          </view>
          <view class="taidi-order-list__row">
            <text class="taidi-order-list__label">{{ t('taidiorder.billNo') }}：</text>
            <text class="taidi-order-list__value">{{ formatBillNo(item) }}</text>
          </view>
          <view class="taidi-order-list__row">
            <text class="taidi-order-list__label">{{ t('taidiorder.billStatus') }}：</text>
            <text class="taidi-order-list__value">{{ formatBillStatus(item) }}</text>
          </view>
        </view>
      </view>

      <empty-state v-if="list.length === 0" :title="t('taidiorder.noData')" />
    </view>

    <view
      v-if="showFilterPopup"
      class="taidi-order-list__mask motion-overlay-fade"
      :class="{ 'motion-overlay-active': filterOverlayActive }"
      @tap="closeFilterPopup" />
    <view
      v-if="showFilterPopup"
      class="taidi-order-list__popup motion-sheet-up"
      :class="{ 'motion-overlay-active': filterOverlayActive }">
      <view class="taidi-order-list__popup-head">
        <text class="taidi-order-list__popup-title">{{ t('taidiorder.pleaseSelect') }}</text>
        <text class="taidi-order-list__popup-close" @tap="closeFilterPopup">×</text>
      </view>

      <view class="taidi-order-list__popup-section">
        <text class="taidi-order-list__popup-section-title">
          {{
            recordType === 'payment' ? t('taidiorder.paymentStatus') : t('taidiorder.refundStatus')
          }}
        </text>
        <view class="taidi-order-list__chips">
          <view
            v-for="option in statusOptions"
            :key="option.id"
            class="taidi-order-list__chip-wrap">
            <view
              class="taidi-order-list__chip motion-chip"
              :class="{ 'taidi-order-list__chip--active': selectedStatusIds.includes(option.id) }"
              @tap.stop="toggleStatus(option.id)">
              {{ isZhLocale ? option.cnName : option.enName }}
            </view>
          </view>
        </view>
      </view>

      <view class="taidi-order-list__popup-section">
        <text class="taidi-order-list__popup-section-title">
          {{ recordType === 'payment' ? t('taidiorder.paymentType') : t('taidiorder.refundType') }}
        </text>
        <view class="taidi-order-list__chips">
          <view
            v-for="option in feeTypeOptions"
            :key="option.id"
            class="taidi-order-list__chip-wrap">
            <view
              class="taidi-order-list__chip motion-chip"
              :class="{ 'taidi-order-list__chip--active': selectedFeeTypeIds.includes(option.id) }"
              @tap.stop="toggleFeeType(option.id)">
              {{ isZhLocale ? option.cnName : option.enName }}
            </view>
          </view>
        </view>
      </view>

      <view class="taidi-order-list__popup-footer">
        <view class="taidi-order-list__popup-confirm motion-pressable" @tap="confirmFilter">
          {{ t('taidiorder.confirm') }}
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { taidiorderApi } from '@/api'
import EmptyState from '@/components/common/empty-state.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useContentFade, useListStagger } from '@/composables/use-list-stagger'
import { useOverlayEnter } from '@/composables/use-overlay-enter'
import type {
  TaidiOrderFeeName,
  TaidiOrderFilterOption,
  TaidiOrderListItem,
  TaidiOrderRecordType
} from '@/types/modules/taidiorder'
import { authNavigate } from '@/utils/auth-router'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

const TAIDI_ORDER_DETAIL_PAGE = '/pages/taidiorder/detail'

const PAYMENT_STATUS_OPTIONS: TaidiOrderFilterOption[] = [
  { cnName: '全额支付', enName: 'Full Payment', id: '1' },
  { cnName: '部分支付', enName: 'Partial Payment', id: '2' }
]

const REFUND_STATUS_OPTIONS: TaidiOrderFilterOption[] = [
  { cnName: '全额退还', enName: 'Full Refund', id: '1' },
  { cnName: '部分退还', enName: 'Partial Refund', id: '2' }
]

const FEE_TYPE_OPTIONS: TaidiOrderFilterOption[] = [
  { cnName: '学费', enName: 'Tuition', id: '1' },
  { cnName: '押金', enName: 'Deposit', id: '2' },
  { cnName: '餐费', enName: 'Meal Fees', id: '3' },
  { cnName: '校车费', enName: 'School Bus Fees', id: '5' },
  { cnName: '商品', enName: 'Item', id: '6' },
  { cnName: '其他/杂项', enName: 'Other', id: '0' }
]

const props = defineProps<{
  recordType: TaidiOrderRecordType
  registrationNo: string
  active: boolean
}>()

const { t, locale } = useI18n()

const loading = ref(false)
const list = ref<TaidiOrderListItem[]>([])
const contentReady = computed(() => !loading.value)
const { fadeActive: contentFadeActive } = useContentFade(contentReady)
const listStaggerReady = computed(() => !loading.value && list.value.length > 0)
const { listStaggerEnabled, listEnterActive } = useListStagger(listStaggerReady)
const showFilterPopup = ref(false)
const { overlayActive: filterOverlayActive } = useOverlayEnter(showFilterPopup)
const selectedFeeTypeIds = ref<string[]>([])
const selectedStatusIds = ref<string[]>([])
// 弹窗内为草稿选中；点确认后才写入 confirmed* 并请求列表
const confirmedFeeTypeIds = ref<string[]>([])
const confirmedStatusIds = ref<string[]>([])

const isZhLocale = computed(() => String(locale.value).toLowerCase().startsWith('zh'))
const statusOptions = computed(() =>
  props.recordType === 'payment' ? PAYMENT_STATUS_OPTIONS : REFUND_STATUS_OPTIONS
)
const feeTypeOptions = FEE_TYPE_OPTIONS

function formatYearMonth(date: Date) {
  const year = date.getFullYear()
  const monthValue = `${date.getMonth() + 1}`.padStart(2, '0')
  return `${year}-${monthValue}`
}

const defaultMonth = formatYearMonth(new Date())
const month = ref(defaultMonth)
const monthPickerValue = computed(() => `${month.value}-01`)

async function fetchList() {
  if (!props.registrationNo) {
    list.value = []
    return
  }
  loading.value = true
  try {
    const query = {
      registration_no: props.registrationNo,
      month: month.value,
      fee_type: confirmedFeeTypeIds.value.join(','),
      ...(props.recordType === 'payment'
        ? { payment_status: confirmedStatusIds.value.join(',') }
        : { refund_status: confirmedStatusIds.value.join(',') })
    }
    const response =
      props.recordType === 'payment'
        ? await taidiorderApi.paymentRecords.get(query)
        : await taidiorderApi.refundRecords.get(query)
    list.value = Array.isArray(response.data) ? response.data : []
  } catch {
    list.value = []
  } finally {
    loading.value = false
  }
}

function handleMonthChange(event: { detail: { value: string } }) {
  const value = event.detail.value
  if (!value) {
    return
  }
  month.value = value.slice(0, 7)
  void fetchList()
}

function openFilterPopup() {
  selectedFeeTypeIds.value = [...confirmedFeeTypeIds.value]
  selectedStatusIds.value = [...confirmedStatusIds.value]
  showFilterPopup.value = true
}

function closeFilterPopup() {
  showFilterPopup.value = false
}

function toggleFeeType(id: string) {
  if (selectedFeeTypeIds.value.includes(id)) {
    selectedFeeTypeIds.value = selectedFeeTypeIds.value.filter((item) => item !== id)
    return
  }
  selectedFeeTypeIds.value = [...selectedFeeTypeIds.value, id]
}

function toggleStatus(id: string) {
  if (selectedStatusIds.value.includes(id)) {
    selectedStatusIds.value = selectedStatusIds.value.filter((item) => item !== id)
    return
  }
  selectedStatusIds.value = [...selectedStatusIds.value, id]
}

function confirmFilter() {
  confirmedFeeTypeIds.value = [...selectedFeeTypeIds.value]
  confirmedStatusIds.value = [...selectedStatusIds.value]
  closeFilterPopup()
  void fetchList()
}

function formatFeeNames(feeNames?: TaidiOrderFeeName[]) {
  if (!feeNames?.length) {
    return ''
  }
  const names = feeNames.map((item) =>
    isZhLocale.value
      ? item.fee_type_cn || item.fee_type || ''
      : item.fee_type || item.fee_type_cn || ''
  )
  return [...new Set(names.filter(Boolean))].join(',')
}

function formatDates(item: TaidiOrderListItem) {
  const dates = props.recordType === 'payment' ? item.payment_dates : item.refund_dates
  if (Array.isArray(dates)) {
    return dates.join(',')
  }
  return dates ? String(dates) : ''
}

function formatSchoolName(item: TaidiOrderListItem) {
  return isZhLocale.value
    ? item.center_name || item.center_name_en || ''
    : item.center_name_en || item.center_name || ''
}

function formatBillNo(item: TaidiOrderListItem) {
  return props.recordType === 'payment' ? item.invoice_no || '' : item.credit_no || ''
}

function hasPendingPayment(item: TaidiOrderListItem) {
  // balance 为待缴余额，乘 100 规避浮点比较
  return Number(item.balance ?? 0) * 100 > 0
}

function formatBillStatus(item: TaidiOrderListItem) {
  const hasBalance = Number(item.balance ?? 0) * 100 > 0
  // 有无 balance 区分全额/部分支付或退还（与筛选 payment_status/refund_status 语义一致）
  if (props.recordType === 'payment') {
    return hasBalance ? t('taidiorder.partialPayment') : t('taidiorder.fullPayment')
  }
  return hasBalance ? t('taidiorder.partialRefund') : t('taidiorder.fullRefund')
}

function getItemKey(item: TaidiOrderListItem, index: number) {
  const id = props.recordType === 'payment' ? item.invoice_id : item.credit_id
  return id != null ? String(id) : `order-${index}`
}

function openDetail(item: TaidiOrderListItem) {
  const query: Record<string, string> = {
    registration_no: props.registrationNo,
    type: props.recordType
  }
  if (props.recordType === 'payment' && item.invoice_id != null) {
    query.invoice_id = String(item.invoice_id)
  }
  if (props.recordType === 'refund' && item.credit_id != null) {
    query.credit_id = String(item.credit_id)
  }
  authNavigate({
    url: TAIDI_ORDER_DETAIL_PAGE,
    requireAuth: true,
    query
  })
}

watch(
  () => [props.active, props.registrationNo, props.recordType] as const,
  ([active, registrationNo]) => {
    if (active && registrationNo) {
      void fetchList()
    }
  },
  { immediate: true }
)

defineExpose({
  refresh: fetchList
})
</script>

<style scoped lang="scss">
.taidi-order-list {
  padding-bottom: 30rpx;

  &__filters {
    display: flex;
    background: #fff;
  }

  &__filter {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 50%;
    padding: 20rpx;
    position: relative;
  }

  &__filter-text {
    font-size: 30rpx;
    color: #333;
    line-height: 42rpx;

    &--active {
      font-weight: 700;
    }

    &::after {
      content: '';
      display: inline-block;
      width: 0;
      height: 0;
      margin-left: 8rpx;
      border: 12rpx solid transparent;
      border-top-color: #bcc2cc;
      transform: translateY(25%);
    }
  }

  &__loading {
    padding: 20rpx;
  }

  &__card {
    margin: 20rpx 20rpx 0;
    padding: 32rpx 0;
    background: #fff;
  }

  &__card-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 20rpx;
    padding: 0 32rpx 20rpx;
    margin-bottom: 20rpx;
    border-bottom: 2rpx solid #ececec;
  }

  &__card-title {
    flex: 1;
    font-size: 30rpx;
    font-weight: 700;
    color: #333;
    line-height: 42rpx;
    word-break: break-all;
  }

  &__card-amount {
    font-size: 30rpx;
    font-weight: 700;
    color: #333;
    line-height: 42rpx;
    white-space: nowrap;
  }

  &__row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin: 10rpx 20rpx 0;
    padding: 8rpx 12rpx;

    &--warning {
      background: rgba(255, 91, 0, 0.09);
    }
  }

  &__label,
  &__value {
    font-size: 28rpx;
    color: #333;
    line-height: 36rpx;
  }

  &__label {
    white-space: nowrap;
  }

  &__value {
    margin-left: 20rpx;
    text-align: right;
    word-break: break-all;
  }

  &__row--warning &__label,
  &__row--warning &__value {
    color: #ff5b00;
  }

  &__mask {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.45);
    z-index: 20;
  }

  &__popup {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 21;
    background: #fff;
    border-radius: 24rpx 24rpx 0 0;
    padding-bottom: env(safe-area-inset-bottom);
  }

  &__popup-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 28rpx 32rpx;
  }

  &__popup-title {
    font-size: 30rpx;
    font-weight: 700;
    color: #333;
  }

  &__popup-close {
    font-size: 40rpx;
    color: #666;
    line-height: 1;
    padding: 0 8rpx;
  }

  &__popup-section {
    margin-bottom: 20rpx;
  }

  &__popup-section-title {
    display: block;
    padding: 0 40rpx;
    font-size: 28rpx;
    font-weight: 700;
    color: #333;
    line-height: 36rpx;
  }

  &__chips {
    display: flex;
    flex-wrap: wrap;
    padding: 30rpx 20rpx 10rpx;
  }

  &__chip-wrap {
    width: 33.33%;
    padding: 6rpx;
    box-sizing: border-box;
  }

  &__chip {
    width: 100%;
    text-align: center;
    line-height: 100rpx;
    min-height: 100rpx;
    background: #f6f7fb;
    border-radius: 12rpx;
    border: 2rpx solid #f6f7fb;
    font-size: 26rpx;
    color: #666;
    white-space: normal;
    display: flex;
    align-items: center;
    justify-content: center;

    &--active {
      color: #31516e;
      font-weight: 500;
      border-color: #31516e;
    }
  }

  &__popup-footer {
    padding: 6rpx 20rpx 20rpx;
    box-shadow: 0 -2rpx 7rpx rgba(0, 0, 0, 0.15);
  }

  &__popup-confirm {
    height: 88rpx;
    line-height: 88rpx;
    text-align: center;
    background: #2a3f54;
    border-radius: 12rpx;
    font-size: 32rpx;
    font-weight: 500;
    color: #fff;
  }
}
</style>
