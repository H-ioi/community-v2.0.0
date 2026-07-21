<template>
  <view
    v-if="active && items.length > 0"
    class="home-notice motion-enter-slide-down"
    :class="{ 'motion-enter-active': enterActive }"
    @tap="emit('tap')">
    <view class="home-notice__inner">
      <text class="home-notice__label">{{ t('home.noticeLabel') }}</text>
      <view class="home-notice__content">
        <swiper
          v-if="items.length > 1"
          class="home-notice__swiper"
          vertical
          circular
          autoplay
          :interval="3000"
          :duration="500">
          <swiper-item v-for="(item, index) in items" :key="`${index}-${item}`">
            <view class="home-notice__slide">
              <text class="home-notice__text">{{ item }}</text>
            </view>
          </swiper-item>
        </swiper>
        <text v-else class="home-notice__text">{{ items[0] }}</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps<{
  active: boolean
  items: string[]
}>()

const emit = defineEmits<{
  tap: []
}>()

const { t } = useI18n()
const enterActive = ref(false)

watch(
  () => props.active && props.items.length > 0,
  (show) => {
    if (show) {
      enterActive.value = false
      void nextTick(() => {
        enterActive.value = true
      })
      return
    }
    enterActive.value = false
  },
  { immediate: true }
)
</script>

<style scoped lang="scss">
.home-notice {
  padding: 20rpx 0;
  background: #2a3f54;

  &__inner {
    display: flex;
    align-items: center;
    height: 60rpx;
    margin: 0 30rpx;
    overflow: hidden;
    background: #edf5fd;
    border-radius: 10rpx;
  }

  &__label {
    flex-shrink: 0;
    width: 124rpx;
    font-size: 28rpx;
    font-weight: 600;
    line-height: 60rpx;
    color: #555;
    text-align: center;
    border-right: 1rpx solid #cfcfcf;
  }

  &__content {
    flex: 1;
    min-width: 0;
    height: 60rpx;
    padding: 0 20rpx;
  }

  &__swiper {
    height: 60rpx;
  }

  &__slide {
    display: flex;
    align-items: center;
    height: 60rpx;
  }

  &__text {
    display: block;
    width: 100%;
    overflow: hidden;
    font-size: 28rpx;
    line-height: 60rpx;
    color: #2a3f54;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
