/**
 * 学生上下文公共编排：当前学生、绑定学生列表与旧校园动态显隐规则。
 */
import { useUserStore } from '@/stores/modules/user'
import { storeToRefs } from 'pinia'

export function useStudentContext() {
  const userStore = useUserStore()
  const { students, currentStudent, canShowSchoolTab, hasSchoolContentUnread } =
    storeToRefs(userStore)

  return {
    students,
    currentStudent,
    canShowSchoolTab,
    hasSchoolContentUnread,
    fetchStudents: userStore.fetchStudents,
    fetchSchoolContentUnread: userStore.fetchSchoolContentUnread,
    switchStudent: userStore.switchStudent
  }
}
