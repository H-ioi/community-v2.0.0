<template>
  <view class="grading-scale-page">
    <page-nav-bar title-key="nav.gradeGradingScaleTitle" variant="light" />

    <auth-gate>
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('grade.loadError')"
        :description="error"
        @retry="loadGradingScale" />

      <view v-else-if="scaleItems.length > 0" class="grading-scale-page__list">
        <view
          v-for="(item, index) in scaleItems"
          :key="`${item.letter}-${index}`"
          class="grading-scale-page__row">
          <text class="grading-scale-page__cell grading-scale-page__cell--letter">
            {{ item.letter }}
          </text>
          <text class="grading-scale-page__cell grading-scale-page__cell--score">
            {{ item.score }}
          </text>
          <text class="grading-scale-page__cell grading-scale-page__cell--desc">
            {{ t(item.descriptionKey) }}
          </text>
          <text class="grading-scale-page__cell grading-scale-page__cell--level">
            {{ item.level }}
          </text>
        </view>
      </view>

      <empty-state v-else :title="t('grade.noGradingScale')" />
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { GRADING_SCALE_ITEMS, type GradingScaleItem } from '@/types/modules/grade'
import { onShow } from '@dcloudio/uni-app'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const loading = ref(false)
const error = ref('')
const scaleItems = ref<GradingScaleItem[]>([])

function loadGradingScale() {
  loading.value = true
  error.value = ''

  try {
    scaleItems.value = GRADING_SCALE_ITEMS
  } catch {
    error.value = t('grade.loadError')
    scaleItems.value = []
  } finally {
    loading.value = false
  }
}

onShow(() => {
  if (scaleItems.value.length === 0) {
    loadGradingScale()
  }
})
</script>

<style scoped lang="scss">
.grading-scale-page {
  min-height: 100vh;
  background: #fff;

  &__list {
    padding: 0 60rpx 60rpx;
  }

  &__row {
    display: flex;
    align-items: center;
    padding: 20rpx 0;
    font-size: 30rpx;
    line-height: 42rpx;
    color: #333;
  }

  &__cell {
    &--letter {
      width: 25%;
      text-align: left;
    }

    &--score {
      width: 35%;
      text-align: left;
    }

    &--desc {
      width: 35%;
      text-align: left;
    }

    &--level {
      flex: 1;
      text-align: right;
    }
  }
}
</style>
