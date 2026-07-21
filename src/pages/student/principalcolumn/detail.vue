<template>
  <view class="principal-column-detail-page">
    <page-nav-bar title-key="nav.principalColumnDetailTitle" variant="dark" />

    <auth-gate>
      <page-skeleton v-if="loading && !detail" />

      <error-state
        v-else-if="error && !detail"
        :title="t('school.loadError')"
        :description="error"
        @retry="loadDetail" />

      <scroll-view
        v-else-if="detail"
        class="principal-column-detail-page__scroll"
        scroll-y
        :class="pageEnterClass"
        :show-scrollbar="false">
        <view class="principal-column-detail-page__body">
          <text class="principal-column-detail-page__title">{{ detail.title }}</text>
          <rich-text
            v-if="isHtmlContent"
            class="principal-column-detail-page__content"
            :nodes="sanitizedContent" />
          <text
            v-else
            class="principal-column-detail-page__content principal-column-detail-page__content--plain">
            {{ detail.content }}
          </text>
        </view>
      </scroll-view>

      <empty-state v-else :title="t('school.noData')" />
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { principalColumnApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { usePageEnter } from '@/composables/use-page-enter'
import { useStudentContext } from '@/composables/use-student-context'
import type { PrincipalColumnItem } from '@/types/modules/principal-column'
import { sanitizeHtml } from '@/utils/sanitize-html'
import { onLoad } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const PRINCIPAL_COLUMN_SEARCH_TYPE = 4
const HTML_CONTENT_PATTERN = /<[a-z][\s\S]*>/i

const { t } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const momentId = ref('')
const loading = ref(false)
const error = ref('')
const detail = ref<PrincipalColumnItem | null>(null)

const contentReady = computed(() => !loading.value && !!detail.value)
const { pageEnterClass } = usePageEnter('slide-right', contentReady)
const isHtmlContent = computed(() => HTML_CONTENT_PATTERN.test(detail.value?.content ?? ''))
const sanitizedContent = computed(() => sanitizeHtml(detail.value?.content ?? ''))

function getAdmissionNo(): string {
  const student = currentStudent.value
  return String(student?.admission_no || student?.admissonNo || '')
}

async function loadDetail() {
  if (!momentId.value) {
    return
  }
  const admissionNo = getAdmissionNo()
  if (!admissionNo) {
    detail.value = null
    return
  }

  loading.value = true
  error.value = ''
  try {
    await fetchStudents()
    const response = await principalColumnApi.briefList.get({
      admission_no: admissionNo,
      search_type: PRINCIPAL_COLUMN_SEARCH_TYPE
    })
    if (response.code !== 0) {
      throw new Error(response.message || t('school.loadError'))
    }
    const item = (response.data || []).find((row) => String(row.id) === momentId.value) ?? null
    if (!item) {
      throw new Error(t('school.principalColumnNotFound'))
    }
    detail.value = item
  } catch (loadError) {
    detail.value = null
    error.value = loadError instanceof Error ? loadError.message : t('school.loadError')
  } finally {
    loading.value = false
  }
}

onLoad((query) => {
  momentId.value = typeof query?.id === 'string' ? query.id : ''
  void loadDetail()
})
</script>

<style scoped lang="scss">
.principal-column-detail-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #fcfcfc;

  &__scroll {
    flex: 1;
    height: 0;
  }

  &__body {
    padding: 20rpx 30rpx 40rpx;
  }

  &__title {
    display: block;
    margin-bottom: 30rpx;
    font-size: 28rpx;
    font-weight: 600;
    line-height: 40rpx;
    color: #000;
    text-align: center;
  }

  &__content {
    display: block;
    font-size: 24rpx;
    line-height: 50rpx;
    color: #7f7f7f;

    &--plain {
      text-indent: 2em;
      white-space: pre-wrap;
    }
  }
}
</style>
