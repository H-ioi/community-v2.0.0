/**
 * 会话与登录态管理。
 */
import { authApi } from '@/api'
import { useUserStore } from '@/stores/modules/user'
import type {
  LoginParams,
  RegisterGuestStudent,
  RegisterParams,
  VerificationLoginParams,
  WechatLoginParams,
  WechatPhoneLoginParams
} from '@/types/modules/user'
import { storeToRefs } from 'pinia'
import { computed } from 'vue'

let sessionRestorePromise: Promise<void> | null = null
let lastSessionRestoreAt = 0

export function useAuth() {
  const userStore = useUserStore()
  const { token, profile, currentStudent, isLoggedIn } = storeToRefs(userStore)

  const displayName = computed(() => profile.value?.nickname ?? '')

  /** 对齐旧 `initUserInfo()`：落 token → verify-token → from-parent */
  async function completeLoginSession(token: string) {
    userStore.setSession(token)
    const profileResponse = await authApi.verifyToken.post()
    if (profileResponse.code !== 0) {
      userStore.clearSession()
      throw new Error(profileResponse.message || 'verify token failed')
    }
    userStore.setProfile(profileResponse.data)
    await userStore.fetchStudents().catch(() => undefined)
  }

  async function login(params: LoginParams) {
    const response = await authApi.signin.post(params)
    if (response.code !== 0) {
      throw new Error(response.message || 'login failed')
    }
    await completeLoginSession(response.data.token)
    return response.data
  }

  async function loginByVerificationCode(params: VerificationLoginParams) {
    let wxCode = params.wxCode
    // #ifdef MP-WEIXIN
    if (!wxCode) {
      wxCode = await new Promise<string | undefined>((resolve) => {
        uni.login({
          provider: 'weixin',
          success: (res) => resolve(res.code || undefined),
          fail: () => resolve(undefined)
        })
      })
    }
    // #endif

    const response = await authApi.signinByVerificationCode.post({ ...params, wxCode })
    if (response.code !== 0) {
      throw new Error(response.message || 'verification login failed')
    }
    await completeLoginSession(response.data.token)
    return response.data
  }

  async function loginByWechat(params: WechatLoginParams) {
    const response = await authApi.signinOpenid.post(params)
    if (response.code !== 0) {
      throw new Error(response.message || 'wechat login failed')
    }
    await completeLoginSession(response.data.token)
    return response.data
  }

  function buildDefaultGuestStudent(): RegisterGuestStudent {
    const today = new Date()
    const birthdate = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, '0'),
      String(today.getDate()).padStart(2, '0')
    ].join('-')

    return {
      is_isa: false,
      cn_name: 'Guest',
      en_name: 'Guest',
      birthdate,
      gender: 1,
      school_name: ' '
    }
  }

  async function register(params: RegisterParams & { students?: RegisterGuestStudent[] }) {
    let wxCode = params.wxCode
    // #ifdef MP-WEIXIN
    if (!wxCode) {
      wxCode = await new Promise<string | undefined>((resolve) => {
        uni.login({
          provider: 'weixin',
          success: (res) => resolve(res.code || undefined),
          fail: () => resolve(undefined)
        })
      })
    }
    // #endif

    const response = await authApi.register.post({ ...params, wxCode })
    if (response.code !== 0) {
      throw new Error(response.message || 'register failed')
    }

    userStore.setSession(response.data.token)
    const studentsToBind =
      params.students && params.students.length > 0 ? params.students : [buildDefaultGuestStudent()]
    const bindResponse = await authApi.bindStudents.post(studentsToBind)
    if (bindResponse.code !== 0) {
      userStore.clearSession()
      throw new Error(bindResponse.message || 'bind student failed')
    }

    await completeLoginSession(response.data.token)
    return response.data
  }

  async function loginByWechatPhone(params: WechatPhoneLoginParams) {
    const response = await authApi.signinOrRegisterVx.post(params)
    if (response.code !== 0 || !response.data?.token) {
      throw new Error(response.message || 'wechat phone login failed')
    }

    userStore.setSession(response.data.token)
    if (response.data.isSignup) {
      const bindResponse = await authApi.bindStudents.post([buildDefaultGuestStudent()])
      if (bindResponse.code !== 0) {
        userStore.clearSession()
        throw new Error(bindResponse.message || 'bind student failed')
      }
    }

    const profileResponse = await authApi.verifyToken.post()
    if (profileResponse.code !== 0) {
      userStore.clearSession()
      throw new Error(profileResponse.message || 'verify token failed')
    }
    userStore.setProfile(profileResponse.data)
    await userStore.fetchStudents().catch(() => undefined)
    return response.data
  }

  async function logout() {
    try {
      let code = ''
      // #ifdef MP-WEIXIN
      code = await new Promise<string>((resolve) => {
        uni.login({
          provider: 'weixin',
          success: (res) => {
            resolve(res.code || '')
          },
          fail: () => {
            resolve('')
          }
        })
      })
      // #endif
      await authApi.signout.post(code ? { code } : undefined)
    } finally {
      userStore.clearSession()
    }
  }

  async function fetchProfile() {
    const response = await authApi.verifyToken.post()
    if (response.code === 0) {
      userStore.setProfile(response.data)
    }
    return response
  }

  /** 对齐旧首页 `loginByWx`：未登录时静默尝试 openid 登录。 */
  async function trySilentWechatLogin() {
    if (token.value) {
      return false
    }
    // #ifdef MP-WEIXIN
    const code = await new Promise<string | undefined>((resolve) => {
      uni.login({
        provider: 'weixin',
        success: (res) => resolve(res.code || undefined),
        fail: () => resolve(undefined)
      })
    })
    if (!code) {
      return false
    }
    try {
      const response = await authApi.signinOpenid.post({ code })
      if (response.code !== 0 || !response.data?.token) {
        return false
      }
      await completeLoginSession(response.data.token)
      return true
    } catch {
      return false
    }
    // #endif
    // #ifndef MP-WEIXIN
    return false
    // #endif
  }

  async function loginWithExternalToken(externalToken: string, studentIndex = 0) {
    userStore.clearSession()
    userStore.setSession(externalToken)
    await completeLoginSession(externalToken)
    const studentList = userStore.students
    if (studentIndex >= 0 && studentIndex < studentList.length) {
      userStore.switchStudent(studentList[studentIndex])
    }
  }

  async function restoreSession(force = false) {
    if (!token.value) {
      return
    }
    if (sessionRestorePromise) {
      return sessionRestorePromise
    }
    /** 60s 内不重复 verify-token，避免 Tab 切换频繁打接口 */
    if (!force && lastSessionRestoreAt > 0 && Date.now() - lastSessionRestoreAt < 60 * 1000) {
      return
    }

    sessionRestorePromise = (async () => {
      const response = await authApi.verifyToken.post()
      if (response.code === 0) {
        userStore.setProfile(response.data)
        await userStore.fetchStudents().catch(() => undefined)
        await userStore.fetchSchoolContentUnread().catch(() => undefined)
        lastSessionRestoreAt = Date.now()
        return
      }
      if (response.code !== -1) {
        // code=-1 多为网络/临时错误，保留 token 下次再试
        lastSessionRestoreAt = 0
        userStore.clearSession()
      }
    })().finally(() => {
      sessionRestorePromise = null
    })
    return sessionRestorePromise
  }

  return {
    token,
    profile,
    currentStudent,
    isLoggedIn,
    displayName,
    login,
    register,
    loginByVerificationCode,
    loginByWechat,
    loginByWechatPhone,
    logout,
    fetchProfile,
    trySilentWechatLogin,
    loginWithExternalToken,
    restoreSession,
    clearSession: userStore.clearSession,
    switchStudent: userStore.switchStudent
  }
}
