/**
 * 考勤域接口：出入校园、请假、放行条（ISA Gateway）。
 */
import type { ApiResponse } from '@/types/modules/http'
import type {
  AttendanceApiObjectPayload,
  AttendanceCancelLeavePayload,
  AttendanceEntranceDetail,
  AttendanceEntranceGroup,
  AttendanceEntranceRecord,
  AttendanceEntranceResultsPayload,
  AttendanceLeaveDetail,
  AttendanceLeaveRecord,
  AttendanceLeaveSubmitPayload,
  AttendanceMutationResult,
  AttendancePageQuery,
  AttendancePagedPayload,
  AttendanceReleaseDetail,
  AttendanceReleaseRecord
} from '@/types/modules/attendance'
import { ISA_BASE } from '@/utils/api-endpoints'
import { uploadFileWithPrefix } from '@/utils/modules/file-upload'
import { request } from '@/utils/request'

const communityAttendanceBase = `${ISA_BASE}/isacommunity/attendance`
const mobileAttendanceBase = `${ISA_BASE}/attendance/mobile`

const isaRawOptions = {
  noEncrypt: true as const,
  authMode: 'raw' as const
}

function getPagedRecords<T>(payload: unknown): T[] {
  if (!payload || typeof payload !== 'object') {
    return []
  }

  const body = payload as Record<string, unknown>
  if (Array.isArray(body.records)) {
    return body.records as T[]
  }

  const nested = body.data
  if (nested && typeof nested === 'object') {
    const data = nested as Record<string, unknown>
    if (Array.isArray(data.records)) {
      return data.records as T[]
    }
  }

  return []
}

function parseEntranceGroups(payload: unknown): AttendanceEntranceGroup[] {
  if (!payload || typeof payload !== 'object') {
    return []
  }

  const body = payload as Record<string, unknown>
  let results = body.results
  if ((!results || typeof results !== 'object') && body.data && typeof body.data === 'object') {
    results = (body.data as Record<string, unknown>).results
  }

  if (!results || typeof results !== 'object' || Array.isArray(results)) {
    return []
  }

  return Object.keys(results).map((date) => {
    const list = (results as Record<string, AttendanceEntranceRecord[]>)[date]
    return {
      date,
      list: Array.isArray(list) ? list : []
    }
  })
}

const attendanceApi = {
  entranceRecords: {
    url: `${communityAttendanceBase}/union/student/results`,
    name: '出入记录',
    get: async function (
      this: { url: string },
      personCode: string,
      page: AttendancePageQuery
    ): Promise<ApiResponse<AttendanceEntranceGroup[]>> {
      const response = await request<AttendanceEntranceResultsPayload>({
        url: this.url,
        method: 'GET',
        data: { personCode, ...page },
        ...isaRawOptions
      })

      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: [] as AttendanceEntranceGroup[]
        }
      }

      return {
        code: 0,
        message: 'ok',
        data: parseEntranceGroups(response.data)
      }
    }
  },

  leaveRecords: {
    name: '请假记录',
    get: async (
      admissionNo: string,
      page: AttendancePageQuery
    ): Promise<ApiResponse<AttendanceLeaveRecord[]>> => {
      const response = await request<AttendancePagedPayload<AttendanceLeaveRecord>>({
        url: `${mobileAttendanceBase}/holiday-list/${encodeURIComponent(admissionNo)}`,
        method: 'GET',
        data: page,
        ...isaRawOptions
      })

      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: [] as AttendanceLeaveRecord[]
        }
      }

      return {
        code: 0,
        message: 'ok',
        data: getPagedRecords<AttendanceLeaveRecord>(response.data)
      }
    }
  },

  releaseRecords: {
    name: '放行条记录',
    get: async (
      admissionNo: string,
      page: AttendancePageQuery
    ): Promise<ApiResponse<AttendanceReleaseRecord[]>> => {
      const response = await request<AttendancePagedPayload<AttendanceReleaseRecord>>({
        url: `${mobileAttendanceBase}/release-list/${encodeURIComponent(admissionNo)}`,
        method: 'GET',
        data: page,
        ...isaRawOptions
      })

      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: [] as AttendanceReleaseRecord[]
        }
      }

      return {
        code: 0,
        message: 'ok',
        data: getPagedRecords<AttendanceReleaseRecord>(response.data)
      }
    }
  },

  cancelLeaveBack: {
    name: '撤回请假',
    get: (procId: string, holidayId: string) => {
      return request<AttendanceMutationResult>({
        url: `${mobileAttendanceBase}/holiday/back/${encodeURIComponent(procId)}/${encodeURIComponent(holidayId)}`,
        method: 'GET',
        ...isaRawOptions
      })
    }
  },

  entranceDetail: {
    url: `${communityAttendanceBase}/union/access/details`,
    name: '出入详情',
    get: async function (
      this: { url: string },
      admissionNo: string,
      recordId: string
    ): Promise<ApiResponse<AttendanceEntranceDetail | null>> {
      const response = await request<AttendanceApiObjectPayload<AttendanceEntranceDetail>>({
        url: this.url,
        method: 'GET',
        data: { admission_no: admissionNo, recordId },
        ...isaRawOptions
      })

      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: null as AttendanceEntranceDetail | null
        }
      }

      const payload = response.data
      let detail: AttendanceEntranceDetail | null = null
      if (payload && typeof payload === 'object') {
        const body = payload as Record<string, unknown>
        const nested = body.data
        if (nested && typeof nested === 'object') {
          const data = nested as Record<string, unknown>
          const result = data.result
          detail = (
            result && typeof result === 'object' ? result : nested
          ) as AttendanceEntranceDetail
        } else {
          detail = body as AttendanceEntranceDetail
        }
      }

      return { code: 0, message: 'ok', data: detail }
    }
  },

  releaseDetail: {
    name: '放行条详情',
    get: async (id: string | number): Promise<ApiResponse<AttendanceReleaseDetail | null>> => {
      const response = await request<AttendanceApiObjectPayload<AttendanceReleaseDetail>>({
        url: `${mobileAttendanceBase}/pass/${encodeURIComponent(String(id))}`,
        method: 'GET',
        ...isaRawOptions
      })

      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: null as AttendanceReleaseDetail | null
        }
      }

      const payload = response.data
      let detail: AttendanceReleaseDetail | null = null
      if (payload && typeof payload === 'object') {
        const body = payload as Record<string, unknown>
        detail = (
          body.data && typeof body.data === 'object' ? body.data : body
        ) as AttendanceReleaseDetail
      }

      return { code: 0, message: 'ok', data: detail }
    }
  },

  leaveDetail: {
    name: '请假详情',
    get: async (id: string | number): Promise<ApiResponse<AttendanceLeaveDetail | null>> => {
      const response = await request<AttendanceApiObjectPayload<AttendanceLeaveDetail>>({
        url: `${mobileAttendanceBase}/holiday/${encodeURIComponent(String(id))}`,
        method: 'GET',
        ...isaRawOptions
      })

      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: null as AttendanceLeaveDetail | null
        }
      }

      const payload = response.data
      let detail: AttendanceLeaveDetail | null = null
      if (payload && typeof payload === 'object') {
        const body = payload as Record<string, unknown>
        detail = (
          body.data && typeof body.data === 'object' ? body.data : body
        ) as AttendanceLeaveDetail
      }

      return { code: 0, message: 'ok', data: detail }
    }
  },

  cancelLeave: {
    url: `${mobileAttendanceBase}/holiday/save-holiday-return`,
    name: '提交撤销请假',
    post: function (this: { url: string }, payload: AttendanceCancelLeavePayload) {
      return request<AttendanceMutationResult>({
        url: this.url,
        method: 'POST',
        data: payload,
        ...isaRawOptions
      })
    }
  },

  submitLeave: {
    url: `${mobileAttendanceBase}/holiday/save`,
    name: '提交请假',
    post: function (this: { url: string }, payload: AttendanceLeaveSubmitPayload) {
      return request<AttendanceMutationResult>({
        url: this.url,
        method: 'POST',
        data: payload,
        ...isaRawOptions
      })
    }
  },

  uploadLeaveAttachment: {
    name: '上传请假附件',
    post: (filePath: string) => uploadFileWithPrefix(filePath, 'attendance_upload')
  }
}

export default attendanceApi
