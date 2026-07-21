/**
 * 成绩查询（java `/grade/*`）。
 * 响应体可能为 `{ result: { type, data } }` 或直接数组，由 `unwrapGradePayload` 统一提取。
 */
import type { ApiResponse } from '@/types/modules/http'
import type {
  GradeAcademicYear,
  GradeApiPayload,
  GradeDetailQuery,
  GradeStudentGradesPayload,
  GradeStudentInfo,
  GradeStudentQuery
} from '@/types/modules/grade'
import { JAVA_BASE } from '@/utils/api-endpoints'
import { legacyNoEncryptOptions } from '@/utils/modules/api-request-options'
import { request } from '@/utils/request'

const base = `${JAVA_BASE}/grade`

function unwrapGradePayload<T>(payload: unknown): T | null {
  if (!payload || typeof payload !== 'object') {
    return null
  }

  const body = payload as Record<string, unknown>
  const result = body.result
  if (result && typeof result === 'object') {
    const typed = result as { type?: string; data?: T }
    if (typed.type === 'SUCCESS' || typed.data !== undefined) {
      return typed.data ?? null
    }
  }

  if ('type' in body && body.type === 'SUCCESS' && 'data' in body) {
    return body.data as T
  }

  if (Array.isArray(body)) {
    return body as T
  }

  if ('data' in body) {
    return body.data as T
  }

  return payload as T
}

function buildQuery(params: GradeStudentQuery): string {
  return `admission_no=${encodeURIComponent(params.admission_no)}`
}

function buildGradeDetailQuery(params: GradeDetailQuery): string {
  const termId = params.term_id ?? ''
  return [
    `academic_id=${encodeURIComponent(String(params.academic_id))}`,
    `term_id=${encodeURIComponent(String(termId))}`,
    `admission_no=${encodeURIComponent(params.admission_no)}`
  ].join('&')
}

const gradeApi = {
  studentInfo: {
    name: '学生成绩概览',
    get: async (params: GradeStudentQuery): Promise<ApiResponse<GradeStudentInfo | null>> => {
      const response = await request<GradeApiPayload<GradeStudentInfo[]>>({
        url: `${base}/student-infos?${buildQuery(params)}`,
        method: 'GET',
        ...legacyNoEncryptOptions()
      })

      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: null as GradeStudentInfo | null
        }
      }

      const list = unwrapGradePayload<GradeStudentInfo[]>(response.data)
      return {
        code: 0,
        message: 'ok',
        data: Array.isArray(list) && list.length > 0 ? list[0] : null
      }
    }
  },

  studentYears: {
    name: '学年列表',
    get: async (params: GradeStudentQuery): Promise<ApiResponse<GradeAcademicYear[]>> => {
      const response = await request<GradeApiPayload<GradeAcademicYear[]>>({
        url: `${base}/student-years?${buildQuery(params)}`,
        method: 'GET',
        ...legacyNoEncryptOptions()
      })

      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: [] as GradeAcademicYear[]
        }
      }

      const list = unwrapGradePayload<GradeAcademicYear[]>(response.data)
      return {
        code: 0,
        message: 'ok',
        data: Array.isArray(list) ? list : []
      }
    }
  },

  studentGrades: {
    name: '学期成绩',
    get: async (
      params: GradeDetailQuery
    ): Promise<ApiResponse<GradeStudentGradesPayload | null>> => {
      const response = await request<GradeApiPayload<GradeStudentGradesPayload>>({
        url: `${base}/student-grades?${buildGradeDetailQuery(params)}`,
        method: 'GET',
        ...legacyNoEncryptOptions()
      })

      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: null as GradeStudentGradesPayload | null
        }
      }

      const payload = unwrapGradePayload<GradeStudentGradesPayload>(response.data)
      return {
        code: 0,
        message: 'ok',
        data: payload
      }
    }
  }
}

export default gradeApi
