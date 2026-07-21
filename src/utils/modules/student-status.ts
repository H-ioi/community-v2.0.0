import type { StudentItem } from '@/types/modules/user'

const STUDENT_STATUS_ALIVE = 1
export const STUDENT_STATUS_LEAVE = 0

/** 对齐旧 Common.js：在校生 = 爱莎学生且在读。 */
export function isStudentInSchool(student: StudentItem | null | undefined): boolean {
  if (!student) {
    return false
  }
  if (student.inSchool != null) {
    return Boolean(student.inSchool)
  }
  return Boolean(student.is_isa) && Number(student.status) === STUDENT_STATUS_ALIVE
}

export function enrichStudentItem(student: StudentItem): StudentItem {
  return {
    ...student,
    inSchool: isStudentInSchool(student)
  }
}
