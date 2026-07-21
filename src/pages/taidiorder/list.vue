<template>
  <view class="taidi-order-list-page">
    <auth-gate>
      <page-nav-bar title-key="nav.taidiOrderListTitle" variant="surface" />

      <empty-state
        v-if="!registrationNo"
        class="taidi-order-list-page__empty"
        :title="t('taidiorder.noStudent')" />

      <template v-else>
        <view class="taidi-order-list-page__balance">
          <view class="taidi-order-list-page__balance-card">
            <text>{{ t('taidiorder.balance') }}：</text>
            <text>￥{{ balance }}</text>
          </view>
        </view>

        <view class="taidi-order-list-page__tabs">
          <view
            class="taidi-order-list-page__tab"
            :class="{ 'taidi-order-list-page__tab--active': activeTab === 'payment' }"
            @tap="activeTab = 'payment'">
            {{ t('taidiorder.paymentRecords') }}
          </view>
          <view
            class="taidi-order-list-page__tab"
            :class="{ 'taidi-order-list-page__tab--active': activeTab === 'refund' }"
            @tap="activeTab = 'refund'">
            {{ t('taidiorder.refundRecords') }}
          </view>
          <view
            class="taidi-order-list-page__tab-line"
            :class="{ 'taidi-order-list-page__tab-line--refund': activeTab === 'refund' }" />
        </view>

        <scroll-view
          class="taidi-order-list-page__scroll"
          scroll-y
          :class="pageEnterClass"
          :show-scrollbar="false">
          <taidi-order-list
            v-show="activeTab === 'payment'"
            ref="paymentListRef"
            record-type="payment"
            :registration-no="registrationNo"
            :active="activeTab === 'payment'" />
          <taidi-order-list
            v-show="activeTab === 'refund'"
            ref="refundListRef"
            record-type="refund"
            :registration-no="registrationNo"
            :active="activeTab === 'refund'" />
          <view class="taidi-order-list-page__bottom" />
        </scroll-view>
      </template>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app'
import { taidiorderApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import TaidiOrderList from '@/pages/taidiorder/components/taidi-order-list.vue'
import { usePageEnter } from '@/composables/use-page-enter'
import { useStudentContext } from '@/composables/use-student-context'
import type { TaidiOrderListItem } from '@/types/modules/taidiorder'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const { pageEnterClass } = usePageEnter('slide-right')
const { currentStudent } = useStudentContext()

const activeTab = ref<'payment' | 'refund'>('payment')
const balance = ref('0.00')
const paymentListRef = ref<InstanceType<typeof TaidiOrderList> | null>(null)
const refundListRef = ref<InstanceType<typeof TaidiOrderList> | null>(null)

const registrationNo = computed(() => {
  const student = currentStudent.value
  if (!student) {
    return ''
  }
  // 泰笛接口用学号 registration_no；兼容历史字段 admissonNo 拼写
  return String(student.admission_no ?? student.admissonNo ?? '').trim()
})

async function loadBalance() {
  if (!registrationNo.value) {
    balance.value = '0.00'
    return
  }
  try {
    // 余额取自退费记录列表项 balance 累加（旧页同源，非独立余额接口）
    const response = await taidiorderApi.refundRecords.get({
      registration_no: registrationNo.value
    })
    const records = Array.isArray(response.data) ? response.data : []
    const totalCents = records.reduce((sum, item: TaidiOrderListItem) => {
      return sum + Number(item.balance ?? 0) * 100
    }, 0)
    balance.value = (totalCents / 100).toFixed(2)
  } catch {
    balance.value = '0.00'
  }
}

function refreshActiveList() {
  if (activeTab.value === 'payment') {
    void paymentListRef.value?.refresh()
    return
  }
  void refundListRef.value?.refresh()
}

onShow(() => {
  if (!registrationNo.value) {
    return
  }
  void loadBalance()
  refreshActiveList()
})
</script>

<style scoped lang="scss">
.taidi-order-list-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f6f7fb;

  &__balance {
    padding: 0 20rpx;
    background: #fff;
  }

  &__balance-card {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 24rpx 28rpx;
    border-radius: 12rpx;
    background: #edf5fd;
    font-size: 30rpx;
    font-weight: 500;
    color: #2a3f54;
  }

  &__tabs {
    display: flex;
    position: relative;
    background: #fff;
    border-bottom: 2rpx solid #ececec;
  }

  &__tab {
    flex: 1;
    padding: 24rpx 0;
    text-align: center;
    font-size: 28rpx;
    color: #666;

    &--active {
      font-weight: 700;
      color: #000;
    }
  }

  &__tab-line {
    position: absolute;
    left: 0;
    bottom: 0;
    width: 50%;
    height: 4rpx;
    background: #2a3f54;
    transition: transform 0.2s ease;

    &--refund {
      transform: translateX(100%);
    }
  }

  &__scroll {
    flex: 1;
    height: 0;
    min-height: 60vh;
  }

  &__bottom {
    height: 40rpx;
  }

  &__empty {
    margin-top: 120rpx;
  }
}
</style>
