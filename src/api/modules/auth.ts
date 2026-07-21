/**
 * 认证与用户账户（legacy `/api/v1/user`）。
 * 登录响应 token 字段名不统一，由 `normalizeLoginResponse` 归一；注册默认密码对齐旧 Config。
 */
import { request } from '@/utils/request'
import { legacyAuthOptions } from '@/utils/modules/api-request-options'
import type { ApiResponse } from '@/types/modules/http'
import type {
  LegacyLoginPayload,
  LoginParams,
  LoginResult,
  LogoutParams,
  PhoneExistsResult,
  RegisterGuestStudent,
  RegisterParams,
  ResetEmailParams,
  ResetPasswordParams,
  ResetPhoneParams,
  SendCodeResult,
  BindStudentsResult,
  ResetPasswordResult,
  UserProfile,
  VerificationLoginParams,
  WechatLoginParams,
  WechatPhoneLoginParams
} from '@/types/modules/user'
import { getToken } from '@/utils/storage'

function coerceLegacyCode(code: unknown): number {
  if (typeof code === 'number' && Number.isFinite(code)) {
    return code
  }
  if (typeof code === 'string' && code.trim() !== '') {
    const parsed = Number(code)
    if (Number.isFinite(parsed)) {
      return parsed
    }
  }
  return -1
}

function isLegacyLoginSuccessCode(code: unknown): boolean {
  const normalized = coerceLegacyCode(code)
  return normalized === 0 || normalized === 200
}

function coerceIsSignup(value: unknown): boolean {
  if (value === true || value === 1) {
    return true
  }
  if (value === false || value === 0 || value == null) {
    return false
  }
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    return normalized === 'true' || normalized === '1'
  }
  return false
}

/** 对齐旧 `res.data.token`：token 可能在 data 内、data 为字符串、或与 code/data 并列在顶层 */
function extractLegacyLoginPayload(
  response: ApiResponse<LegacyLoginPayload | string>
): LegacyLoginPayload {
  const envelope = response as ApiResponse<LegacyLoginPayload | string> & LegacyLoginPayload

  if (typeof response.data === 'string') {
    return { token: response.data }
  }

  if (response.data && typeof response.data === 'object') {
    const record = response.data as LegacyLoginPayload & { data?: LegacyLoginPayload | string }
    if (
      record.token ||
      record.access_token ||
      record.accessToken ||
      record.key ||
      record.is_signup != null
    ) {
      return record
    }
    if (typeof record.data === 'string') {
      return { token: record.data }
    }
    if (record.data && typeof record.data === 'object') {
      return record.data
    }
    return record
  }

  return {
    token: envelope.token,
    access_token: envelope.access_token,
    accessToken: envelope.accessToken,
    key: envelope.key,
    profile: envelope.profile,
    user: envelope.user,
    is_signup: envelope.is_signup
  }
}

function normalizeLoginResponse(
  response: ApiResponse<LegacyLoginPayload | string>
): ApiResponse<LoginResult> {
  const payload = extractLegacyLoginPayload(response)
  const token = payload.token ?? payload.access_token ?? payload.accessToken ?? payload.key ?? ''

  const success = isLegacyLoginSuccessCode(response.code)

  return {
    ...response,
    code: success && !token ? -1 : success ? 0 : coerceLegacyCode(response.code),
    message: success && !token ? 'missing token' : response.message,
    data: {
      token,
      profile: payload.profile ?? payload.user ?? null,
      isSignup: coerceIsSignup(payload.is_signup)
    }
  }
}

const base = '/api/v1/user'

export default {
  signin: {
    url: `${base}/signin/`,
    name: '密码登录',
    async post(this: { url: string }, data: LoginParams) {
      const response = await request<LegacyLoginPayload>({
        url: this.url,
        method: 'POST',
        data: {
          phone_number: data.account,
          password: data.password,
          signin_type: 1,
          service: 'community'
        },
        ...legacyAuthOptions()
      })
      return normalizeLoginResponse(response)
    }
  },

  signinByVerificationCode: {
    url: `${base}/signin/`,
    name: '验证码登录',
    async post(this: { url: string }, data: VerificationLoginParams) {
      const payload: {
        phone_number: string
        verification_code: string
        signin_type: number
        service: string
        code?: string
      } = {
        phone_number: data.account,
        verification_code: data.verificationCode,
        signin_type: 2,
        service: 'community'
      }
      if (data.wxCode) {
        payload.code = data.wxCode
      }

      const response = await request<LegacyLoginPayload>({
        url: this.url,
        method: 'POST',
        data: payload,
        ...legacyAuthOptions()
      })
      return normalizeLoginResponse(response)
    }
  },

  sendCode: {
    url: '/api/v1/send-code/',
    name: '发送验证码',
    post(this: { url: string }, phone_number: string) {
      return request<SendCodeResult>({
        url: this.url,
        method: 'POST',
        data: {
          phone_number,
          sign_name: 'ISAcommunity'
        },
        ...legacyAuthOptions()
      })
    }
  },

  register: {
    url: `${base}/register/`,
    name: '注册',
    async post(this: { url: string }, data: RegisterParams) {
      const payload: {
        email: string
        phone_number: string
        verification_code: string
        password: string
        service: string
        code?: string
      } = {
        email: data.email,
        phone_number: data.phone,
        verification_code: data.verificationCode,
        // 对齐 old Config.defaultPassword
        password: 'admin',
        service: 'community'
      }
      if (data.wxCode) {
        payload.code = data.wxCode
      }

      const response = await request<LegacyLoginPayload | Record<string, unknown>>({
        url: this.url,
        method: 'POST',
        data: payload,
        ...legacyAuthOptions()
      })

      if (response.code !== 0) {
        return {
          ...response,
          data: { token: '', profile: null, isSignup: false }
        }
      }

      const body = response.data
      if (body && typeof body === 'object') {
        if ('email' in body) {
          return {
            code: -1,
            message: 'email_registered',
            data: { token: '', profile: null, isSignup: false }
          }
        }
        if ('phone_number' in body) {
          return {
            code: -1,
            message: 'phone_registered',
            data: { token: '', profile: null, isSignup: false }
          }
        }
      }

      return normalizeLoginResponse(response as ApiResponse<LegacyLoginPayload>)
    }
  },

  bindStudents: {
    url: `${base}/bind-students/`,
    name: '绑定学生',
    post(this: { url: string }, students: RegisterGuestStudent[]) {
      return request<BindStudentsResult>({
        url: this.url,
        method: 'POST',
        data: { students },
        ...legacyAuthOptions()
      })
    }
  },

  resetPassword: {
    url: `${base}/reset-password/`,
    name: '重置密码',
    post(this: { url: string }, data: ResetPasswordParams) {
      return request<ResetPasswordResult>({
        url: this.url,
        method: 'POST',
        data: {
          phone_number: data.phone,
          verification_code: data.verificationCode,
          new_password: data.newPassword
        },
        ...legacyAuthOptions(),
        skipAuthRedirect: true
      })
    }
  },

  resetPhoneNumber: {
    url: `${base}/reset-phone-number/`,
    name: '修改手机号',
    async post(this: { url: string }, data: ResetPhoneParams) {
      const response = await request<{ phone_number?: unknown } | null>({
        url: this.url,
        method: 'POST',
        data: {
          phone_number: data.phone,
          new_phone_number: data.phone,
          verification_code: data.verificationCode
        },
        ...legacyAuthOptions()
      })

      if (response.code === 401) {
        return response
      }

      if (
        response.code === 0 &&
        response.data &&
        typeof response.data === 'object' &&
        'phone_number' in response.data
      ) {
        return {
          code: -1,
          message: 'phone_registered',
          data: null
        }
      }

      if (response.code === 0) {
        return {
          code: 0,
          message: 'ok',
          data: null
        }
      }

      return {
        code: response.code,
        message: response.message || 'reset phone failed',
        data: null
      }
    }
  },

  resetEmail: {
    url: `${base}/reset-email/`,
    name: '修改邮箱',
    async post(this: { url: string }, data: ResetEmailParams) {
      const response = await request<{ email?: unknown } | null>({
        url: this.url,
        method: 'POST',
        data: { new_email: data.newEmail },
        ...legacyAuthOptions()
      })

      if (response.code === 401) {
        return response
      }

      if (
        response.code === 0 &&
        response.data &&
        typeof response.data === 'object' &&
        'email' in response.data
      ) {
        return {
          code: -1,
          message: 'email_registered',
          data: null
        }
      }

      if (response.code === 0) {
        return {
          code: 0,
          message: 'ok',
          data: null
        }
      }

      return {
        code: response.code,
        message: response.message || 'reset email failed',
        data: null
      }
    }
  },

  exists: {
    url: `${base}/exists/`,
    name: '手机号是否已注册',
    async post(this: { url: string }, phone_number: string) {
      const response = await request<PhoneExistsResult>({
        url: this.url,
        method: 'POST',
        data: { phone_number },
        ...legacyAuthOptions()
      })
      if (response.code !== 0) {
        return false
      }
      return Boolean(response.data?.exists)
    }
  },

  signinOpenid: {
    url: `${base}/signin/openid/`,
    name: '微信 OpenID 登录',
    async post(this: { url: string }, data: WechatLoginParams) {
      const response = await request<LegacyLoginPayload>({
        url: this.url,
        method: 'POST',
        data: {
          code: data.code,
          service: 'community'
        },
        ...legacyAuthOptions()
      })
      return normalizeLoginResponse(response)
    }
  },

  signinOrRegisterVx: {
    url: `${base}/signin-or-register/vx/`,
    name: '微信手机号登录或注册',
    async post(this: { url: string }, data: WechatPhoneLoginParams) {
      const payload: {
        openid_code: string
        phone_code?: string
        encrypted_data?: string
        iv?: string
        service: string
      } = {
        openid_code: data.openid_code,
        service: 'community'
      }
      if (data.phone_code) {
        payload.phone_code = data.phone_code
      }
      if (data.encrypted_data && data.iv) {
        payload.encrypted_data = data.encrypted_data
        payload.iv = data.iv
      }

      const response = await request<LegacyLoginPayload>({
        url: this.url,
        method: 'POST',
        data: payload,
        ...legacyAuthOptions()
      })
      return normalizeLoginResponse(response)
    }
  },

  signout: {
    url: `${base}/signout/`,
    name: '退出登录',
    post(this: { url: string }, data?: LogoutParams) {
      if (!data?.code) {
        return Promise.resolve({
          code: 0,
          message: 'ok',
          data: null
        })
      }
      return request<null>({
        url: this.url,
        method: 'POST',
        data: {
          code: data.code,
          service: 'community'
        },
        ...legacyAuthOptions()
      })
    }
  },

  verifyToken: {
    url: `${base}/verify-token/`,
    name: '校验 Token',
    post(this: { url: string }) {
      const token = getToken()
      if (!token) {
        return Promise.resolve({
          code: 401,
          message: 'unauthorized',
          data: null
        })
      }
      return request<UserProfile | null>({
        url: this.url,
        method: 'POST',
        data: { token },
        ...legacyAuthOptions(),
        skipAuthRedirect: true
      })
    }
  }
}
