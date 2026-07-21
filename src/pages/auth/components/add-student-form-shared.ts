import type { StudentSearchResult } from '@/types/modules/user'

export const StudentType = {
  isa: 1,
  notIsa: 2,
  adult: 3
} as const

export type StudentTypeValue = (typeof StudentType)[keyof typeof StudentType]

export interface AddStudentForm {
  id: number
  studentType: StudentTypeValue
  isa: { admissionNo: string; info: StudentSearchResult | null }
  notIsa: { name: string; gender: number; birth: string; school: string }
  adult: { name: string; gender: number; isIsaParent: number }
}

export type PickerChangeEvent = { detail: { value: string | number } }
export type DatePickerChangeEvent = { detail: { value: string } }
