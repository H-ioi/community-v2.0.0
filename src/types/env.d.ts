/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_NEW_BASE_URL: string
  readonly VITE_API_LEGACY_BASE_URL: string
  readonly VITE_API_LOGIN_BASE_URL: string
  readonly VITE_API_JAVA_BASE_URL: string
  readonly VITE_API_ISA_GATEWAY_BASE_URL: string
  readonly VITE_API_CUSTOMER_SERVICE_BASE_URL: string
  readonly VITE_API_CUSTOMER_SERVICE_WS_URL: string
  readonly VITE_API_TAIDII_BASE_URL: string
  readonly VITE_API_TAIDII_ORDER_BASE_URL: string
  readonly VITE_MEDIA_BASE_URL: string
  readonly VITE_API_LEGACY_API_KEY?: string
  readonly VITE_API_GATEWAY_API_KEY?: string
  readonly VITE_API_GATEWAY_TOKEN?: string
  readonly VITE_API_DEFAULT_PLATFORM: 'new' | 'legacy'
  readonly VITE_ACTIVITY_EXTERNAL_VERSION?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent
  export default component
}
