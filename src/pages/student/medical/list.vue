<template>
  <view class="medical-list-page">
    <page-nav-bar title-key="nav.medicalListTitle" variant="dark" />

    <auth-gate>
      <page-skeleton v-if="loading && dateGroups.length === 0" />

      <error-state
        v-else-if="error && dateGroups.length === 0"
        :title="t('clinic.loadError')"
        :description="error"
        @retry="loadList" />

      <scroll-view
        v-else
        class="medical-list-page__scroll"
        scroll-y
        :class="pageEnterClass"
        :show-scrollbar="false">
        <view v-if="dateGroups.length > 0" class="medical-list-page__groups">
          <view v-for="group in dateGroups" :key="group.date" class="medical-list-page__group">
            <text class="medical-list-page__date">{{ group.date }}</text>
            <view
              v-for="item in group.items"
              :key="String(item.id)"
              class="medical-list-page__card motion-pressable"
              @tap="openItem(item)">
              <text class="medical-list-page__card-title">{{ pickListTitle(item) }}</text>
              <text class="medical-list-page__card-content">{{ pickListIntro(item) }}</text>
            </view>
          </view>
        </view>

        <empty-state v-else :title="t('clinic.noData')" />

        <view class="medical-list-page__bottom-spacer" />
      </scroll-view>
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
import type { MedicalRegulationDateGroup, MedicalRegulationItem } from '@/types/modules/medical'
import type { StudentItem } from '@/types/modules/user'
import { authNavigate } from '@/utils/auth-router'
import { openRemoteFile } from '@/composables/use-remote-file'
import { pickRegulationDocumentUrl } from '@/utils/modules/media'
import { onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const MEDICAL_REGULATION_TYPE = CLINIC_REGULATION_TYPE.RULES
const DETAIL_CACHE_KEY = 'CLINIC_MEDICAL_DETAIL_ITEM'

const { t, locale } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const loading = ref(false)
const error = ref('')
const dateGroups = ref<MedicalRegulationDateGroup[]>([])

const contentReady = computed(() => !loading.value || dateGroups.value.length > 0)
const { pageEnterClass } = usePageEnter('fade', contentReady)

function resolveExternId(student: StudentItem | null): string {
  if (!student) {
    return ''
  }
  return String(student.school?.extern_id || student.school?.externId || '')
}

function pickListTitle(item: MedicalRegulationItem): string {
  if (locale.value === 'zh-CN') {
    return item.cnTitle || item.enTitle || item.cn_filename || item.en_filename || ''
  }
  return item.enTitle || item.cnTitle || item.en_filename || item.cn_filename || ''
}

function pickListIntro(item: MedicalRegulationItem): string {
  if (locale.value === 'zh-CN') {
    return item.cnIntro || item.enIntro || item.cn_filedesc || item.en_filedesc || ''
  }
  return item.enIntro || item.cnIntro || item.en_filedesc || item.cn_filedesc || ''
}

function formatDateKey(timestamp: string): string {
  if (!timestamp) {
    return ''
  }
  const normalized = timestamp.replace('T', ' ')
  return normalized.slice(0, 10)
}

function groupByDate(items: MedicalRegulationItem[]): MedicalRegulationDateGroup[] {
  const map = new Map<string, MedicalRegulationDateGroup>()
  for (const item of items) {
    // 对齐旧 medical/list：createTime 优先
    const dateKey = formatDateKey(item.createTime || item.updateTime || '')
    const dateTime = dateKey ? new Date(dateKey).getTime() : 0
    const existing = map.get(dateKey)
    if (existing) {
      existing.items.push(item)
      continue
    }
    map.set(dateKey, { date: dateKey, dateTime, items: [item] })
  }
  return Array.from(map.values()).sort((a, b) => b.dateTime - a.dateTime)
}

async function loadList() {
  const externId = resolveExternId(currentStudent.value)
  if (!externId) {
    dateGroups.value = []
    return
  }

  loading.value = true
  error.value = ''
  try {
    await fetchStudents()
    const response = await medicalApi.regulationList.get({
      externId,
      type: MEDICAL_REGULATION_TYPE
    })
    if (response.code !== 0) {
      throw new Error(response.message || t('clinic.loadError'))
    }
    dateGroups.value = groupByDate(response.data || [])
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('clinic.loadError')
  } finally {
    loading.value = false
  }
}

function openItem(item: MedicalRegulationItem) {
  // 对齐旧 card.vue（3ce13f0）：有 content_file / 文档链 → readFile，绝不进 detail
  const docUrl = pickRegulationDocumentUrl(item)
  if (docUrl) {
    openRemoteFile(docUrl, {
      loadingTitle: t('clinic.medicalOpeningPdf'),
      downloadFailedMessage: t('clinic.loadError'),
      openFailedMessage: t('clinic.loadError')
    })
    return
  }
  // 无附件：跳转 detail 看正文（columnItem 等价缓存）
  uni.setStorageSync(DETAIL_CACHE_KEY, item)
  authNavigate({
    url: '/pages/student/medical/detail',
    query: { id: item.id, type: MEDICAL_REGULATION_TYPE },
    requireAuth: true
  })
}

onShow(() => {
  void loadList()
})
</script>

<style scoped lang="scss">
.medical-list-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #f6f7fb;

  &__scroll {
    flex: 1;
    height: 0;
  }

  &__groups {
    padding: 30rpx 40rpx 0;
  }

  &__group {
    margin-bottom: 30rpx;
  }

  &__date {
    display: block;
    margin-bottom: 20rpx;
    font-size: 26rpx;
    color: #333;
    text-align: center;
  }

  &__card {
    padding: 25rpx;
    margin-bottom: 20rpx;
    background: #fff;
    border-radius: 6rpx;
    box-sizing: border-box;
  }

  &__card-title {
    display: block;
    margin-bottom: 15rpx;
    overflow: hidden;
    font-size: 30rpx;
    font-weight: 700;
    color: #333;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__card-content {
    display: -webkit-box;
    overflow: hidden;
    font-size: 26rpx;
    line-height: 37rpx;
    color: #999;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  &__bottom-spacer {
    height: calc(40rpx + env(safe-area-inset-bottom));
  }
}
</style>
