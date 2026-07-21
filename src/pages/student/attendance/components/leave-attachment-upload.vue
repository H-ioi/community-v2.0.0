<template>
  <view class="leave-attachment-upload">
    <text class="leave-attachment-upload__label">{{ t('attendance.attachments') }}</text>
    <view class="leave-attachment-upload__list">
      <view v-for="(file, index) in fileList" :key="file" class="leave-attachment-upload__item">
        <image class="leave-attachment-upload__image" :src="file" mode="aspectFill" />
        <view class="leave-attachment-upload__remove" @tap="emit('remove', index)">×</view>
      </view>
      <view
        v-if="fileList.length < 3"
        class="leave-attachment-upload__add motion-pressable"
        @tap="emit('choose')">
        <text class="leave-attachment-upload__add-icon">+</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'

defineProps<{
  fileList: string[]
}>()

const emit = defineEmits<{
  choose: []
  remove: [index: number]
}>()

const { t } = useI18n()
</script>

<style scoped lang="scss">
.leave-attachment-upload {
  padding: 24rpx 32rpx;
  border-bottom: 1rpx solid #eee;

  &__label {
    display: block;
    margin-bottom: 24rpx;
    font-size: 30rpx;
    line-height: 42rpx;
    color: #333;
  }

  &__list {
    display: flex;
    flex-wrap: wrap;
    gap: 16rpx;
  }

  &__item {
    position: relative;
    width: 160rpx;
    height: 160rpx;
  }

  &__image {
    width: 100%;
    height: 100%;
    border-radius: 16rpx;
  }

  &__remove {
    position: absolute;
    top: -8rpx;
    right: -8rpx;
    width: 40rpx;
    height: 40rpx;
    font-size: 28rpx;
    line-height: 40rpx;
    color: #fff;
    text-align: center;
    background: rgba(0, 0, 0, 0.55);
    border-radius: 50%;
  }

  &__add {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 160rpx;
    height: 160rpx;
    background: #f8f9fa;
    border: 1rpx dashed #d1d5db;
    border-radius: 16rpx;
  }

  &__add-icon {
    font-size: 56rpx;
    line-height: 1;
    color: #999;
  }
}
</style>
