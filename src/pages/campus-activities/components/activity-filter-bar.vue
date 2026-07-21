<template>
  <view class="activity-filter">
    <view class="activity-filter__tabs">
      <view
        v-for="group in groups"
        :key="group.key"
        class="activity-filter__tab"
        :class="{ 'activity-filter__tab--on': isActive(group.key) }"
        @tap="emit('toggle', group.key)">
        <text>{{ t(group.titleKey) }}</text>
        <view
          class="activity-filter__arrow"
          :class="{ 'activity-filter__arrow--open': activeKey === group.key }" />
      </view>
    </view>

    <view
      v-if="activeGroup"
      class="activity-filter__panel motion-panel-down"
      :class="{ 'motion-overlay-active': panelActive }">
      <view class="activity-filter__options">
        <view
          v-for="option in activeGroup.options"
          :key="`${activeGroup.key}-${option.id}`"
          class="activity-filter__option-wrap"
          :style="{ width: columnWidth(activeGroup.col) }">
          <view
            class="activity-filter__option motion-chip"
            :class="{
              'activity-filter__option--selected': isSelected(activeGroup.key, option.id)
            }"
            @tap="
              emit(
                'toggle-option',
                activeGroup.key,
                option.id,
                // 校区、状态支持多选；时间、价格单选
                activeGroup.key === 'campus' || activeGroup.key === 'state'
              )
            ">
            <text class="activity-filter__option-text">{{ option.name }}</text>
          </view>
        </view>
      </view>
      <view class="activity-filter__actions">
        <view class="activity-filter__action-col activity-filter__action-col--reset">
          <view class="activity-filter__reset motion-pressable" @tap="emit('reset')">
            {{ t('activity.filterReset') }}
          </view>
        </view>
        <view class="activity-filter__action-col activity-filter__action-col--apply">
          <view class="activity-filter__apply motion-pressable" @tap="emit('apply')">
            {{ t('activity.filterApply') }}
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import type { ActivityFilterGroup, ActivityFilterState } from '@/types/modules/activity'
import { nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps<{
  groups: ActivityFilterGroup[]
  activeKey: keyof ActivityFilterState | ''
  activeGroup?: ActivityFilterGroup
  isActive: (key: keyof ActivityFilterState) => boolean
  isSelected: (key: keyof ActivityFilterState, optionId: string | number) => boolean
}>()

const panelActive = ref(false)

watch(
  () => props.activeGroup,
  (group) => {
    if (group) {
      panelActive.value = false
      void nextTick(() => {
        panelActive.value = true
      })
      return
    }
    panelActive.value = false
  },
  { immediate: true }
)

const emit = defineEmits<{
  toggle: [key: keyof ActivityFilterState]
  'toggle-option': [key: keyof ActivityFilterState, optionId: string | number, multiple: boolean]
  reset: []
  apply: []
}>()

const { t } = useI18n()

function columnWidth(col: ActivityFilterGroup['col']) {
  if (col === 2) {
    return '50%'
  }
  if (col === 4) {
    return '25%'
  }
  return '33.33%'
}
</script>

<style scoped lang="scss">
/* 旧 SearchTap 写 px，Taro 会按 750 设计稿转 rpx；uni-app 须直接用 rpx，数值与旧 px 一致 */
.activity-filter {
  position: relative;
  z-index: 999;
  flex-shrink: 0;
  padding: 20rpx 0;
  background: #f5f7fb;

  &__tabs {
    display: flex;
    align-items: center;
  }

  &__tab {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    font-size: 26rpx;
    color: #4a4a4a;
    white-space: nowrap;

    &--on {
      font-weight: 500;
      color: #1f1f1f;
    }
  }

  &__arrow {
    display: inline-block;
    flex-shrink: 0;
    width: 0;
    height: 0;
    margin-left: 12rpx;
    border-top: 7rpx solid transparent;
    border-bottom: 7rpx solid transparent;
    border-left: 10rpx solid #4a4a4a;
    transform: rotate(90deg);
    transition: transform 0.3s ease-out;

    &--open {
      transform: rotate(-90deg);
    }
  }

  &__panel {
    position: absolute;
    top: 100%;
    right: 0;
    left: 0;
    z-index: 999;
    box-sizing: border-box;
    padding: 20rpx 10rpx;
    margin-top: 20rpx;
    background: #fff;
    border-radius: 0 0 20rpx 20rpx;
  }

  &__options {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
  }

  &__option-wrap {
    box-sizing: border-box;
  }

  &__option {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 92%;
    height: 86rpx;
    padding: 10rpx;
    margin: 10rpx;
    font-size: 26rpx;
    color: #000;
    background: #f5f7fb;
    border: 1rpx solid transparent;
    border-radius: 6rpx;

    &--selected {
      color: #cb996b;
      background: rgb(212 171 133 / 17%);
      border-color: #cb996b;
    }
  }

  &__option-text {
    display: -webkit-box;
    overflow: hidden;
    line-height: 32rpx;
    text-align: center;
    text-overflow: ellipsis;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  &__actions {
    display: flex;
    align-items: center;
    margin-top: 20rpx;
  }

  &__action-col {
    display: flex;
    justify-content: center;

    &--reset {
      flex: 0 0 33.33%;
    }

    &--apply {
      flex: 0 0 66.67%;
    }
  }

  &__reset {
    box-sizing: border-box;
    width: 90%;
    padding: 20rpx 0;
    font-size: 26rpx;
    font-weight: 400;
    color: #666;
    text-align: center;
    background: #fff;
    border: 1rpx solid #666;
    border-radius: 10rpx;
  }

  &__apply {
    box-sizing: border-box;
    width: 95%;
    padding: 20rpx 0;
    font-size: 28rpx;
    color: #fff;
    text-align: center;
    background: #2a3f54;
    border: 1rpx solid #2a3f54;
    border-radius: 10rpx;
  }
}
</style>
