/**
 * 课程表（legacy `/timetable`）。
 * 需 pupil_id + admission_no + school_id 三元组查询。
 */
import type { ApiResponse } from '@/types/modules/http'
import type {
  ContactTeacherEmailQuery,
  ContactTeacherSendPayload,
  TimetableLesson,
  TimetableListPayload,
  TimetableQuery,
  TimetableSendRecordPayload,
  TimetableTeacherEmailPayload
} from '@/types/modules/timetable'
import { API_LEGACY_BASE_URL, JAVA_BASE } from '@/utils/api-endpoints'
import { legacyNoEncryptOptions } from '@/utils/modules/api-request-options'
import { request } from '@/utils/request'

const legacyBase = API_LEGACY_BASE_URL
const javaBase = JAVA_BASE

function buildTimetableQuery(params: TimetableQuery): string {
  return [
    `pupil_id=${encodeURIComponent(String(params.pupil_id))}`,
    `admission_no=${encodeURIComponent(params.admission_no)}`,
    `school_id=${encodeURIComponent(params.school_id)}`,
    'noEncrypt=true'
  ].join('&')
}

const timetableApi = {
  timeTable: {
    name: '课程表',
    get: async (params: TimetableQuery): Promise<ApiResponse<TimetableLesson[]>> => {
      const response = await request<TimetableListPayload>({
        url: `${legacyBase}/timetable?${buildTimetableQuery(params)}`,
        method: 'GET',
        ...legacyNoEncryptOptions()
      })

      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: [] as TimetableLesson[]
        }
      }

      const payload = response.data
      if (Array.isArray(payload)) {
        return { code: 0, message: 'ok', data: payload as TimetableLesson[] }
      }

      if (payload && typeof payload === 'object' && 'data' in payload) {
        const list = (payload as { data?: unknown }).data
        return {
          code: 0,
          message: 'ok',
          data: Array.isArray(list) ? (list as TimetableLesson[]) : []
        }
      }

      return { code: 0, message: 'ok', data: [] as TimetableLesson[] }
    }
  },

  teacherEmail: {
    name: '任课教师邮箱',
    get: async (params: ContactTeacherEmailQuery): Promise<ApiResponse<string>> => {
      const query = [
        `admission_no=${encodeURIComponent(params.admission_no)}`,
        `class_name=${encodeURIComponent(params.class_name)}`,
        `teacher_name=${encodeURIComponent(params.teacher_name)}`
      ].join('&')

      const response = await request<TimetableTeacherEmailPayload>({
        url: `${javaBase}/timeTable/teacher-email?${query}`,
        method: 'GET',
        ...legacyNoEncryptOptions()
      })

      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: ''
        }
      }

      const payload = response.data
      if (typeof payload === 'string') {
        return { code: 0, message: 'ok', data: payload }
      }

      if (payload && typeof payload === 'object') {
        const body = payload as Record<string, unknown>
        const result = body.result
        if (result && typeof result === 'object') {
          const typed = result as { type?: string; data?: unknown }
          if (typed.type === 'SUCCESS' && typed.data && typeof typed.data === 'object') {
            const nested = typed.data as { data?: unknown }
            if (typeof nested.data === 'string') {
              return { code: 0, message: 'ok', data: nested.data }
            }
          }
        }
        if ('data' in body && typeof body.data === 'string') {
          return { code: 0, message: 'ok', data: body.data }
        }
      }

      return { code: 0, message: 'ok', data: '' }
    }
  },

  sendTeacherRecord: {
    name: '联系任课教师',
    get: async (params: ContactTeacherSendPayload): Promise<ApiResponse<boolean>> => {
      const query = [
        `admission_no=${encodeURIComponent(params.admission_no)}`,
        `class_name=${encodeURIComponent(params.class_name)}`,
        `teacher_name=${encodeURIComponent(params.teacher_name)}`,
        `content=${encodeURIComponent(params.content)}`,
        `teacher_email=${encodeURIComponent(params.teacher_email)}`,
        `parent_id=${encodeURIComponent(String(params.parent_id))}`
      ].join('&')

      const response = await request<TimetableSendRecordPayload>({
        url: `${javaBase}/timeTable/save-send-record?${query}`,
        method: 'GET',
        ...legacyNoEncryptOptions()
      })

      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: false
        }
      }

      const payload = response.data
      if (payload === 'success') {
        return { code: 0, message: 'ok', data: true }
      }

      if (payload && typeof payload === 'object') {
        const body = payload as Record<string, unknown>
        if (body.result === 'success') {
          return { code: 0, message: 'ok', data: true }
        }
      }

      return {
        code: -1,
        message: 'send failed',
        data: false
      }
    }
  }
}

export default timetableApi
