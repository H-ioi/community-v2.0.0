/**
 * 用户/学生 DTO。字段名混用 legacy 蛇形与 camelCase，读取时需兼容。
 */
export interface UserProfile {
  id: string
  nickname: string
  avatar?: string
  email?: string
  phone?: string
  phone_number?: string
}

export interface ResetEmailParams {
  newEmail: string
}

export interface ResetPhoneParams {
  phone: string
  verificationCode: string
}

export interface LoginParams {
  account: string
  password: string
}

export interface VerificationLoginParams {
  account: string
  verificationCode: string
  wxCode?: string
}

export interface PhoneExistsResult {
  exists: boolean
}

export interface LoginResult {
  token: string
  profile?: UserProfile | null
  isSignup?: boolean
}

/** legacy 登录响应体；token 字段名不统一，由 auth 模块归一为 LoginResult */
export interface LegacyLoginPayload {
  token?: string
  access_token?: string
  accessToken?: string
  key?: string
  user?: UserProfile
  profile?: UserProfile
  is_signup?: boolean
}

export interface WechatLoginParams {
  code: string
}

interface WechatPhoneLoginBaseParams {
  openid_code: string
}

export type WechatPhoneLoginParams = WechatPhoneLoginBaseParams &
  (
    | {
        phone_code: string
        encrypted_data?: never
        iv?: never
      }
    | {
        phone_code?: string
        encrypted_data: string
        iv: string
      }
  )

export interface LogoutParams {
  code?: string
}

export interface RegisterParams {
  email: string
  phone: string
  verificationCode: string
  wxCode?: string
}

export interface ResetPasswordParams {
  phone: string
  verificationCode: string
  newPassword: string
}

/** GET /isadatacenter/commoninterface/getIsmaseter */
export type UserIsMasterPayload = boolean | { data?: boolean; result?: { data?: boolean } }

/** POST /api/v1/send-code/ — 成功时 body 通常为空 */
export type SendCodeResult = null

/** POST /api/v1/user/bind-students/ — 成功时 body 通常为空 */
export type BindStudentsResult = null

/** POST /api/v1/user/reset-password/ — 成功时 body 通常为空 */
export type ResetPasswordResult = null

/** 注册/绑学生请求体；爱莎仅传 admission_no，非爱莎/成人字段按类型选填 */
export interface RegisterGuestStudent {
  is_isa: boolean
  cn_name?: string
  en_name?: string
  birthdate?: string
  gender?: number
  school_name?: string
  admission_no?: string
  is_isa_parent?: boolean
  year_group?: string
}

export interface StudentSearchResult {
  admission_no?: string
  en_name?: string
  birthdate?: string
  school?: {
    en_name?: string
  }
  year_group?: {
    label?: string
  }
}

export interface StudentItem {
  id?: string | number
  pupil_id?: string | number
  student_id?: string | number
  studentId?: string | number
  name?: string
  ch_name?: string
  cn_name?: string
  en_name?: string
  grade?: string
  year_group?: {
    label?: string
    value?: string | number
  }
  className?: string
  /** 旧接口班级字段（与 className 二选一） */
  form?: string
  admission_no?: string
  admissonNo?: string
  /** 1=在读，0=离校 */
  status?: number | string
  /** 是否爱莎体系学生（影响首页/校园内容过滤） */
  is_isa?: boolean | number
  is_isa_parent?: boolean | number
  inSchool?: boolean
  school?: {
    extern_id?: string
    externId?: string
    name?: string
    en_name?: string
    cn_name?: string
  }
  outer_school_name?: string
  avatar_url?: string
  /** 旧接口头像字段（与 avatar_url 二选一） */
  avatar?: string
  gender?: number
  birthdate?: string
}
