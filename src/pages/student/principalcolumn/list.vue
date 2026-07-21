<template>
  <view class="principal-column-list-page">
    <page-nav-bar title-key="nav.principalColumnListTitle" variant="dark" />

    <auth-gate>
      <page-skeleton v-if="loading && dateGroups.length === 0" />

      <error-state
        v-else-if="error && dateGroups.length === 0"
        :title="t('school.loadError')"
        :description="error"
        @retry="loadList" />

      <scroll-view
        v-else
        class="principal-column-list-page__scroll"
        scroll-y
        :class="pageEnterClass"
        :show-scrollbar="false">
        <view v-if="dateGroups.length > 0" class="principal-column-list-page__groups">
          <view
            v-for="group in dateGroups"
            :key="group.date"
            class="principal-column-list-page__group">
            <text class="principal-column-list-page__date">{{ group.date }}</text>
            <view
              v-for="item in group.items"
              :key="String(item.id)"
              class="principal-column-list-page__card motion-pressable"
              :class="{ 'principal-column-list-page__card--unread': item.isUnread }"
              @tap="openItem(item)">
              <text class="principal-column-list-page__card-title">{{ item.title }}</text>
              <text class="principal-column-list-page__card-content">{{ item.content }}</text>
            </view>
          </view>
        </view>

        <empty-state v-else :title="t('school.noData')" />

        <view class="principal-column-list-page__bottom-spacer" />
      </scroll-view>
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
import { useUserStore } from '@/stores/modules/user'
import type {
  PrincipalColumnDateGroup,
  PrincipalColumnItem
} from '@/types/modules/principal-column'
import { authNavigate } from '@/utils/auth-router'
import { onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const PRINCIPAL_COLUMN_SEARCH_TYPE = 4

const { t } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()
const userStore = useUserStore()

const loading = ref(false)
const error = ref('')
const dateGroups = ref<PrincipalColumnDateGroup[]>([])

const contentReady = computed(() => !loading.value || dateGroups.value.length > 0)
const { pageEnterClass } = usePageEnter('fade', contentReady)

function getAdmissionNo(): string {
  const student = currentStudent.value
  return String(student?.admission_no || student?.admissonNo || '')
}

function groupByDate(items: PrincipalColumnItem[]): PrincipalColumnDateGroup[] {
  const map = new Map<string, PrincipalColumnDateGroup>()
  for (const item of items) {
    const dateKey = formatDateKey(item.createdAt)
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

function formatDateKey(createdAt: string): string {
  if (!createdAt) {
    return ''
  }
  const normalized = createdAt.replace('T', ' ')
  return normalized.slice(0, 10)
}

async function loadList() {
  const admissionNo = getAdmissionNo()
  if (!admissionNo) {
    dateGroups.value = []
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
    dateGroups.value = groupByDate(response.data || [])
  } catch (loadError) {
    error.value = loadError instanceof Error ? loadError.message : t('school.loadError')
  } finally {
    loading.value = false
  }
}

async function markItemRead(item: PrincipalColumnItem) {
  if (!item.isUnread) {
    return
  }
  const admissionNo = getAdmissionNo()
  if (!admissionNo) {
    return
  }
  const response = await principalColumnApi.markMomentRead.get({
    admission_no: admissionNo,
    moment_id: item.id,
    search_type: PRINCIPAL_COLUMN_SEARCH_TYPE
  })
  if (response.code === 0) {
    item.isUnread = false
    await userStore.fetchSchoolContentUnread()
  }
}

function openPdf(url: string) {
  uni.showLoading({ title: t('school.principalColumnOpeningPdf'), mask: true })
  uni.downloadFile({
    url,
    success(downloadResult) {
      uni.openDocument({
        filePath: downloadResult.tempFilePath,
        fileType: 'pdf',
        fail() {
          uni.showToast({ title: t('school.loadError'), icon: 'none' })
        }
      })
    },
    fail() {
      uni.showToast({ title: t('school.loadError'), icon: 'none' })
    },
    complete() {
      uni.hideLoading()
    }
  })
}

async function openItem(item: PrincipalColumnItem) {
  await markItemRead(item)
  const pdfUrl = item.pdfUrls[0]
  if (pdfUrl) {
    openPdf(pdfUrl)
    return
  }
  authNavigate({
    url: '/pages/student/principalcolumn/detail',
    query: { id: item.id },
    requireAuth: true
  })
}

onShow(() => {
  void loadList()
})
</script>

<style scoped lang="scss">
.principal-column-list-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #fcfcfc;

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
    color: #999;
    text-align: center;
  }

  &__card {
    position: relative;
    padding: 25rpx;
    margin-bottom: 20rpx;
    background: #fff;
    border-radius: 6rpx;
    box-sizing: border-box;

    &--unread::before {
      position: absolute;
      top: 12rpx;
      right: 12rpx;
      width: 20rpx;
      height: 20rpx;
      content: '';
      background: #ff5b00;
      border-radius: 50%;
    }
  }

  &__card-title {
    display: block;
    margin-bottom: 15rpx;
    overflow: hidden;
    font-size: 30rpx;
    color: #000;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__card-content {
    display: -webkit-box;
    overflow: hidden;
    font-size: 26rpx;
    line-height: 37rpx;
    color: #666;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  &__bottom-spacer {
    height: calc(40rpx + env(safe-area-inset-bottom));
  }
}
</style>
