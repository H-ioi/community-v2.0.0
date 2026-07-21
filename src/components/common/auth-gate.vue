<template>
  <view v-if="!enabled || isLoggedIn" class="auth-gate__main">
    <slot />
  </view>
  <view v-else class="auth-gate">
    <empty-state
      :title="title || t('publicGate.authRequiredTitle')"
      :description="description || t('publicGate.authRequiredDescription')"
      :action-text="actionText || t('publicGate.loginAction')"
      @action="handleLogin" />
  </view>
</template>

<script setup lang="ts">
import EmptyState from '@/components/common/empty-state.vue'
import { useAuth } from '@/composables/use-auth'
import { authNavigate, getCurrentPagePath, normalizeRedirectPath } from '@/utils/auth-router'
import { useI18n } from 'vue-i18n'

// 登录门禁：已登录渲染默认插槽业务内容，未登录统一展示空态 + 去登录
withDefaults(
  defineProps<{
    /** 为 false 时始终渲染插槽（公开页复用组件、避免重复模板） */
    enabled?: boolean
    /** 覆盖默认「需登录」标题；空串走 i18n `publicGate.authRequiredTitle` */
    title?: string
    /** 覆盖默认说明文案 */
    description?: string
    /** 覆盖默认登录按钮文案 */
    actionText?: string
  }>(),
  {
    enabled: true,
    title: '',
    description: '',
    actionText: ''
  }
)

const { t } = useI18n()
const { isLoggedIn } = useAuth()

// 登录成功后按 redirect 回到当前页（与底栏 requireAuth 跳转一致）
function handleLogin() {
  const redirect = normalizeRedirectPath(getCurrentPagePath())

  authNavigate({
    url: '/pages/auth/login',
    method: 'navigateTo',
    query: {
      redirect
    }
  })
}
</script>

<style scoped lang="scss">
.auth-gate__main {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  height: 100%;
}

.auth-gate {
  padding: 24rpx;
}
</style>
