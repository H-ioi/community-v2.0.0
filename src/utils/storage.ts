/**
 * 会话与学生上下文本地持久化（cm_* 前缀）。
 * 与 user store 同步；登出时 `clearAuthStorage` 一并清除。
 */
import type { StudentItem } from '@/types/modules/user'

const TOKEN_KEY = 'cm_token'
const CURRENT_STUDENT_KEY = 'cm_current_student'
const STUDENT_LIST_KEY = 'cm_student_list'
const BIND_STUDENT_LIST_KEY = 'cm_bind_student_list'
const SHOW_TOURIST_KEY = 'cm_show_tourist'
const REDIRECT_KEY = 'cm_auth_redirect'
const NAV_DIRECTION_KEY = 'cm_nav_direction'
const ATTENDANCE_RESTORE_TAB_KEY = 'cm_attendance_restore_tab'

export type NavDirection = 'forward' | 'back'

export type AttendanceRestoreTab = 'entrance' | 'leave' | 'release'

export function getToken(): string {
  return uni.getStorageSync(TOKEN_KEY) || ''
}

export function setToken(token: string) {
  if (token) {
    uni.setStorageSync(TOKEN_KEY, token)
    return
  }
  uni.removeStorageSync(TOKEN_KEY)
}

export function getCurrentStudent(): StudentItem | null {
  const raw = uni.getStorageSync(CURRENT_STUDENT_KEY)
  return raw || null
}

export function setCurrentStudent(student: StudentItem | null) {
  if (student) {
    uni.setStorageSync(CURRENT_STUDENT_KEY, student)
    return
  }
  uni.removeStorageSync(CURRENT_STUDENT_KEY)
}

export function getStudentList(): StudentItem[] {
  const raw = uni.getStorageSync(STUDENT_LIST_KEY)
  return Array.isArray(raw) ? raw : []
}

export function setStudentList(students: StudentItem[]) {
  if (students.length > 0) {
    uni.setStorageSync(STUDENT_LIST_KEY, students)
    return
  }
  uni.removeStorageSync(STUDENT_LIST_KEY)
}

/** 对齐旧 `bindStudentList`：from-parent 原始绑定列表，供游客提示判断。 */
export function getBindStudentList(): StudentItem[] {
  const raw = uni.getStorageSync(BIND_STUDENT_LIST_KEY)
  return Array.isArray(raw) ? raw : []
}

export function setBindStudentList(students: StudentItem[]) {
  if (students.length > 0) {
    uni.setStorageSync(BIND_STUDENT_LIST_KEY, students)
    return
  }
  uni.removeStorageSync(BIND_STUDENT_LIST_KEY)
}

export function getShowTouristFlag(): boolean {
  return Boolean(uni.getStorageSync(SHOW_TOURIST_KEY))
}

export function setShowTouristFlag(shown: boolean) {
  if (shown) {
    uni.setStorageSync(SHOW_TOURIST_KEY, true)
    return
  }
  uni.removeStorageSync(SHOW_TOURIST_KEY)
}

export function getRedirectPath(): string {
  return uni.getStorageSync(REDIRECT_KEY) || ''
}

export function setRedirectPath(path: string) {
  if (path) {
    uni.setStorageSync(REDIRECT_KEY, path)
    return
  }
  uni.removeStorageSync(REDIRECT_KEY)
}

export function setNavDirection(direction: NavDirection) {
  uni.setStorageSync(NAV_DIRECTION_KEY, direction)
}

/** 读取并清除导航方向；供页面入场动效消费。custom-tab-bar 登录拦截也会写入同一 key。 */
export function consumeNavDirection(): NavDirection {
  const value = uni.getStorageSync(NAV_DIRECTION_KEY)
  uni.removeStorageSync(NAV_DIRECTION_KEY)
  return value === 'back' ? 'back' : 'forward'
}

/** 请假/销假子页提交成功后回考勤首页时恢复子 Tab。 */
export function setAttendanceRestoreTab(tab: AttendanceRestoreTab) {
  uni.setStorageSync(ATTENDANCE_RESTORE_TAB_KEY, tab)
}

export function consumeAttendanceRestoreTab(): AttendanceRestoreTab | null {
  const value = uni.getStorageSync(ATTENDANCE_RESTORE_TAB_KEY)
  uni.removeStorageSync(ATTENDANCE_RESTORE_TAB_KEY)
  if (value === 'entrance' || value === 'leave' || value === 'release') {
    return value
  }
  return null
}

export function clearAuthStorage() {
  setToken('')
  setCurrentStudent(null)
  setStudentList([])
  setBindStudentList([])
  setShowTouristFlag(false)
  setRedirectPath('')
}
