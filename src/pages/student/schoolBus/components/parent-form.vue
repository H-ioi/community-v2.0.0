<template>
  <view class="school-bus-parent-form" :class="{ 'school-bus-parent-form--embedded': embedded }">
    <view v-if="!embedded" class="school-bus-parent-form__head">
      <text class="school-bus-parent-form__title">{{ t('schoolBus.pickupGuardian') }}</text>
      <view class="school-bus-parent-form__actions">
        <text
          v-if="index === 0"
          class="school-bus-parent-form__action motion-pressable"
          @tap="emit('add')">
          + {{ t('schoolBus.add') }}
        </text>
        <text
          v-if="index > 0"
          class="school-bus-parent-form__action school-bus-parent-form__action--danger motion-pressable"
          @tap="emit('remove')">
          {{ t('schoolBus.delete') }}
        </text>
      </view>
    </view>

    <view v-if="embedded && index > 0" class="school-bus-parent-form__divider">
      <text
        class="school-bus-parent-form__action school-bus-parent-form__action--danger motion-pressable"
        @tap="emit('remove')">
        {{ t('schoolBus.delete') }}
      </text>
    </view>

    <view class="school-bus-parent-form__field">
      <text class="school-bus-parent-form__label">{{ t('schoolBus.relationship') }}</text>
      <input
        class="school-bus-parent-form__input"
        :value="item.pickupRelationships || ''"
        :placeholder="t('schoolBus.pleaseEnter')"
        @input="onRelationshipInput" />
    </view>

    <view class="school-bus-parent-form__field">
      <text class="school-bus-parent-form__label">{{ t('schoolBus.contactNumber') }}</text>
      <input
        class="school-bus-parent-form__input"
        type="number"
        :value="item.pickupPhone || ''"
        :placeholder="t('schoolBus.pleaseEnter')"
        @input="onPhoneInput" />
    </view>
    <view class="school-bus-parent-form__field school-bus-parent-form__field--photo">
      <text class="school-bus-parent-form__label">{{ t('schoolBus.photo') }}</text>
      <view class="school-bus-parent-form__photo-box">
        <view v-if="item.pickupImageUrl" class="school-bus-parent-form__preview-wrap">
          <image
            class="school-bus-parent-form__preview motion-pressable"
            :src="item.pickupImageUrl"
            mode="aspectFill"
            @tap="choosePhoto" />
          <view class="school-bus-parent-form__photo-del motion-pressable" @tap.stop="clearPhoto">
            ×
          </view>
        </view>
        <view v-else class="school-bus-parent-form__upload motion-pressable" @tap="choosePhoto">
          <text class="school-bus-parent-form__upload-icon">+</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { schoolBusApi } from '@/api'
import type { SchoolBusOrderParentInfo } from '@/types/modules/school-bus'
import { useI18n } from 'vue-i18n'

const MAX_PHOTO_SIZE = 10 * 1024 * 1024

withDefaults(
  defineProps<{
    item: SchoolBusOrderParentInfo
    index: number
    embedded?: boolean
  }>(),
  {
    embedded: false
  }
)

const emit = defineEmits<{
  update: [field: keyof SchoolBusOrderParentInfo, value: string]
  add: []
  remove: []
}>()

const { t } = useI18n()

const onRelationshipInput = (event: InputEvent) => {
  const detail = (event as unknown as { detail?: { value?: string } }).detail
  emit('update', 'pickupRelationships', detail?.value ?? '')
}

const onPhoneInput = (event: InputEvent) => {
  const detail = (event as unknown as { detail?: { value?: string } }).detail
  emit('update', 'pickupPhone', detail?.value ?? '')
}

const clearPhoto = () => {
  emit('update', 'pickupImageUrl', '')
}

const choosePhoto = async () => {
  try {
    const choose = await uni.chooseImage({
      count: 1,
      sizeType: ['original', 'compressed'],
      sourceType: ['album', 'camera']
    })
    const tempPath = choose.tempFilePaths?.[0]
    if (!tempPath) {
      return
    }
    const rawFiles = choose.tempFiles as unknown
    let fileSize = 0
    if (Array.isArray(rawFiles)) {
      fileSize = Number((rawFiles[0] as { size?: number } | undefined)?.size || 0)
    } else if (rawFiles && typeof rawFiles === 'object') {
      fileSize = Number((rawFiles as { size?: number }).size || 0)
    }
    if (fileSize > MAX_PHOTO_SIZE) {
      uni.showToast({ title: t('schoolBus.uploadOverSize'), icon: 'none' })
      return
    }
    uni.showLoading({ title: '...' })
    const url = await schoolBusApi.uploadFile.post(tempPath, 'school_bus_parent')
    uni.hideLoading()
    if (!url) {
      uni.showToast({ title: t('schoolBus.uploadFailed'), icon: 'none' })
      return
    }
    emit('update', 'pickupImageUrl', url)
  } catch {
    uni.hideLoading()
  }
}
</script>

<style scoped lang="scss">
.school-bus-parent-form {
  padding: 24rpx 0 8rpx;
  margin-bottom: 20rpx;
  background: #fff;
  border-radius: 16rpx;

  &--embedded {
    padding: 0;
    margin-bottom: 0;
    background: transparent;
    border-radius: 0;

    &:not(:first-child) {
      margin-top: 32rpx;
      padding-top: 32rpx;
      border-top: 1rpx solid #f9fafb;
    }
  }

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16rpx;
    padding: 0;
  }

  &__title {
    padding: 0 30rpx;
    font-size: 30rpx;
    font-weight: 600;
    color: #333;
    line-height: 42rpx;
  }

  &__actions {
    display: flex;
    gap: 20rpx;
    padding-right: 30rpx;
  }

  &__divider {
    display: flex;
    justify-content: flex-end;
    margin-bottom: 24rpx;
  }

  &__action {
    font-size: 28rpx;
    font-weight: 500;
    color: #d3ac85;

    &--danger {
      color: #ff4d4f;
    }
  }

  &__field {
    display: flex;
    align-items: center;
    min-height: 40rpx;
    margin-bottom: 32rpx;
  }
  &__field--photo {
    align-items: flex-start;
    justify-content: space-between;
    .school-bus-parent-form__photo-box {
      width: auto;
    }
  }

  &__photo-row {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 24rpx;
  }

  &__label {
    flex-shrink: 0;
    margin-right: 16rpx;
    font-size: 28rpx;
    color: #9ca3af;
    line-height: 40rpx;

    &--block {
      display: block;
      margin-right: 0;
    }
  }

  &__input {
    flex: 1;
    font-size: 28rpx;
    font-weight: 500;
    color: #1f2937;
    text-align: right;
    line-height: 40rpx;
  }

  &__photo-box {
    width: 100%;
  }

  &__upload,
  &__preview-wrap,
  &__preview {
    width: 192rpx;
    height: 192rpx;
    border-radius: 24rpx;
  }

  &__upload {
    display: flex;
    align-items: center;
    justify-content: center;
    background: #f9fafb;
    border: 2rpx dashed #e5e7eb;
    box-sizing: border-box;
  }

  &__upload-icon {
    font-size: 48rpx;
    line-height: 1;
    color: #d1d5db;
  }

  &__preview-wrap {
    position: relative;
  }

  &__photo-del {
    position: absolute;
    top: 0;
    right: 0;
    width: 36rpx;
    height: 36rpx;
    font-size: 28rpx;
    line-height: 32rpx;
    color: #fff;
    text-align: center;
    background: rgba(0, 0, 0, 0.55);
    border-radius: 0 24rpx 0 8rpx;
  }
}
</style>
