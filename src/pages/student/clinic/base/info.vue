<template>
  <view class="clinic-base-info-page">
    <page-nav-bar title-key="nav.clinicBaseInfoTitle" variant="light" />

    <auth-gate>
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('clinic.loadError')"
        :description="error"
        @retry="loadStatus" />

      <view v-else class="clinic-base-info-page__body">
        <view class="clinic-base-info-page__highlight motion-pressable" @tap="openAnnualReport">
          <view class="clinic-base-info-page__highlight-text">
            <text class="clinic-base-info-page__highlight-title">
              {{ t('clinic.annualReportTitle') }}
            </text>
            <text class="clinic-base-info-page__highlight-desc">
              {{ t('clinic.annualReportSubtitle') }}
            </text>
          </view>
          <view class="clinic-base-info-page__highlight-btn">
            {{ t('clinic.annualReportBtn') }}
          </view>
        </view>

        <view class="clinic-base-info-page__card motion-pressable" @tap="openSection('allergy')">
          <view class="clinic-base-info-page__card-main">
            <text class="clinic-base-info-page__card-title">{{ t('clinic.menuAllergy') }}</text>
            <view class="clinic-base-info-page__card-row">
              <text
                class="clinic-base-info-page__card-status"
                :class="statusClass(status.basicInfoStatus)">
                {{ statusLabel(status.basicInfoStatus, 'filled') }}
              </text>
              <app-icon
                icon="right-copy"
                color="#B8BDC7"
                size="32rpx"
                class="clinic-base-info-page__arrow" />
            </view>
          </view>
          <view class="clinic-base-info-page__card-icon-wrap">
            <image class="clinic-base-info-page__card-icon" :src="allergyIconUrl" mode="widthFix" />
          </view>
        </view>

        <view class="clinic-base-info-page__card motion-pressable" @tap="openSection('sickness')">
          <view class="clinic-base-info-page__card-main">
            <text class="clinic-base-info-page__card-title">{{ t('clinic.menuDisease') }}</text>
            <view class="clinic-base-info-page__card-row">
              <text
                class="clinic-base-info-page__card-status"
                :class="statusClass(status.diseaseInfoStatus)">
                {{ statusLabel(status.diseaseInfoStatus, 'filled') }}
              </text>
              <app-icon
                icon="right-copy"
                color="#B8BDC7"
                size="32rpx"
                class="clinic-base-info-page__arrow" />
            </view>
          </view>
          <view class="clinic-base-info-page__card-icon-wrap">
            <image class="clinic-base-info-page__card-icon" :src="diseaseIconUrl" mode="widthFix" />
          </view>
        </view>

        <view class="clinic-base-info-page__card motion-pressable" @tap="openSection('proof')">
          <view class="clinic-base-info-page__card-main">
            <text class="clinic-base-info-page__card-title">{{ t('clinic.menuProof') }}</text>
            <view class="clinic-base-info-page__card-row">
              <text
                class="clinic-base-info-page__card-status"
                :class="statusClass(status.proofStatus)">
                {{ statusLabel(status.proofStatus, 'uploaded') }}
              </text>
              <app-icon
                icon="right-copy"
                color="#B8BDC7"
                size="32rpx"
                class="clinic-base-info-page__arrow" />
            </view>
          </view>
          <view class="clinic-base-info-page__card-icon-wrap">
            <image class="clinic-base-info-page__card-icon" :src="proofIconUrl" mode="widthFix" />
          </view>
        </view>

        <text class="clinic-base-info-page__footer-tip">{{ t('clinic.baseInfoTip') }}</text>
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { clinicApi } from '@/api'
import { userApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useStudentContext } from '@/composables/use-student-context'
import { useUserStore } from '@/stores/modules/user'
import type { ClinicMedicalDataStatus } from '@/types/modules/clinic'
import { getMediaUrl } from '@/utils/modules/media'
import { authNavigate } from '@/utils/auth-router'
import { onShow } from '@dcloudio/uni-app'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()
const userStore = useUserStore()

const loading = ref(false)
const error = ref('')
const status = ref<ClinicMedicalDataStatus>({})

const allergyIconUrl = getMediaUrl('doctor_icon_01.png')
const diseaseIconUrl = getMediaUrl('doctor_icon_02.png')
const proofIconUrl = getMediaUrl('doctor_icon_03.png')

function getAdmissionNo(): string {
  const student = currentStudent.value
  return student?.admission_no || student?.admissonNo || ''
}

function statusClass(value?: number): string {
  return value === 1
    ? 'clinic-base-info-page__card-status--done'
    : 'clinic-base-info-page__card-status--warn'
}

function statusLabel(value: number | undefined, kind: 'filled' | 'uploaded'): string {
  if (value === 1) {
    return kind === 'uploaded' ? t('clinic.statusUploaded') : t('clinic.statusFilled')
  }
  return kind === 'uploaded' ? t('clinic.statusNotUploaded') : t('clinic.statusNotFilled')
}

async function ensureMasterAccount(): Promise<boolean> {
  const phone = userStore.profile?.phone || userStore.profile?.phone_number || ''
  if (!phone) {
    uni.showToast({ title: t('clinic.masterOnly'), icon: 'none' })
    return false
  }
  uni.showLoading({ title: '', mask: true })
  try {
    const response = await userApi.isMaster.get(phone)
    if (response.data === true) {
      return true
    }
    uni.showToast({ title: t('clinic.masterOnly'), icon: 'none' })
    return false
  } finally {
    uni.hideLoading()
  }
}

async function loadStatus() {
  loading.value = true
  error.value = ''

  if (!currentStudent.value) {
    await fetchStudents().catch(() => undefined)
  }

  const admissionNo = getAdmissionNo()
  if (!admissionNo) {
    loading.value = false
    error.value = t('clinic.loadError')
    return
  }

  try {
    const response = await clinicApi.medicalDataStatus.post(admissionNo)
    if (response.code !== 0) {
      throw new Error(response.message || t('clinic.loadError'))
    }
    status.value = response.data || {}
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('clinic.loadError')
    status.value = {}
  } finally {
    loading.value = false
  }
}

async function openAnnualReport() {
  if (!(await ensureMasterAccount())) {
    return
  }
  authNavigate({ url: '/pages/student/clinic/base/annualreport' })
}

function openSection(section: 'allergy' | 'sickness' | 'proof') {
  const routeMap = {
    allergy: '/pages/student/clinic/base/allergyinfo',
    sickness: '/pages/student/clinic/base/sicknessinfo',
    proof: '/pages/student/clinic/base/sicknessdetail'
  } as const
  authNavigate({ url: routeMap[section] })
}

onShow(() => {
  void loadStatus()
})
</script>

<style scoped lang="scss">
.clinic-base-info-page {
  min-height: 100vh;
  background: #f6f7fb;

  &__body {
    padding: 24rpx 32rpx 48rpx;
  }

  &__highlight {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24rpx;
    padding: 28rpx;
    margin-bottom: 24rpx;
    background: #fff7ed;
    border: 1rpx solid rgba(212, 171, 133, 0.35);
    border-radius: 24rpx;
  }

  &__highlight-text {
    flex: 1;
    min-width: 0;
  }

  &__highlight-title {
    display: block;
    font-size: 30rpx;
    font-weight: 600;
    line-height: 42rpx;
    color: #1f1f1f;
  }

  &__highlight-desc {
    display: block;
    margin-top: 12rpx;
    font-size: 22rpx;
    line-height: 32rpx;
    color: #999;
  }

  &__highlight-btn {
    flex-shrink: 0;
    padding: 12rpx 28rpx;
    font-size: 24rpx;
    font-weight: 500;
    color: #fff;
    background: #2c3e50;
    border-radius: 999rpx;
  }

  &__card {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 32rpx 28rpx;
    margin-bottom: 24rpx;
    background: #fff;
    border-radius: 24rpx;
    box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.04);
  }

  &__card-main {
    flex: 1;
    min-width: 0;
  }

  &__card-title {
    display: block;
    font-size: 30rpx;
    font-weight: 600;
    line-height: 42rpx;
    color: #1f1f1f;
  }

  &__card-row {
    display: flex;
    gap: 8rpx;
    align-items: center;
    margin-top: 12rpx;
  }

  &__card-status {
    font-size: 24rpx;
    line-height: 34rpx;

    &--warn {
      color: #ff7d54;
    }

    &--done {
      color: #999;
    }
  }

  &__arrow {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
  }

  &__card-icon-wrap {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 88rpx;
    height: 88rpx;
    margin-left: 20rpx;
    background: #fff5eb;
    border-radius: 50%;
  }

  &__card-icon {
    width: 56rpx;
  }

  &__footer-tip {
    display: block;
    margin-top: 8rpx;
    font-size: 22rpx;
    line-height: 36rpx;
    color: #ff7d54;
  }
}
</style>
