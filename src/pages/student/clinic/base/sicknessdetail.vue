<template>
  <view class="clinic-proof-page">
    <page-nav-bar title-key="nav.clinicSicknessDetailTitle" variant="light" />

    <auth-gate>
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('clinic.loadError')"
        :description="error"
        @retry="loadAttachments" />

      <view v-else class="clinic-proof-page__body">
        <view
          v-if="proofItems.length === 0"
          class="clinic-proof-page__empty motion-pressable"
          @tap="openUploadDialog">
          <view class="clinic-proof-page__upload-icon" />
          <text class="clinic-proof-page__empty-title">{{ t('clinic.proofUpload') }}</text>
          <text class="clinic-proof-page__empty-tip">{{ t('clinic.proofSupport') }}</text>
        </view>

        <view v-else class="clinic-proof-page__list">
          <scroll-view
            v-for="(item, index) in proofItems"
            :key="`${item.attachType}-${item.id || index}`"
            class="clinic-proof-page__swipe"
            scroll-x
            :show-scrollbar="false"
            :enhanced="true">
            <view class="clinic-proof-page__row">
              <view class="clinic-proof-page__card">
                <view class="clinic-proof-page__card-info">
                  <text class="clinic-proof-page__card-title">
                    {{ item.title }}-{{ item.index }}
                  </text>
                  <text class="clinic-proof-page__card-date">
                    {{ t('clinic.proofUploadDate') }}：{{ item.date }}
                  </text>
                  <text
                    v-if="item.attachType === CLINIC_ATTACH_TYPE.DOCTOR && item.remark"
                    class="clinic-proof-page__card-remark">
                    {{ item.remark }}
                  </text>
                </view>
                <view
                  class="clinic-proof-page__view-btn motion-pressable"
                  @tap.stop="viewFile(item.attachUrl)">
                  {{ t('clinic.proofView') }}
                </view>
              </view>
              <view class="clinic-proof-page__delete motion-pressable" @tap.stop="deleteFile(item)">
                <app-icon icon="shanchu" color="#ff3b30" size="48rpx" />
              </view>
            </view>
          </scroll-view>

          <view class="clinic-proof-page__add motion-pressable" @tap="openUploadDialog">
            <view class="clinic-proof-page__add-icon" />
            <text>{{ t('clinic.proofUpload') }}</text>
          </view>
        </view>
      </view>
    </auth-gate>

    <view v-if="uploadDialogShow" class="clinic-proof-page__overlay" @tap="closeUploadDialog">
      <view class="clinic-proof-page__dialog" @tap.stop>
        <view class="clinic-proof-page__dialog-head">
          <text class="clinic-proof-page__dialog-title">{{ t('clinic.proofUploadFile') }}</text>
          <text class="clinic-proof-page__dialog-close" @tap="closeUploadDialog">×</text>
        </view>

        <text class="clinic-proof-page__dialog-label">{{ t('clinic.proofType') }}</text>
        <picker
          mode="selector"
          :range="proofTypeLabels"
          :value="proofTypeIndex"
          @change="handleProofTypeChange">
          <view class="clinic-proof-page__picker">
            <text>{{ proofTypeLabels[proofTypeIndex] }}</text>
            <app-icon
              icon="right-copy"
              color="#B8BDC7"
              size="32rpx"
              class="clinic-proof-page__arrow" />
          </view>
        </picker>

        <textarea
          v-if="uploadType === 'doctor'"
          v-model="dialogRemark"
          class="clinic-proof-page__remark"
          maxlength="300"
          :placeholder="t('clinic.proofRemarkPlaceholder')"
          placeholder-class="clinic-proof-page__placeholder" />

        <view class="clinic-proof-page__dialog-upload motion-pressable" @tap="chooseAndUploadFile">
          <view class="clinic-proof-page__upload-icon clinic-proof-page__upload-icon--dialog" />
          <text class="clinic-proof-page__dialog-upload-title">
            {{ t('clinic.proofClickUpload') }}
          </text>
          <text class="clinic-proof-page__empty-tip">{{ t('clinic.proofSupport') }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { clinicApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useStudentContext } from '@/composables/use-student-context'
import { CLINIC_ATTACH_TYPE, type ClinicMedicalAttachment } from '@/types/modules/clinic'
import { openRemoteFile } from '@/composables/use-remote-file'
import { onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

interface ProofDisplayItem extends ClinicMedicalAttachment {
  title: string
  index: number
  date: string
}

const { t } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const loading = ref(false)
const error = ref('')
const attachments = ref<ClinicMedicalAttachment[]>([])
const uploadDialogShow = ref(false)
const uploadType = ref<'vaccine' | 'health' | 'doctor'>('health')
const dialogRemark = ref('')
const uploading = ref(false)

const proofTypeOptions = computed(() => [
  {
    value: 'vaccine' as const,
    label: t('clinic.proofVaccine'),
    attachType: CLINIC_ATTACH_TYPE.VACCINE
  },
  {
    value: 'health' as const,
    label: t('clinic.proofHealthExam'),
    attachType: CLINIC_ATTACH_TYPE.HEALTH_EXAM
  },
  {
    value: 'doctor' as const,
    label: t('clinic.proofDoctor'),
    attachType: CLINIC_ATTACH_TYPE.DOCTOR
  }
])

const proofTypeLabels = computed(() => proofTypeOptions.value.map((item) => item.label))

const proofTypeIndex = computed(() => {
  const index = proofTypeOptions.value.findIndex((item) => item.value === uploadType.value)
  return index >= 0 ? index : 0
})

const proofItems = computed<ProofDisplayItem[]>(() => {
  const countMap: Record<number, number> = {}
  const titleMap: Record<number, string> = {
    [CLINIC_ATTACH_TYPE.VACCINE]: t('clinic.proofVaccine'),
    [CLINIC_ATTACH_TYPE.DOCTOR]: t('clinic.proofDoctor'),
    [CLINIC_ATTACH_TYPE.HEALTH_EXAM]: t('clinic.proofHealthExam')
  }

  return attachments.value
    .filter((item) => item.attachUrl && item.attachType && titleMap[item.attachType])
    .map((item) => {
      const type = item.attachType as number
      countMap[type] = (countMap[type] || 0) + 1
      return {
        ...item,
        title: titleMap[type],
        index: countMap[type],
        date: formatDate(item.createTime || item.updateTime)
      }
    })
})

function getAdmissionNo(): string {
  const student = currentStudent.value
  return student?.admission_no || student?.admissonNo || ''
}

function formatDate(value?: string): string {
  if (!value) {
    return todayText()
  }
  const str = String(value)
  return str.length >= 10 ? str.slice(0, 10) : str
}

function todayText(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

async function loadAttachments() {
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
    const response = await clinicApi.attachment.list.post(admissionNo)
    if (response.code !== 0) {
      throw new Error(response.message || t('clinic.loadError'))
    }
    attachments.value = (response.data || []).filter((item) => item.attachUrl)
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('clinic.loadError')
    attachments.value = []
  } finally {
    loading.value = false
  }
}

function openUploadDialog() {
  uploadType.value = 'health'
  dialogRemark.value = ''
  uploadDialogShow.value = true
}

function closeUploadDialog() {
  uploadDialogShow.value = false
}

function handleProofTypeChange(event: { detail: { value: string } }) {
  const index = Number(event.detail.value)
  const option = proofTypeOptions.value[index]
  if (option) {
    uploadType.value = option.value
  }
}

function getProofFileExtension(pathOrName: string): string {
  const base = pathOrName.toLowerCase().split('?')[0]
  const dotIndex = base.lastIndexOf('.')
  return dotIndex >= 0 ? base.slice(dotIndex + 1) : ''
}

function isAllowedProofFile(pathOrName: string): boolean {
  const extension = getProofFileExtension(pathOrName)
  return extension === 'pdf' || extension === 'png' || extension === 'jpg' || extension === 'jpeg'
}

function chooseProofImage(): Promise<string> {
  return new Promise((resolve) => {
    uni.chooseImage({
      count: 1,
      sourceType: ['album', 'camera'],
      success: (res) => resolve(res.tempFilePaths[0] || ''),
      fail: () => resolve('')
    })
  })
}

function chooseProofPdf(): Promise<string> {
  return new Promise((resolve) => {
    // #ifdef MP-WEIXIN
    uni.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['pdf'],
      success: (res) => {
        const file = res.tempFiles[0]
        if (!file?.path) {
          resolve('')
          return
        }
        if (!isAllowedProofFile(file.name || file.path)) {
          uni.showToast({ title: t('clinic.proofSupport'), icon: 'none' })
          resolve('')
          return
        }
        resolve(file.path)
      },
      fail: () => resolve('')
    })
    // #endif
    // #ifndef MP-WEIXIN
    resolve('')
    // #endif
  })
}

function chooseProofMedia(): Promise<string> {
  return new Promise((resolve) => {
    uni.showActionSheet({
      itemList: [t('clinic.proofPickImage'), t('clinic.proofPickPdf')],
      success: (res) => {
        const pick =
          res.tapIndex === 0
            ? chooseProofImage()
            : res.tapIndex === 1
              ? chooseProofPdf()
              : Promise.resolve('')
        void pick.then(resolve)
      },
      fail: () => resolve('')
    })
  })
}

async function chooseAndUploadFile() {
  if (uploading.value) {
    return
  }
  const filePath = await chooseProofMedia()
  if (!filePath) {
    return
  }

  const admissionNo = getAdmissionNo()
  const typeOption = proofTypeOptions.value[proofTypeIndex.value]
  if (!admissionNo || !typeOption) {
    return
  }

  uploading.value = true
  uni.showLoading({ title: '', mask: true })
  try {
    const url = await clinicApi.uploadProofFile.post(filePath)
    if (!url) {
      uni.showToast({ title: t('clinic.uploadFailed'), icon: 'none' })
      return
    }

    const payload: ClinicMedicalAttachment = {
      admissionNo,
      attachType: typeOption.attachType,
      attachUrl: url,
      remark: uploadType.value === 'doctor' ? dialogRemark.value.trim() : ''
    }

    const response = await clinicApi.attachment.upload.post(payload)
    if (response.code !== 0) {
      throw new Error(response.message || t('clinic.uploadFailed'))
    }

    attachments.value.push({
      ...payload,
      createTime: new Date().toISOString(),
      updateTime: new Date().toISOString()
    })
    closeUploadDialog()
    uni.showToast({ title: t('clinic.submitSuccess'), icon: 'none' })
  } catch (uploadError) {
    uni.showToast({
      title: uploadError instanceof Error ? uploadError.message : t('clinic.uploadFailed'),
      icon: 'none'
    })
  } finally {
    uploading.value = false
    uni.hideLoading()
  }
}

function viewFile(url?: string) {
  openRemoteFile(url, {
    loadingTitle: t('clinic.medicalOpeningPdf'),
    noFileMessage: t('clinic.proofNoFile'),
    downloadFailedMessage: t('clinic.proofDownloadFailed'),
    openFailedMessage: t('clinic.proofOpenFailed')
  })
}

function deleteFile(item: ClinicMedicalAttachment) {
  uni.showModal({
    title: t('clinic.confirmDelete'),
    success: async (res) => {
      if (!res.confirm) {
        return
      }
      uni.showLoading({ title: '', mask: true })
      try {
        const response = await clinicApi.attachment.delete.post(item)
        if (response.code !== 0) {
          throw new Error(response.message || t('clinic.loadError'))
        }
        attachments.value = attachments.value.filter(
          (row) => row.id !== item.id || row.attachUrl !== item.attachUrl
        )
        uni.showToast({ title: t('clinic.deleteSuccess'), icon: 'none' })
      } catch (deleteError) {
        uni.showToast({
          title: deleteError instanceof Error ? deleteError.message : t('clinic.loadError'),
          icon: 'none'
        })
      } finally {
        uni.hideLoading()
      }
    }
  })
}

onShow(() => {
  void loadAttachments()
})
</script>

<style scoped lang="scss">
.clinic-proof-page {
  min-height: 100vh;
  background: #f6f7fb;

  &__body {
    padding: 24rpx 32rpx 48rpx;
  }

  &__empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 340rpx;
    height: 340rpx;
    margin: 420rpx auto 0;
    background: #fff;
    border-radius: 28rpx;
    box-shadow: 0 4rpx 18rpx rgba(0, 0, 0, 0.06);
  }

  &__empty-title {
    margin-top: 22rpx;
    font-size: 30rpx;
    line-height: 42rpx;
    color: #d4ab85;
  }

  &__empty-tip {
    margin-top: 12rpx;
    font-size: 24rpx;
    color: #999;
  }

  &__upload-icon {
    position: relative;
    width: 96rpx;
    height: 92rpx;

    &::before {
      content: '';
      position: absolute;
      left: 28rpx;
      top: 0;
      width: 42rpx;
      height: 64rpx;
      background: #d4ab84;
      clip-path: polygon(50% 0, 100% 42%, 72% 42%, 72% 100%, 28% 100%, 28% 42%, 0 42%);
    }

    &::after {
      content: '';
      position: absolute;
      left: 0;
      bottom: 0;
      width: 96rpx;
      height: 10rpx;
      background: #d4ab84;
    }

    &--dialog {
      width: 80rpx;
      height: 76rpx;
      margin-bottom: 20rpx;

      &::before {
        left: 23rpx;
        width: 34rpx;
        height: 52rpx;
      }

      &::after {
        width: 80rpx;
        height: 8rpx;
      }
    }
  }

  &__add-icon {
    position: relative;
    width: 24rpx;
    height: 24rpx;

    &::before {
      content: '';
      position: absolute;
      left: 7rpx;
      top: 0;
      width: 12rpx;
      height: 18rpx;
      background: #d4ab84;
      clip-path: polygon(50% 0, 100% 42%, 72% 42%, 72% 100%, 28% 100%, 28% 42%, 0 42%);
    }

    &::after {
      content: '';
      position: absolute;
      left: 0;
      bottom: 0;
      width: 24rpx;
      height: 4rpx;
      background: #d4ab84;
    }
  }

  &__swipe {
    width: 100%;
    margin-bottom: 24rpx;
    white-space: nowrap;
  }

  &__row {
    display: inline-flex;
    flex-direction: row;
    align-items: center;
    width: calc(100% + 78rpx);
  }

  &__card {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: space-between;
    width: calc(100% - 78rpx);
    min-height: 156rpx;
    padding: 32rpx 40rpx;
    background: #fff;
    border-radius: 18rpx;
    box-shadow: 0 4rpx 14rpx rgba(0, 0, 0, 0.04);
    box-sizing: border-box;
  }

  &__card-info {
    flex: 1;
    min-width: 0;
    padding-right: 16rpx;
  }

  &__card-title {
    display: block;
    font-size: 32rpx;
    line-height: 44rpx;
    font-weight: 600;
    color: #1f1f1f;
  }

  &__card-date,
  &__card-remark {
    display: block;
    margin-top: 12rpx;
    font-size: 28rpx;
    line-height: 38rpx;
    color: #999;
  }

  &__card-remark {
    max-width: 430rpx;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__view-btn {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 128rpx;
    height: 64rpx;
    font-size: 26rpx;
    color: #fff;
    background: #2c3e50;
    border-radius: 32rpx;
  }

  &__delete {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 78rpx;
    height: 156rpx;
  }

  &__add {
    display: flex;
    gap: 12rpx;
    align-items: center;
    justify-content: center;
    height: 84rpx;
    font-size: 28rpx;
    color: #d4ab85;
    background: #fff;
    border-radius: 18rpx;
    box-shadow: 0 4rpx 14rpx rgba(0, 0, 0, 0.04);
  }

  &__overlay {
    position: fixed;
    inset: 0;
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 48rpx;
    background: rgba(0, 0, 0, 0.45);
  }

  &__dialog {
    width: 100%;
    max-width: 100%;
    padding: 32rpx;
    background: #fff;
    border-radius: 24rpx;
    box-sizing: border-box;
  }

  &__dialog-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 24rpx;
  }

  &__dialog-title {
    font-size: 32rpx;
    font-weight: 600;
    color: #1f1f1f;
  }

  &__dialog-close {
    font-size: 40rpx;
    line-height: 1;
    color: #666;
  }

  &__dialog-label {
    display: block;
    margin-bottom: 12rpx;
    font-size: 26rpx;
    color: #666;
  }

  &__picker {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    max-width: 100%;
    padding: 24rpx 28rpx;
    margin-bottom: 24rpx;
    background: #f6f7fb;
    border-radius: 16rpx;
    box-sizing: border-box;
  }

  &__arrow {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
  }

  &__remark {
    width: 100%;
    max-width: 100%;
    min-height: 160rpx;
    padding: 20rpx;
    margin-bottom: 24rpx;
    font-size: 28rpx;
    background: #f6f7fb;
    border-radius: 16rpx;
    box-sizing: border-box;
  }

  &__placeholder {
    color: #999;
  }

  &__dialog-upload {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 100%;
    max-width: 100%;
    height: 270rpx;
    margin-top: 36rpx;
    background: #fffaf5;
    border: 2rpx dashed #d4ab85;
    border-radius: 18rpx;
    box-sizing: border-box;
  }

  &__dialog-upload-title {
    margin-top: 20rpx;
    font-size: 30rpx;
    line-height: 42rpx;
    color: #d4ab85;
  }
}
</style>
