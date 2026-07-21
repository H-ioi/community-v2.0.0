import type { StudentItem } from '@/types/modules/user'

export function resolveStudentSchoolExternId(student: StudentItem | null | undefined): string {
  if (!student) {
    return ''
  }
  const school = student.school
  if (school && typeof school === 'object') {
    const record = school as { extern_id?: string; externId?: string }
    const externId = record.extern_id ?? record.externId
    if (externId != null && String(externId).trim() !== '') {
      return String(externId).trim()
    }
  }
  const root = student as { extern_id?: string; externId?: string }
  const fallback = root.extern_id ?? root.externId
  return fallback != null ? String(fallback).trim() : ''
}
