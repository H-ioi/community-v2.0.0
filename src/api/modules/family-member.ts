/**
 * 家庭成员绑定（java `/auth/*`）。
 * 增删改响应包在 `result` 内，需 `unwrapJavaAuthResult` / `unwrapJavaAuthMutation` 解包。
 */
import { request } from '@/utils/request'
import type {
  FamilyMemberFormPayload,
  FamilyMemberJavaAuthPayload,
  FamilyMemberListResult,
  FamilyMemberMutationPayload,
  FamilyMemberStudent,
  FamilyMemberStudentListPayload
} from '@/types/modules/family-member'

const AUTH_BASE = `${import.meta.env.VITE_API_JAVA_BASE_URL}/auth`

function unwrapJavaAuthResult<T>(payload: unknown): T | null {
  if (!payload || typeof payload !== 'object') {
    return null
  }

  const body = payload as Record<string, unknown>
  const result = body.result
  if (result && typeof result === 'object' && 'data' in result) {
    return (result as { data: T }).data
  }

  if ('data' in body) {
    return body.data as T
  }

  return payload as T
}

/** 对齐旧 `res.data.result.data`：支持 result.data 为数组、DTO 或 JSON 字符串 */
function extractJavaAuthStudentPayload(payload: unknown): unknown {
  if (payload == null) {
    return null
  }

  if (typeof payload === 'string') {
    const trimmed = payload.trim()
    if (!trimmed) {
      return null
    }
    try {
      return extractJavaAuthStudentPayload(JSON.parse(trimmed))
    } catch {
      return null
    }
  }

  if (Array.isArray(payload)) {
    return payload
  }

  if (typeof payload !== 'object') {
    return null
  }

  const body = payload as Record<string, unknown>
  const result = body.result
  if (result && typeof result === 'object') {
    if (Array.isArray(result)) {
      return result
    }
    const resultBody = result as Record<string, unknown>
    if ('data' in resultBody) {
      return extractJavaAuthStudentPayload(resultBody.data)
    }
  }

  if ('data' in body) {
    return extractJavaAuthStudentPayload(body.data)
  }

  return payload
}

function unwrapJavaAuthMutation(payload: unknown): { success: boolean; message: string } {
  if (!payload || typeof payload !== 'object') {
    return { success: false, message: '' }
  }

  const body = payload as Record<string, unknown>
  const result = body.result
  if (result && typeof result === 'object') {
    const mutation = result as { success?: boolean; msg?: string; message?: string }
    return {
      success: Boolean(mutation.success),
      message: String(mutation.msg ?? mutation.message ?? '')
    }
  }

  return { success: false, message: '' }
}

function buildAuthQuery(params: Record<string, unknown>): string {
  const parts: string[] = []

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) {
      return
    }

    if (Array.isArray(value)) {
      value.forEach((item) => {
        parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(item))}`)
      })
      return
    }

    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
  })

  return parts.join('&')
}

function normalizeFamilyMemberStudent(raw: unknown): FamilyMemberStudent | null {
  if (!raw || typeof raw !== 'object') {
    return null
  }
  const item = raw as Record<string, unknown>
  const studentName = String(
    item.studentName ??
      item.student_name ??
      item.name ??
      item.en_name ??
      item.enName ??
      item.cn_name ??
      item.cnName ??
      ''
  ).trim()
  const admissonNo = String(
    item.admissonNo ??
      item.admissionNo ??
      item.admission_no ??
      item.admisson_no ??
      item.registration_no ??
      ''
  ).trim()
  const studentId = item.studentId ?? item.student_id
  if (
    !studentName &&
    !admissonNo &&
    (studentId === undefined || studentId === null || studentId === '')
  ) {
    return null
  }
  return {
    studentName: studentName || undefined,
    studentId:
      studentId === undefined || studentId === null || studentId === ''
        ? undefined
        : (studentId as string | number),
    admissonNo: admissonNo || undefined,
    grade: String(item.grade ?? item.year_group ?? '').trim() || undefined,
    school: String(item.school ?? item.schoolName ?? '').trim() || undefined
  }
}

function extractStudentArray(payload: unknown): unknown[] {
  const resolved = extractJavaAuthStudentPayload(payload)
  if (Array.isArray(resolved)) {
    return resolved
  }
  if (!resolved || typeof resolved !== 'object') {
    return []
  }
  const record = resolved as Record<string, unknown>
  for (const key of [
    'commonFamilymembersStudentDTOList',
    'list',
    'students',
    'records',
    'rows',
    'items',
    'data'
  ]) {
    const value = record[key]
    if (Array.isArray(value)) {
      return value
    }
  }
  return []
}

function normalizeFamilyMemberStudentList(payload: unknown): FamilyMemberStudent[] {
  return extractStudentArray(payload)
    .map((item) => normalizeFamilyMemberStudent(item))
    .filter((item): item is FamilyMemberStudent => item !== null)
}

export default {
  list: {
    url: `${AUTH_BASE}/get-familymembersList/`,
    name: '家庭成员列表',
    async get(this: { url: string }, telephoneNumber: string) {
      if (!telephoneNumber) {
        return { code: 0, message: 'ok', data: null as FamilyMemberListResult | null }
      }

      const response = await request<FamilyMemberJavaAuthPayload<FamilyMemberListResult>>({
        url: this.url,
        method: 'GET',
        data: { telephoneNumber },
        platform: 'legacy',
        authMode: 'raw'
      })

      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: null as FamilyMemberListResult | null
        }
      }

      const result = unwrapJavaAuthResult<FamilyMemberListResult>(response.data)
      if (result?.commonFamilymembersStudentDTOList) {
        result.commonFamilymembersStudentDTOList = normalizeFamilyMemberStudentList(
          result.commonFamilymembersStudentDTOList
        )
      }
      if (result?.commonFamilymembersDTOList) {
        result.commonFamilymembersDTOList = result.commonFamilymembersDTOList.map((member) => ({
          ...member,
          commonFamilymembersStudentDTOList: member.commonFamilymembersStudentDTOList
            ? normalizeFamilyMemberStudentList(member.commonFamilymembersStudentDTOList)
            : member.commonFamilymembersStudentDTOList
        }))
      }

      return {
        code: 0,
        message: 'ok',
        data: result
      }
    }
  },

  studentAllList: {
    url: `${AUTH_BASE}/get-addstudentsList/`,
    name: '主号关联学生',
    async get(this: { url: string }, telephoneNumber: string) {
      if (!telephoneNumber) {
        return { code: 0, message: 'ok', data: [] as FamilyMemberStudent[] }
      }

      const response = await request<FamilyMemberStudentListPayload>({
        url: this.url,
        method: 'GET',
        data: { telephoneNumber },
        platform: 'legacy',
        authMode: 'raw'
      })

      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: [] as FamilyMemberStudent[]
        }
      }

      const raw = extractJavaAuthStudentPayload(response.data)
      const data = normalizeFamilyMemberStudentList(raw ?? response.data)
      return {
        code: 0,
        message: 'ok',
        data
      }
    }
  },

  memberStudentIds: {
    url: `${AUTH_BASE}/get-studentIdList`,
    name: '成员已关联学生 ID',
    async get(this: { url: string }, familymembersId: string | number) {
      const response = await request<FamilyMemberJavaAuthPayload<Array<string | number>>>({
        url: this.url,
        method: 'GET',
        data: { familymembersId },
        platform: 'legacy',
        authMode: 'raw'
      })

      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: [] as Array<string | number>
        }
      }

      const data = unwrapJavaAuthResult<Array<string | number>>(response.data)
      return {
        code: 0,
        message: 'ok',
        data: Array.isArray(data) ? data : []
      }
    }
  },

  add: {
    url: `${AUTH_BASE}/add-familymembers/`,
    name: '新增家庭成员',
    async get(this: { url: string }, payload: FamilyMemberFormPayload) {
      const query = buildAuthQuery({
        relationships: payload.relationships,
        telephoneNumber: payload.telephoneNumber,
        parentId: payload.parentId,
        studentIds: payload.studentIds
      })

      const response = await request<FamilyMemberMutationPayload>({
        url: `${this.url}?${query}`,
        method: 'GET',
        platform: 'legacy',
        authMode: 'raw'
      })

      if (response.code !== 0) {
        return { code: response.code, message: response.message, data: false }
      }

      const mutation = unwrapJavaAuthMutation(response.data)
      return {
        code: mutation.success ? 0 : -1,
        message: mutation.message,
        data: mutation.success
      }
    }
  },

  edit: {
    url: `${AUTH_BASE}/edit-familymembers/`,
    name: '编辑家庭成员',
    async get(this: { url: string }, payload: FamilyMemberFormPayload) {
      const query = buildAuthQuery({
        relationships: payload.relationships,
        telephoneNumber: payload.telephoneNumber,
        parentId: payload.parentId,
        familymembersId: payload.familymembersId,
        studentIds: payload.studentIds
      })

      const response = await request<FamilyMemberMutationPayload>({
        url: `${this.url}?${query}`,
        method: 'GET',
        platform: 'legacy',
        authMode: 'raw'
      })

      if (response.code !== 0) {
        return { code: response.code, message: response.message, data: false }
      }

      const mutation = unwrapJavaAuthMutation(response.data)
      return {
        code: mutation.success ? 0 : -1,
        message: mutation.message,
        data: mutation.success
      }
    }
  },

  remove: {
    url: `${AUTH_BASE}/del-familymembers`,
    name: '删除家庭成员',
    async get(this: { url: string }, familymembersId: string | number) {
      const response = await request<FamilyMemberMutationPayload>({
        url: this.url,
        method: 'GET',
        data: { familymembersId },
        platform: 'legacy',
        authMode: 'raw'
      })

      if (response.code !== 0) {
        return { code: response.code, message: response.message, data: false }
      }

      const mutation = unwrapJavaAuthMutation(response.data)
      return {
        code: mutation.success ? 0 : -1,
        message: mutation.message,
        data: mutation.success
      }
    }
  }
}
