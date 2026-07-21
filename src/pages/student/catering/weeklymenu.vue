<template>
  <view class="weekly-menu-page">
    <page-nav-bar title-key="nav.cateringWeeklyMenuTitle" />

    <auth-gate>
      <page-skeleton v-if="loading" />

      <error-state
        v-else-if="error"
        :title="t('catering.loadError')"
        :description="error"
        @retry="loadMenu" />

      <view v-else-if="!htmlContent" class="weekly-menu-page__empty">
        <empty-state :title="t('catering.noData')" />
      </view>

      <scroll-view v-else class="weekly-menu-page__scroll" scroll-y :show-scrollbar="false">
        <rich-text
          class="weekly-menu-page__content"
          :nodes="htmlContent"
          :tag-style="RICH_TEXT_TAG_STYLE" />
      </scroll-view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { cateringApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import EmptyState from '@/components/common/empty-state.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useStudentContext } from '@/composables/use-student-context'
import type { CateringWeeklyMenu } from '@/types/modules/catering'
import type { StudentItem } from '@/types/modules/user'
import { onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

/** 对齐旧 mp-html `._img { max-width:100% }`，rich-text 需 tag-style + 去固定宽高 */
const RICH_TEXT_TAG_STYLE: Record<string, string> = {
  img: 'max-width:100%;height:auto;display:block;',
  table: 'max-width:100%;',
  p: 'max-width:100%;word-break:break-word;',
  div: 'max-width:100%;'
}

const { t, locale } = useI18n()
const { currentStudent, fetchStudents } = useStudentContext()

const loading = ref(false)
const error = ref('')
const menu = ref<CateringWeeklyMenu | null>(null)

function formatWeeklyMenuHtml(html: string): string {
  if (!html) {
    return ''
  }
  return html.replace(/<img\b([^>]*)>/gi, (_, attrs: string) => {
    const cleaned = attrs
      .replace(/\swidth\s*=\s*("[^"]*"|'[^']*'|\S+)/gi, '')
      .replace(/\sheight\s*=\s*("[^"]*"|'[^']*'|\S+)/gi, '')
    const imgStyle = 'max-width:100%;height:auto;display:block;'
    if (/style\s*=/.test(cleaned)) {
      return `<img${cleaned.replace(/style\s*=\s*(["'])([\s\S]*?)\1/i, (_match, quote, styles) => {
        const normalized = String(styles)
          .replace(/(?:^|;\s*)width\s*:[^;]+;?/gi, '')
          .replace(/(?:^|;\s*)height\s*:[^;]+;?/gi, '')
        return `style=${quote}${imgStyle}${normalized}${quote}`
      })}>`
    }
    return `<img style="${imgStyle}"${cleaned}>`
  })
}

const htmlContent = computed(() => {
  const item = menu.value
  if (!item) {
    return ''
  }
  const raw =
    locale.value === 'zh-CN'
      ? item.cnContent || item.enContent || ''
      : item.enContent || item.cnContent || ''
  return formatWeeklyMenuHtml(raw)
})

function resolveExternId(student: StudentItem | null) {
  if (!student) {
    return ''
  }
  return student.school?.extern_id || student.school?.externId || ''
}

async function loadMenu() {
  let student = currentStudent.value
  if (!student) {
    await fetchStudents().catch(() => undefined)
    student = currentStudent.value
  }

  const externId = resolveExternId(student)
  if (!externId) {
    menu.value = null
    error.value = ''
    return
  }

  loading.value = true
  error.value = ''
  try {
    const response = await cateringApi.weeklyMenu.get(externId)
    if (response.code !== 0) {
      throw new Error(response.message || t('catering.loadError'))
    }
    menu.value = response.data
  } catch (loadError) {
    menu.value = null
    error.value = loadError instanceof Error ? loadError.message : t('catering.loadError')
  } finally {
    loading.value = false
  }
}

onShow(() => {
  void loadMenu()
})
</script>

<style scoped lang="scss">
.weekly-menu-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #fff;

  /* 对齐旧 mp-html：无周切换栏、内容区无左右 padding（图片通栏） */
  &__scroll {
    flex: 1;
    height: calc(100vh - 88rpx);
    min-width: 0;
    overflow: hidden;
    box-sizing: border-box;
  }

  &__content {
    display: block;
    width: 100%;
    max-width: 100%;
    overflow: hidden;
    box-sizing: border-box;
    font-size: 28rpx;
    line-height: 1.6;
    color: #333;
  }

  &__empty {
    flex: 1;
    min-height: calc(100vh - 88rpx);
  }
}
</style>
