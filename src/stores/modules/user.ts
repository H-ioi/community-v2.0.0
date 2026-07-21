/**
 * 用户会话 store：token、资料、当前学生。
 */
import { principalColumnApi } from '@/api'
import { studentApi } from '@/api'
import type { StudentItem, UserProfile } from '@/types/modules/user'
import {
  clearAuthStorage,
  getCurrentStudent,
  getStudentList,
  getToken,
  setBindStudentList,
  setCurrentStudent,
  setStudentList,
  setToken
} from '@/utils/storage'
import { enrichStudentItem } from '@/utils/modules/student-status'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export const useUserStore = defineStore('user', () => {
  const token = ref(getToken())
  const profile = ref<UserProfile | null>(null)
  const students = ref<StudentItem[]>(getStudentList().map(enrichStudentItem))
  const storedStudent = getCurrentStudent()
  const currentStudent = ref<StudentItem | null>(
    storedStudent ? enrichStudentItem(storedStudent) : null
  )
  const schoolContentUnreadCount = ref(0)

  const isLoggedIn = computed(() => Boolean(token.value))
  /** 校园 Tab 入口：爱莎学生且 status=1（在读） */
  const canShowSchoolTab = computed(() => {
    const student = currentStudent.value
    if (!student) {
      return false
    }
    return Boolean(student.is_isa) && Number(student.status) === 1
  })
  const hasSchoolContentUnread = computed(() => schoolContentUnreadCount.value > 0)

  if (!currentStudent.value && students.value.length > 0) {
    currentStudent.value = students.value[0]
    setCurrentStudent(students.value[0])
  }

  function setSession(nextToken: string, nextProfile?: UserProfile | null) {
    token.value = nextToken
    setToken(nextToken)
    if (nextProfile !== undefined) {
      profile.value = nextProfile
    }
  }

  function setProfile(nextProfile: UserProfile | null) {
    profile.value = nextProfile
  }

  function setStudents(nextStudents: StudentItem[]) {
    const enriched = nextStudents.map(enrichStudentItem)
    students.value = enriched
    setStudentList(enriched)
    setBindStudentList(enriched)
    if (enriched.length === 0) {
      switchStudent(null)
      return
    }

    const currentId =
      currentStudent.value?.id ??
      currentStudent.value?.student_id ??
      currentStudent.value?.studentId ??
      currentStudent.value?.admission_no ??
      currentStudent.value?.admissonNo
    const matched = enriched.find((student) => {
      const studentId =
        student.id ??
        student.student_id ??
        student.studentId ??
        student.admission_no ??
        student.admissonNo
      return (
        currentId !== undefined &&
        studentId !== undefined &&
        String(studentId) === String(currentId)
      )
    })
    switchStudent(matched ?? enriched[0])
  }

  function switchStudent(student: StudentItem | null) {
    currentStudent.value = student ? enrichStudentItem(student) : null
    schoolContentUnreadCount.value = 0
    uni.setStorageSync('cm_school_content_unread_count', 0)
    setCurrentStudent(student)
  }

  async function fetchStudents() {
    const response = await studentApi.list.get()
    if (response.code !== 0) {
      throw new Error(response.message || 'fetch students failed')
    }
    setStudents(Array.isArray(response.data) ? response.data : [])
    return response.data
  }

  async function fetchSchoolContentUnread() {
    schoolContentUnreadCount.value = 0
    const student = currentStudent.value
    const admissionNo = student?.admission_no ?? student?.admissonNo
    // search_type=4：校园动态未读，仅在读爱莎学生查询
    if (!student || !canShowSchoolTab.value || !admissionNo) {
      return 0
    }

    const response = await principalColumnApi.schoolContentUnread.get({
      admission_no: String(admissionNo),
      search_type: 4
    })
    if (response.code !== 0) {
      return 0
    }

    const unreadItem = Array.isArray(response.data) ? response.data[0] : null
    schoolContentUnreadCount.value = Number(unreadItem?.unreadCount ?? 0)
    uni.setStorageSync('cm_school_content_unread_count', schoolContentUnreadCount.value)
    return schoolContentUnreadCount.value
  }

  function clearSession() {
    token.value = ''
    profile.value = null
    students.value = []
    currentStudent.value = null
    schoolContentUnreadCount.value = 0
    uni.removeStorageSync('cm_school_content_unread_count')
    clearAuthStorage()
  }

  return {
    token,
    profile,
    students,
    currentStudent,
    schoolContentUnreadCount,
    isLoggedIn,
    canShowSchoolTab,
    hasSchoolContentUnread,
    setSession,
    setProfile,
    setStudents,
    switchStudent,
    fetchStudents,
    fetchSchoolContentUnread,
    clearSession
  }
})
