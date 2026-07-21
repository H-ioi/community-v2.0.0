export type ApiPlatform = 'new' | 'legacy'

export interface ApiResponse<T> {
  code: number
  message: string
  data: T
}

/** activityExternal / entrance 网关常见 `{ success, data, msg }` 包体 */
export interface GatewaySuccessPayload<T> {
  success?: boolean
  data?: T
  msg?: string
}

export interface RequestOptions<TData> extends UniNamespace.RequestOptions {
  /** 传入时跳过网络，直接返回 mock（须在模块或文件头标注 Mock 用途） */
  mockData?: TData
  /** 接口归属平台；默认读 VITE_API_DEFAULT_PLATFORM */
  platform?: ApiPlatform
  /** 个别旧 gateway 接口沿用裸 token，其余新接口默认 Bearer */
  authMode?: 'bearer' | 'raw'
  /** 旧 Fernet key 接口、明文旧接口显式跳过响应解密探测 */
  noEncrypt?: boolean
  /** 401 仅返回错误，不触发全局跳转登录（如找回密码验证码错误） */
  skipAuthRedirect?: boolean
}
