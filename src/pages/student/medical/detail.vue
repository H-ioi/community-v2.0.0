<template>
  <view class="medical-detail-page">
    <page-nav-bar title-key="nav.medicalDetailTitle" variant="dark" />

    <auth-gate>
      <page-skeleton v-if="loading && !detail" />

      <error-state
        v-else-if="error && !detail"
        :title="t('clinic.loadError')"
        :description="error"
        @retry="loadDetail" />

      <page-skeleton v-else-if="detail && openingDocument" />

      <scroll-view
        v-else-if="detail"
        class="medical-detail-page__scroll"
        scroll-y
        :class="pageEnterClass"
        :show-scrollbar="false">
        <view class="medical-detail-page__body">
          <text class="medical-detail-page__title">{{ detailTitle }}</text>
          <rich-text
            v-if="isHtmlContent"
            class="medical-detail-page__content"
            :nodes="detailContent" />
          <text v-else class="medical-detail-page__content medical-detail-page__content--plain">
            {{ detailContent }}
          </text>
        </view>
      </scroll-view>

      <empty-state v-else :title="t('clinic.noData')" />
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { medicalApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { usePageEnter } from '@/composables/use-page-enter'
import { useStudentContext } from '@/composables/use-student-context'
import { CLINIC_REGULATION_TYPE } from '@/types/modules/clinic'
import type { MedicalRegulationItem } from '@/types/modules/medical'
import type { StudentItem } from '@/types/modules/user'
import { sanitizeHtml } from '@/utils/sanitize-html'
import { openRemoteFile } from '@/composables/use-remote-file'
import { pickRegulationDocumentUrl } from '@/utils/modules/media'
import { onLoad } from '@dcloudio/uni-app'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

const HTML_CONTENT_PATTERN = /<[a-z][\s\S]*>/i
const DETAIL_CACHE_KEY = 'CLINIC_MEDICAL_DETAIL_ITEM'

const { t, locale } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const regulationId = ref('')
const regulationType = ref<number>(CLINIC_REGULATION_TYPE.RULES)
const loading = ref(false)
const error = ref('')
const detail = ref<MedicalRegulationItem | null>(null)
const documentOpenAttempted = ref(false)
const openingDocument = ref(false)

const contentReady = computed(() => !loading.value && !!detail.value && !openingDocument.value)
const { pageEnterClass } = usePageEnter('slide-right', contentReady)

/** 对齐旧 medical/detail：纯文本页，无 web-view */
const detailTitle = computed(() => {
  const item = detail.value
  if (!item) {
    return ''
  }
  if (locale.value === 'zh-CN') {
    return item.cn_filename || item.en_filename || item.cnTitle || item.enTitle || ''
  }
  return item.en_filename || item.cn_filename || item.enTitle || item.cnTitle || ''
})

const detailContent = computed(() => {
  const item = detail.value
  if (!item) {
    return ''
  }
  const raw =
    locale.value === 'zh-CN'
      ? item.cn_filedesc || item.en_filedesc || item.cnIntro || item.enIntro || ''
      : item.en_filedesc || item.cn_filedesc || item.enIntro || item.cnIntro || ''
  return sanitizeHtml(raw)
})

const isHtmlContent = computed(() => HTML_CONTENT_PATTERN.test(detailContent.value))

function resolveExternId(student: StudentItem | null): string {
  if (!student) {
    return ''
  }
  return String(student.school?.extern_id || student.school?.externId || '')
}

function readCachedItem(id: string): MedicalRegulationItem | null {
  try {
    const cached = uni.getStorageSync(DETAIL_CACHE_KEY) as MedicalRegulationItem | string | null
    const item = typeof cached === 'string' ? (JSON.parse(cached) as MedicalRegulationItem) : cached
    if (!item || typeof item !== 'object') {
      return null
    }
    if (id && item.id != null && String(item.id) !== id) {
      return null
    }
    return item
  } catch {
    return null
  }
}

async function loadDetail() {
  if (!regulationId.value && !detail.value) {
    error.value = t('clinic.medicalNotFound')
    return
  }

  const cached = readCachedItem(regulationId.value)
  if (cached && !detail.value) {
    detail.value = cached
  }

  const externId = resolveExternId(currentStudent.value)
  if (!externId) {
    if (!detail.value) {
      detail.value = null
    }
    return
  }

  loading.value = !detail.value
  error.value = ''
  try {
    await fetchStudents()
    const response = await medicalApi.regulationList.get({
      externId,
      type: regulationType.value
    })
    if (response.code !== 0) {
      throw new Error(response.message || t('clinic.loadError'))
    }
    const item = (response.data || []).find((row) => String(row.id) === regulationId.value) ?? null
    if (!item) {
      if (detail.value) {
        return
      }
      throw new Error(t('clinic.medicalNotFound'))
    }
    detail.value = item
  } catch (loadError) {
    if (!detail.value) {
      detail.value = null
      error.value = loadError instanceof Error ? loadError.message : t('clinic.loadError')
    }
  } finally {
    loading.value = false
  }
}

onLoad((query) => {
  regulationId.value = typeof query?.id === 'string' ? query.id : ''
  const typeRaw = typeof query?.type === 'string' ? Number(query.type) : NaN
  regulationType.value = Number.isFinite(typeRaw) ? typeRaw : CLINIC_REGULATION_TYPE.RULES

  // columnItem 深链仅用于无附件正文；有附件应走 list openRemoteFile
  if (typeof query?.columnItem === 'string' && query.columnItem) {
    try {
      const parsed = JSON.parse(decodeURIComponent(query.columnItem)) as MedicalRegulationItem
      if (parsed && typeof parsed === 'object') {
        detail.value = parsed
        if (parsed.id != null) {
          regulationId.value = String(parsed.id)
        }
        uni.setStorageSync(DETAIL_CACHE_KEY, parsed)
        if (!pickRegulationDocumentUrl(parsed)) {
          return
        }
      }
    } catch {
      // fall through to API / cache
    }
  }

  const cached = readCachedItem(regulationId.value)
  if (cached) {
    detail.value = cached
  }

  void loadDetail()
})

function openDetailDocument(url: string) {
  openingDocument.value = true
  openRemoteFile(url, {
    loadingTitle: t('clinic.medicalOpeningPdf'),
    downloadFailedMessage: t('clinic.loadError'),
    openFailedMessage: t('clinic.loadError'),
    onComplete: () => {
      openingDocument.value = false
      uni.navigateBack()
    }
  })
}

watch(
  () => detail.value,
  (item) => {
    if (!item || documentOpenAttempted.value) {
      return
    }
    const docUrl = pickRegulationDocumentUrl(item)
    if (!docUrl) {
      return
    }
    documentOpenAttempted.value = true
    openDetailDocument(docUrl)
  }
)
</script>

<style scoped lang="scss">
.medical-detail-page {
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
    font-size: 32rpx;
    font-weight: 600;
    line-height: 40rpx;
    color: #000;
    text-align: center;
  }

  &__content {
    display: block;
    font-size: 28rpx;
    line-height: 50rpx;
    color: #7f7f7f;

    &--plain {
      text-indent: 2em;
      white-space: pre-wrap;
    }
  }
}
</style>
