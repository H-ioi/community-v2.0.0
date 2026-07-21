<template>
  <view class="clinic-sign-detail-page">
    <page-nav-bar title-key="nav.clinicHealthLetterTitle" variant="light" />

    <auth-gate>
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('clinic.loadError')"
        :description="error"
        @retry="loadRecord" />

      <view v-else-if="record" class="clinic-sign-detail-page__body">
        <view class="clinic-sign-detail-page__card">
          <view class="clinic-sign-detail-page__row">
            <text class="clinic-sign-detail-page__label">{{ t('clinic.chiefComplaint') }}</text>
            <text class="clinic-sign-detail-page__value">{{ record.chiefComplaint || '--' }}</text>
          </view>
          <view class="clinic-sign-detail-page__row">
            <text class="clinic-sign-detail-page__label">{{ t('clinic.diagnosisAdvice') }}</text>
            <text class="clinic-sign-detail-page__value">{{ record.diagnosisAdvice || '--' }}</text>
          </view>
          <view class="clinic-sign-detail-page__row">
            <text class="clinic-sign-detail-page__label">{{ t('clinic.physicalExam') }}</text>
            <text class="clinic-sign-detail-page__value">{{ record.physicalExam || '--' }}</text>
          </view>
        </view>

        <view v-if="record.parentSignaturePath" class="clinic-sign-detail-page__card">
          <view class="clinic-sign-detail-page__row">
            <text class="clinic-sign-detail-page__label">{{ t('clinic.parentName') }}</text>
            <text class="clinic-sign-detail-page__value">{{ record.parentName || '--' }}</text>
          </view>
          <view class="clinic-sign-detail-page__row">
            <text class="clinic-sign-detail-page__label">{{ t('clinic.contactNumber') }}</text>
            <text class="clinic-sign-detail-page__value">{{ record.parentContact || '--' }}</text>
          </view>
          <view class="clinic-sign-detail-page__row">
            <text class="clinic-sign-detail-page__label">
              {{ t('clinic.parentAgreeMedication') }}
            </text>
            <text class="clinic-sign-detail-page__value">
              {{ parentAgreeLabel(record.parentAgree) }}
            </text>
          </view>
          <image
            class="clinic-sign-detail-page__signature-image"
            :src="record.parentSignaturePath"
            mode="widthFix" />
        </view>

        <template v-else>
          <view class="clinic-sign-detail-page__card">
            <view class="clinic-sign-detail-page__field">
              <text class="clinic-sign-detail-page__field-label">{{ t('clinic.parentName') }}</text>
              <input
                v-model="parentName"
                class="clinic-sign-detail-page__input"
                :placeholder="t('clinic.pleaseEnter')"
                maxlength="32" />
            </view>
            <view class="clinic-sign-detail-page__field">
              <text class="clinic-sign-detail-page__field-label">
                {{ t('clinic.contactNumber') }}
              </text>
              <input
                v-model="parentContact"
                class="clinic-sign-detail-page__input"
                :placeholder="t('clinic.pleaseEnter')"
                maxlength="32" />
            </view>
            <view class="clinic-sign-detail-page__agree-row">
              <text class="clinic-sign-detail-page__field-label">
                {{ t('clinic.parentAgreeMedication') }}
              </text>
              <radio-group class="clinic-sign-detail-page__radio-group" @change="handleAgreeChange">
                <label class="clinic-sign-detail-page__radio-item">
                  <radio value="1" :checked="parentAgree === 1" color="#2a3f54" />
                  <text>{{ t('clinic.yes') }}</text>
                </label>
                <label class="clinic-sign-detail-page__radio-item">
                  <radio value="0" :checked="parentAgree === 0" color="#2a3f54" />
                  <text>{{ t('clinic.no') }}</text>
                </label>
              </radio-group>
            </view>
          </view>

          <view class="clinic-sign-detail-page__signature-card">
            <text class="clinic-sign-detail-page__field-label">{{ t('clinic.signature') }}</text>
            <signature-pad
              ref="signaturePadRef"
              v-model="signatureTempPath"
              :canvas-id="signatureCanvasId" />
          </view>

          <view class="clinic-sign-detail-page__agreement">
            <checkbox-group @change="handleAgreeTermsChange">
              <label class="clinic-sign-detail-page__agreement-item">
                <checkbox value="agreed" :checked="agreedToTerms" color="#2a3f54" />
                <text class="clinic-sign-detail-page__agreement-text">
                  {{ t('clinic.agreeAuthorizePrefix') }}
                  <text
                    class="clinic-sign-detail-page__agreement-link"
                    @tap.stop="openInformedConsent">
                    {{ informedLinkLabel }}
                  </text>
                </text>
              </label>
            </checkbox-group>
          </view>
        </template>
      </view>

      <empty-state v-else :title="t('clinic.noData')" />
    </auth-gate>

    <view
      v-if="record && !record.parentSignaturePath && !loading && !error"
      class="clinic-sign-detail-page__footer">
      <button
        class="clinic-sign-detail-page__submit motion-pressable"
        :disabled="submitting"
        @tap="handleSubmit">
        {{ t('clinic.submit') }}
      </button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { clinicApi } from '@/api'
import { medicalApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import SignaturePad from '@/components/common/signature-pad.vue'
import { useStudentContext } from '@/composables/use-student-context'
import { useUserStore } from '@/stores/modules/user'
import type { MedicalRegulationItem } from '@/types/modules/medical'
import {
  CLINIC_DEFAULT_MEDICATION_AUTH_URL,
  CLINIC_REGULATION_TYPE,
  type ClinicVisitRecord
} from '@/types/modules/clinic'
import { openRemoteFile } from '@/composables/use-remote-file'
import { pickRegulationDocumentUrl } from '@/utils/modules/media'
import { onLoad } from '@dcloudio/uni-app'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

const signatureCanvasId = 'clinic-sign-detail-canvas'

const { t, locale } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()
const userStore = useUserStore()

const signaturePadRef = ref<{
  isSigned: () => boolean
  getValueForSubmit: () => string
} | null>(null)

const recordId = ref('')
const loading = ref(false)
const error = ref('')
const submitting = ref(false)
const record = ref<ClinicVisitRecord | null>(null)
const parentName = ref('')
const parentContact = ref('')
const parentAgree = ref<number | null>(null)
const agreedToTerms = ref(false)
const informedRegulation = ref<MedicalRegulationItem | null>(null)
const informedLinkLabel = ref(`《${t('clinic.informedConsentDefault')}》`)
const signatureTempPath = ref('')

onLoad((query) => {
  recordId.value = typeof query?.id === 'string' ? query.id : ''
  void loadRecord()
  void loadInformedRegulation()
})

function getAdmissionNo(): string {
  const student = currentStudent.value
  return student?.admission_no || student?.admissonNo || ''
}

function getExternId(): string {
  const school = currentStudent.value?.school
  return String(school?.extern_id || school?.externId || '')
}

function parentAgreeLabel(value?: number) {
  if (value === 1) {
    return t('clinic.yes')
  }
  if (value === 0) {
    return t('clinic.no')
  }
  return '--'
}

function regulationTitle(item: MedicalRegulationItem | null): string {
  if (!item) {
    return ''
  }
  if (locale.value === 'zh-CN') {
    return item.cnTitle || item.enTitle || ''
  }
  return item.enTitle || item.cnTitle || ''
}

function pickLatestRegulation(list: MedicalRegulationItem[]) {
  if (!list.length) {
    return null
  }
  return [...list].sort((a, b) => {
    const ta = new Date(a.updateTime || a.createTime || 0).getTime()
    const tb = new Date(b.updateTime || b.createTime || 0).getTime()
    return tb - ta
  })[0]
}

async function loadInformedRegulation() {
  const externId = getExternId()
  if (!externId) {
    return
  }
  const response = await medicalApi.regulationList.get({
    externId,
    type: CLINIC_REGULATION_TYPE.INFORMED
  })
  informedRegulation.value = pickLatestRegulation(response.data || [])
  const title = regulationTitle(informedRegulation.value)
  informedLinkLabel.value = title ? `《${title}》` : `《${t('clinic.informedConsentDefault')}》`
}

function openRegulationPdf(url: string) {
  openRemoteFile(url, {
    downloadFailedMessage: t('clinic.loadError'),
    openFailedMessage: t('clinic.loadError')
  })
}

function openInformedConsent() {
  const item = informedRegulation.value
  const attachmentUrl = item ? pickRegulationDocumentUrl(item) : undefined
  if (attachmentUrl) {
    openRegulationPdf(attachmentUrl)
    return
  }
  if (item) {
    // 对齐旧 openRegulationItem：无附件进 detail（type=知情同意）
    uni.setStorageSync('CLINIC_MEDICAL_DETAIL_ITEM', item)
    uni.navigateTo({
      url: `/pages/student/medical/detail?id=${encodeURIComponent(String(item.id ?? ''))}&type=${CLINIC_REGULATION_TYPE.INFORMED}`
    })
    return
  }
  openRegulationPdf(CLINIC_DEFAULT_MEDICATION_AUTH_URL)
}

async function loadRecord() {
  loading.value = true
  error.value = ''
  record.value = null

  if (!currentStudent.value) {
    await fetchStudents().catch(() => undefined)
  }

  const admissionNo = getAdmissionNo()
  if (!admissionNo || !recordId.value) {
    loading.value = false
    error.value = t('clinic.loadError')
    return
  }

  try {
    const response = await clinicApi.visitRecord.list.post(admissionNo)
    if (response.code !== 0) {
      throw new Error(response.message || t('clinic.loadError'))
    }
    const matched =
      (response.data || []).find((item: ClinicVisitRecord) => String(item.id) === recordId.value) ??
      null
    if (!matched) {
      throw new Error(t('clinic.noData'))
    }
    record.value = matched
    parentName.value = matched.parentName || ''
    parentContact.value =
      matched.parentContact || userStore.profile?.phone_number || userStore.profile?.phone || ''
    parentAgree.value =
      matched.parentAgree === 0 || matched.parentAgree === 1 ? matched.parentAgree : null
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('clinic.loadError')
  } finally {
    loading.value = false
  }
}

function handleAgreeChange(event: { detail: { value: string } }) {
  parentAgree.value = Number(event.detail.value)
}

function handleAgreeTermsChange(event: { detail: { value: string[] } }) {
  agreedToTerms.value = (event.detail.value ?? []).includes('agreed')
}

async function uploadSignatureRemote(): Promise<string> {
  const localPath = signaturePadRef.value?.getValueForSubmit() || signatureTempPath.value
  if (!localPath) {
    throw new Error(t('clinic.signatureRequired'))
  }
  if (/^https?:\/\//i.test(localPath)) {
    return localPath
  }
  const uploaded = await clinicApi.uploadReportImage.post(localPath)
  if (!uploaded) {
    throw new Error('upload failed')
  }
  return uploaded
}

function validateForm(): boolean {
  if (!parentName.value.trim()) {
    uni.showToast({
      title: `${t('clinic.pleaseEnterField', { field: t('clinic.parentName') })}`,
      icon: 'none'
    })
    return false
  }
  if (!parentContact.value.trim()) {
    uni.showToast({
      title: `${t('clinic.pleaseEnterField', { field: t('clinic.contactNumber') })}`,
      icon: 'none'
    })
    return false
  }
  if (parentAgree.value !== 0 && parentAgree.value !== 1) {
    uni.showToast({
      title: `${t('clinic.pleaseSelectField', { field: t('clinic.parentAgreeMedication') })}`,
      icon: 'none'
    })
    return false
  }
  if (!signaturePadRef.value?.isSigned() && !signatureTempPath.value) {
    uni.showToast({ title: t('clinic.signatureRequired'), icon: 'none' })
    return false
  }
  if (!agreedToTerms.value) {
    uni.showToast({ title: t('clinic.agreeRequired'), icon: 'none' })
    return false
  }
  return true
}

async function handleSubmit() {
  if (!validateForm() || submitting.value || !record.value) {
    return
  }

  const admissionNo = getAdmissionNo()
  if (!admissionNo) {
    return
  }

  submitting.value = true
  uni.showLoading({ title: '', mask: true })
  try {
    const signaturePath = await uploadSignatureRemote()
    const response = await clinicApi.visitRecord.sign.post({
      id: record.value.id,
      admissionNo,
      parentName: parentName.value.trim(),
      parentContact: parentContact.value.trim(),
      parentAgree: parentAgree.value as number,
      parentSignaturePath: signaturePath
    })
    if (response.code !== 0) {
      throw new Error(response.message || t('clinic.loadError'))
    }
    uni.showToast({ title: t('clinic.submitSuccess'), icon: 'none' })
    setTimeout(() => uni.navigateBack(), 500)
  } catch (submitError) {
    uni.showToast({
      title: submitError instanceof Error ? submitError.message : t('clinic.loadError'),
      icon: 'none'
    })
  } finally {
    submitting.value = false
    uni.hideLoading()
  }
}
</script>

<style scoped lang="scss">
.clinic-sign-detail-page {
  min-height: 100vh;
  padding-bottom: calc(140rpx + env(safe-area-inset-bottom));
  background: #f6f7fb;

  &__body {
    padding: 24rpx 32rpx;
  }

  &__card,
  &__signature-card {
    margin-bottom: 24rpx;
    padding: 30rpx 24rpx;
    background: #fff;
    border-radius: 12rpx;
  }

  &__row,
  &__field {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: 24rpx;

    &:last-child {
      margin-bottom: 0;
    }
  }

  &__label,
  &__field-label {
    flex-shrink: 0;
    margin-right: 20rpx;
    font-size: 30rpx;
    color: #666;
  }

  &__value,
  &__input {
    flex: 1;
    font-size: 30rpx;
    color: #000;
    text-align: right;
  }

  &__input {
    min-height: 44rpx;
  }

  &__agree-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16rpx;
  }

  &__radio-group {
    display: flex;
    gap: 24rpx;
  }

  &__radio-item {
    display: flex;
    align-items: center;
    gap: 8rpx;
    font-size: 28rpx;
    color: #333;
  }

  &__signature-card {
    :deep(.signature-pad) {
      margin-top: 20rpx;
    }
  }

  &__signature-image {
    display: block;
    width: 100%;
    margin-top: 24rpx;
  }

  &__agreement {
    padding: 0 8rpx;
  }

  &__agreement-item {
    display: flex;
    align-items: flex-start;
    gap: 16rpx;
  }

  &__agreement-text {
    flex: 1;
    font-size: 26rpx;
    line-height: 1.6;
    color: #666;
  }

  &__agreement-link {
    color: #2a3f54;
  }

  &__footer {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    padding: 24rpx 32rpx calc(24rpx + env(safe-area-inset-bottom));
    background: #fff;
    border-top: 1rpx solid #f3f4f6;
  }

  &__submit {
    width: 100%;
    height: 88rpx;
    margin: 0;
    padding: 0;
    font-size: 34rpx;
    line-height: 88rpx;
    color: #fff;
    background: #1a365d;
    border: none;
    border-radius: 16rpx;

    &::after {
      border: none;
    }

    &[disabled] {
      opacity: 0.6;
    }
  }
}
</style>
