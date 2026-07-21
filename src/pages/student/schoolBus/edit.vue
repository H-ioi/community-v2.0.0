<template>
  <view class="school-bus-edit-page">
    <page-nav-bar title-key="nav.schoolBusEditTitle" variant="dark" />

    <auth-gate>
      <view class="school-bus-edit-page__body">
        <registration-form
          v-if="orderId"
          form-type="edit"
          :order-id="orderId"
          :section-id="sectionId"
          :school-id="schoolId" />
        <empty-state v-else :title="t('schoolBus.noOrder')" />
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import { onLoad } from '@dcloudio/uni-app'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import RegistrationForm from './components/registration-form.vue'

const { t } = useI18n()

const orderId = ref('')
const sectionId = ref('')
const schoolId = ref('')

onLoad((options) => {
  orderId.value = String(options?.orderId || '')
  sectionId.value = String(options?.sectionId || '')
  schoolId.value = String(options?.schoolId || '')
})
</script>

<style scoped lang="scss">
.school-bus-edit-page {
  min-height: 100vh;
  background: #f6f7fb;

  &__body {
    height: calc(100vh - var(--page-nav-bar-height, 88px));
  }
}
</style>
