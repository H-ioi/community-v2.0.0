<template>
  <view class="school-bus-readonly-page">
    <page-nav-bar title-key="nav.schoolBusReadonlyTitle" variant="dark" />

    <auth-gate>
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('schoolBus.readonlyUnavailableTitle')"
        :description="error"
        @retry="goBack" />

      <view v-else class="school-bus-readonly-page__body">
        <empty-state
          :title="t('schoolBus.readonlyUnavailableTitle')"
          :description="t('schoolBus.readonlyUnavailableDesc')"
          :action-text="t('schoolBus.backToSchoolBus')"
          @action="goBack" />
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { authNavigateBack } from '@/utils/auth-router'
import { onLoad } from '@dcloudio/uni-app'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const loading = ref(true)
const error = ref('')
const bookingId = ref('')

function goBack() {
  authNavigateBack()
}

onLoad((options) => {
  bookingId.value = String(options?.bookingId || '')
  loading.value = false
  if (!bookingId.value) {
    error.value = t('schoolBus.readonlyUnavailableDesc')
  }
})
</script>

<style scoped lang="scss">
.school-bus-readonly-page {
  min-height: 100vh;
  background: #f6f7fb;

  &__body {
    padding-top: 80rpx;
  }
}
</style>
