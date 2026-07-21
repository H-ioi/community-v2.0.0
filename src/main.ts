/**
 * 应用入口：注册 Pinia、i18n；side-effect 引入 request 层。
 */
import { createPinia } from 'pinia'
import { createSSRApp } from 'vue'
import App from './App.vue'
import AppIcon from '@/components/common/app-icon.vue'
import i18n from '@/locales'
import '@/utils/request'
import { prefetchLegacyEncryptState } from '@/utils/modules/legacy-fernet'

prefetchLegacyEncryptState()

export function createApp() {
  const app = createSSRApp(App)
  const pinia = createPinia()

  app.component('AppIcon', AppIcon)
  app.use(pinia)
  app.use(i18n)

  return {
    app
  }
}
