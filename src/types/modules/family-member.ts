export interface FamilyMemberStudent {
  studentName?: string
  studentId?: string | number
  admissonNo?: string
  grade?: string
  school?: string
}

export interface FamilyMemberItem {
  familymembersId?: string | number
  relationships?: string
  telephoneNumber?: string
  commonFamilymembersStudentDTOList?: FamilyMemberStudent[]
}

export interface FamilyMemberListResult {
  parentId?: string | number
  masterTelephoneNumber?: string
  masterRelationships?: string
  commonFamilymembersDTOList?: FamilyMemberItem[]
  commonFamilymembersStudentDTOList?: FamilyMemberStudent[]
}

export interface FamilyMemberFormPayload {
  relationships: string
  telephoneNumber: string
  parentId?: string | number
  familymembersId?: string | number
  studentIds: Array<string | number>
}

/** java `/auth/*` 常见 result.data 嵌套 */
export type FamilyMemberJavaAuthPayload<T> = T | { data?: T } | { result?: { data?: T } }

/** add/edit/del 响应 result.success */
export interface FamilyMemberMutationResult {
  success?: boolean
  msg?: string
  message?: string
}

export type FamilyMemberMutationPayload =
  { result?: FamilyMemberMutationResult } | FamilyMemberMutationResult

/** get-addstudentsList — result.data 可能为 JSON 字符串或数组 */
export type FamilyMemberStudentListPayload =
  FamilyMemberStudent[] | string | { result?: { data?: unknown }; data?: unknown }

export interface FamilyMemberBindStudentPayload {
  is_isa: boolean
  admission_no: string
}
