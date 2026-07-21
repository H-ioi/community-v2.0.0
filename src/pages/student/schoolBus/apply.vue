<template>
  <view class="school-bus-apply-page">
    <page-nav-bar title-key="nav.schoolBusApplyTitle" variant="dark" />

    <auth-gate>
      <view class="school-bus-apply-page__body">
        <view class="school-bus-apply-page__tabs">
          <view
            class="school-bus-apply-page__tab"
            :class="{ 'school-bus-apply-page__tab--active': tabsActive === 0 }"
            @tap="switchToTab(0)">
            {{ t('schoolBus.application') }}
          </view>
          <view
            class="school-bus-apply-page__tab"
            :class="{ 'school-bus-apply-page__tab--active': tabsActive === 1 }"
            @tap="switchToTab(1)">
            {{ t('schoolBus.registrationHistory') }}
          </view>
        </view>

        <swiper
          class="school-bus-apply-page__swiper"
          :current="tabsActive"
          :duration="300"
          easing-function="easeInOutCubic"
          @change="onSwiperChange">
          <swiper-item class="school-bus-apply-page__swiper-item">
            <view class="school-bus-apply-page__form-wrap">
              <registration-form
                v-if="formReady"
                form-type="add"
                :section-id="routeSectionId"
                :school-id="routeSchoolId"
                @to-history="switchToHistory" />
            </view>
          </swiper-item>

          <swiper-item class="school-bus-apply-page__swiper-item">
            <scroll-view class="school-bus-apply-page__history" scroll-y :show-scrollbar="false">
              <view v-if="historyLoading" class="school-bus-apply-page__history-tip">
                {{ t('schoolBus.historyLoading') }}
              </view>
              <view v-else-if="orderList.length === 0" class="school-bus-apply-page__empty-wrap">
                <empty-state :title="t('schoolBus.noHistory')" />
              </view>
              <order-history-item v-for="item in orderList" :key="String(item.id)" :order="item" />
            </scroll-view>
          </swiper-item>
        </swiper>
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { schoolBusApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import { useStudentContext } from '@/composables/use-student-context'
import type { SchoolBusOrderDetail } from '@/types/modules/school-bus'
import { onLoad, onReady, onShow } from '@dcloudio/uni-app'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import OrderHistoryItem from './components/order-history-item.vue'
import RegistrationForm from './components/registration-form.vue'

const { t } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const tabsActive = ref(0)
const formReady = ref(false)
const routeSectionId = ref('')
const routeSchoolId = ref('')
const orderList = ref<SchoolBusOrderDetail[]>([])
const historyLoading = ref(false)

async function loadOrderHistory() {
  historyLoading.value = true
  try {
    let student = currentStudent.value
    if (!student) {
      await fetchStudents().catch(() => undefined)
      student = currentStudent.value
    }
    const admissionNo = student?.admission_no || student?.admissonNo || ''
    if (!admissionNo) {
      orderList.value = []
      return
    }
    const response = await schoolBusApi.studentOrderList.get({ admissionNo })
    let list =
      response.code === 0
        ? response.data.map((item) => ({ ...item, orderLines: item.orderLines || [] }))
        : []

    if (list.some((item) => !item.sectionDTO?.intentEndDate)) {
      const externId =
        student?.school?.extern_id || student?.school?.externId || routeSchoolId.value || ''
      if (externId) {
        const sectionResponse = await schoolBusApi.latestSection.get({ externId })
        const intentEndDate = sectionResponse.data?.intentEndDate
        const sectionId = sectionResponse.data?.id
        if (intentEndDate) {
          list = list.map((item) => ({
            ...item,
            sectionDTO: {
              ...item.sectionDTO,
              id: item.sectionDTO?.id ?? sectionId,
              intentEndDate: item.sectionDTO?.intentEndDate || intentEndDate
            }
          }))
        }
      }
    }

    orderList.value = list
  } finally {
    historyLoading.value = false
  }
}

async function switchToTab(index: number) {
  tabsActive.value = index
  if (index === 1) {
    await loadOrderHistory()
  }
}

async function switchToHistory() {
  await switchToTab(1)
}

function onSwiperChange(event: { detail: { current: number; source?: string } }) {
  const index = event.detail.current
  if (tabsActive.value === index) {
    return
  }
  tabsActive.value = index
  if (index === 1) {
    void loadOrderHistory()
  }
}

onLoad((options) => {
  routeSectionId.value = String(options?.sectionId || '')
  routeSchoolId.value = String(options?.schoolId || '')
})

onReady(() => {
  formReady.value = true
})

onShow(() => {
  if (tabsActive.value === 1) {
    void loadOrderHistory()
  }
})
</script>

<style scoped lang="scss">
.school-bus-apply-page {
  height: 100vh;
  overflow: hidden;
  background: #f4f7f9;

  &__body {
    display: flex;
    flex-direction: column;
    height: calc(100vh - var(--page-nav-bar-height, 88px));
    overflow: hidden;
  }

  &__tabs {
    display: flex;
    flex-shrink: 0;
    height: 96rpx;
    background: #fff;
    border-bottom: 1rpx solid #f3f4f6;
  }

  &__tab {
    position: relative;
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    font-size: 30rpx;
    color: #6b7280;
    text-align: center;

    &--active {
      font-weight: 600;
      color: #2a3f54;

      &::after {
        position: absolute;
        bottom: 0;
        left: 50%;
        width: 56rpx;
        height: 8rpx;
        content: '';
        background: #2a3f54;
        border-radius: 9999rpx;
        transform: translateX(-50%);
      }
    }
  }

  &__swiper {
    height: calc(100vh - var(--page-nav-bar-height, 88px) - 88rpx);
  }

  &__swiper-item {
    height: 100%;
  }

  &__form-wrap {
    height: 100%;
  }

  &__history {
    height: 100%;
    padding: 32rpx 32rpx calc(32rpx + env(safe-area-inset-bottom));
    box-sizing: border-box;
    background: #f4f7f9;
  }

  &__empty-wrap {
    padding-top: 80rpx;
  }

  &__history-tip {
    padding: 40rpx;
    font-size: 28rpx;
    color: #999;
    text-align: center;
  }
}
</style>
