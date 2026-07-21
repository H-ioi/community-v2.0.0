/**
 * 校医域：login 基址 health-info + ISA miniapp 医疗数据/就诊记录。
 */
import type { ApiResponse } from '@/types/modules/http'
import type {
  ClinicAnnualHealthExam,
  ClinicAnnualHealthExamPayload,
  ClinicApiListPayload,
  ClinicApiObjectPayload,
  ClinicBasicMedicalInfo,
  ClinicDiseaseSetting,
  ClinicDiseaseSubmit,
  ClinicHealthInfo,
  ClinicHealthInfoListPayload,
  ClinicMedicalAttachment,
  ClinicMedicalDataStatus,
  ClinicMedicationApplication,
  ClinicMedicationReportPayload,
  ClinicMutationResult,
  ClinicSignVisitRecordPayload,
  ClinicVisitRecord
} from '@/types/modules/clinic'
import { API_LOGIN_BASE_URL, ISA_BASE } from '@/utils/api-endpoints'
import { legacyNoEncryptOptions } from '@/utils/modules/api-request-options'
import { resolveRemoteFileUrl } from '@/utils/modules/media'
import { uploadFileWithPrefix } from '@/utils/modules/file-upload'
import { request } from '@/utils/request'

function unwrapHealthInfoList(payload: unknown): ClinicHealthInfo[] {
  if (Array.isArray(payload)) {
    return payload as ClinicHealthInfo[]
  }
  if (!payload || typeof payload !== 'object') {
    return []
  }
  const body = payload as { data?: unknown; result?: { data?: unknown } }
  if (Array.isArray(body.data)) {
    return body.data as ClinicHealthInfo[]
  }
  const resultData = body.result?.data
  if (Array.isArray(resultData)) {
    return resultData as ClinicHealthInfo[]
  }
  return []
}

const ANNUAL_REPORT_URL_KEYS = [
  'url',
  'attachUrl',
  'fileUrl',
  'attachmentUrl',
  'imagePath',
  'path',
  'filePath',
  'attach_url',
  'file_url',
  'attachment_url',
  'image_path',
  'reportUrl',
  'report_url'
] as const

const ANNUAL_REPORT_URL_LIST_KEYS = [
  'urls',
  'healthExamUrls',
  'health_exam_urls',
  'fileUrls',
  'file_urls',
  'attachments',
  'files',
  'fileList'
] as const

function pickAnnualReportUrl(raw: Record<string, unknown>): string {
  for (const key of ANNUAL_REPORT_URL_KEYS) {
    const value = raw[key]
    if (typeof value === 'string' && value.trim()) {
      return resolveRemoteFileUrl(value)
    }
  }
  return ''
}

function resolveAnnualReportUrlEntry(entry: unknown): string {
  if (typeof entry === 'string') {
    return resolveRemoteFileUrl(entry)
  }
  if (entry && typeof entry === 'object') {
    return pickAnnualReportUrl(entry as Record<string, unknown>)
  }
  return ''
}

function parseAnnualReportUrlList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(resolveAnnualReportUrlEntry).filter(Boolean)
  }
  if (typeof value !== 'string') {
    return []
  }
  const trimmed = value.trim()
  if (!trimmed) {
    return []
  }
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown
      return parseAnnualReportUrlList(parsed)
    } catch {
      return []
    }
  }
  if (trimmed.includes(',')) {
    return trimmed
      .split(',')
      .map((item) => resolveRemoteFileUrl(item))
      .filter(Boolean)
  }
  const resolved = resolveRemoteFileUrl(trimmed)
  return resolved ? [resolved] : []
}

function extractAnnualReportUrls(raw: Record<string, unknown>): string[] {
  for (const key of ANNUAL_REPORT_URL_LIST_KEYS) {
    const urls = parseAnnualReportUrlList(raw[key])
    if (urls.length > 0) {
      return urls
    }
  }

  const singular = pickAnnualReportUrl(raw)
  return singular ? [singular] : []
}

function normalizeAnnualReportItem(raw: unknown): ClinicAnnualHealthExam | null {
  if (!raw || typeof raw !== 'object') {
    return null
  }
  const item = raw as Record<string, unknown>
  return {
    ...(item as ClinicAnnualHealthExam),
    examYear: item.examYear != null ? String(item.examYear) : undefined,
    examDate: typeof item.examDate === 'string' ? item.examDate : undefined,
    institution: typeof item.institution === 'string' ? item.institution : undefined,
    urls: extractAnnualReportUrls(item)
  }
}

function extractRawAnnualReportList(payload: unknown): unknown[] {
  if (payload == null) {
    return []
  }
  if (Array.isArray(payload)) {
    return payload
  }
  if (typeof payload !== 'object') {
    return []
  }
  const body = payload as Record<string, unknown>
  if (Array.isArray(body.data)) {
    return body.data
  }
  if (body.data && typeof body.data === 'object' && !Array.isArray(body.data)) {
    const nested = body.data as Record<string, unknown>
    if (Array.isArray(nested.data)) {
      return nested.data
    }
    return [body.data]
  }
  for (const key of ['list', 'records', 'reports'] as const) {
    if (Array.isArray(body[key])) {
      return body[key] as unknown[]
    }
  }
  if (
    'examYear' in body ||
    'examDate' in body ||
    'urls' in body ||
    'url' in body ||
    'attachUrl' in body ||
    'admissionNo' in body
  ) {
    return [body]
  }
  return []
}

function unwrapAnnualReports(payload: unknown): ClinicAnnualHealthExam[] {
  return extractRawAnnualReportList(payload)
    .map(normalizeAnnualReportItem)
    .filter((item): item is ClinicAnnualHealthExam => item !== null)
}


function unwrapNestedObject<T>(payload: unknown): T | null {
  if (!payload || typeof payload !== 'object') {
    return null
  }
  const body = payload as Record<string, unknown>
  if ('data' in body && body.data && typeof body.data === 'object' && !Array.isArray(body.data)) {
    return body.data as T
  }
  return body as T
}

function unwrapNestedList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) {
    return payload as T[]
  }
  if (!payload || typeof payload !== 'object') {
    return []
  }
  const body = payload as { data?: unknown }
  if (Array.isArray(body.data)) {
    return body.data as T[]
  }
  return []
}

const clinicMiniappBase = `${ISA_BASE}/isacommunity/clinic/miniapp`
const CLINIC_UPLOAD_PREFIX = 'clinic-proof'
const CLINIC_REPORT_UPLOAD_PREFIX = 'clinic_upload'

const isaRawOptions = {
  noEncrypt: true as const,
  authMode: 'raw' as const
}

function buildAdmissionQuery(admissionNo: string): string {
  return `admissionNo=${encodeURIComponent(admissionNo)}`
}

const clinicApi = {
  healthInfo: {
    url: `${API_LOGIN_BASE_URL}/clinic/health-info/`,
    name: '健康信息',
    get: async function (
      this: { url: string },
      admissionNo: string
    ): Promise<ApiResponse<ClinicHealthInfo[]>> {
      if (!admissionNo) {
        return { code: 400, message: 'missing admission no', data: [] as ClinicHealthInfo[] }
      }

      const response = await request<ClinicHealthInfoListPayload>({
        url: this.url,
        method: 'GET',
        data: { admission_no: admissionNo },
        ...legacyNoEncryptOptions()
      })

      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: [] as ClinicHealthInfo[]
        }
      }

      return {
        code: 0,
        message: 'ok',
        data: unwrapHealthInfoList(response.data)
      }
    }
  },

  medicalDataStatus: {
    url: `${clinicMiniappBase}/medical-data/status`,
    name: '医疗数据状态',
    post: async function (
      this: { url: string },
      admissionNo: string
    ): Promise<ApiResponse<ClinicMedicalDataStatus | null>> {
      if (!admissionNo) {
        return {
          code: 400,
          message: 'missing admission no',
          data: null as ClinicMedicalDataStatus | null
        }
      }

      const response = await request<ClinicApiObjectPayload<ClinicMedicalDataStatus>>({
        url: `${this.url}?${buildAdmissionQuery(admissionNo)}`,
        method: 'POST',
        data: {},
        ...isaRawOptions
      })

      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: null as ClinicMedicalDataStatus | null
        }
      }

      return {
        code: 0,
        message: 'ok',
        data: unwrapNestedObject<ClinicMedicalDataStatus>(response.data)
      }
    }
  },

  basicInfo: {
    detail: {
      url: `${clinicMiniappBase}/basic-info/detail`,
      name: '基础医疗信息',
      post: async function (
        this: { url: string },
        admissionNo: string
      ): Promise<ApiResponse<ClinicBasicMedicalInfo | null>> {
        if (!admissionNo) {
          return {
            code: 400,
            message: 'missing admission no',
            data: null as ClinicBasicMedicalInfo | null
          }
        }

        const response = await request<ClinicApiObjectPayload<ClinicBasicMedicalInfo>>({
          url: `${this.url}?${buildAdmissionQuery(admissionNo)}`,
          method: 'POST',
          data: {},
          ...isaRawOptions
        })

        if (response.code !== 0) {
          return {
            code: response.code,
            message: response.message,
            data: null as ClinicBasicMedicalInfo | null
          }
        }

        return {
          code: 0,
          message: 'ok',
          data: unwrapNestedObject<ClinicBasicMedicalInfo>(response.data)
        }
      }
    },
    submit: {
      url: `${clinicMiniappBase}/basic-info/submit`,
      name: '提交基础医疗信息',
      post: function (this: { url: string }, payload: ClinicBasicMedicalInfo) {
        return request<ClinicMutationResult>({
          url: this.url,
          method: 'POST',
          data: payload,
          ...isaRawOptions
        })
      }
    }
  },

  diseaseSetting: {
    list: {
      url: `${clinicMiniappBase}/disease-setting/list`,
      name: '疾病配置列表',
      post: async function (
        this: { url: string },
        params: { type?: number; status?: number }
      ): Promise<ApiResponse<ClinicDiseaseSetting[]>> {
        const response = await request<ClinicApiListPayload<ClinicDiseaseSetting>>({
          url: this.url,
          method: 'POST',
          data: params,
          ...isaRawOptions
        })

        if (response.code !== 0) {
          return {
            code: response.code,
            message: response.message,
            data: [] as ClinicDiseaseSetting[]
          }
        }

        return {
          code: 0,
          message: 'ok',
          data: unwrapNestedList<ClinicDiseaseSetting>(response.data)
        }
      }
    }
  },

  disease: {
    detail: {
      url: `${clinicMiniappBase}/disease/detail`,
      name: '疾病信息',
      post: async function (
        this: { url: string },
        admissionNo: string
      ): Promise<ApiResponse<ClinicDiseaseSubmit | null>> {
        if (!admissionNo) {
          return {
            code: 400,
            message: 'missing admission no',
            data: null as ClinicDiseaseSubmit | null
          }
        }

        const response = await request<ClinicApiObjectPayload<ClinicDiseaseSubmit>>({
          url: `${this.url}?${buildAdmissionQuery(admissionNo)}`,
          method: 'POST',
          data: {},
          ...isaRawOptions
        })

        if (response.code !== 0) {
          return {
            code: response.code,
            message: response.message,
            data: null as ClinicDiseaseSubmit | null
          }
        }

        return {
          code: 0,
          message: 'ok',
          data: unwrapNestedObject<ClinicDiseaseSubmit>(response.data)
        }
      }
    },
    submit: {
      url: `${clinicMiniappBase}/disease/submit`,
      name: '提交疾病信息',
      post: function (this: { url: string }, payload: ClinicDiseaseSubmit) {
        return request<ClinicMutationResult>({
          url: this.url,
          method: 'POST',
          data: [payload],
          ...isaRawOptions
        })
      }
    }
  },

  attachment: {
    list: {
      url: `${clinicMiniappBase}/attachment/upload/all/detail`,
      name: '医疗附件列表',
      post: async function (
        this: { url: string },
        admissionNo: string
      ): Promise<ApiResponse<ClinicMedicalAttachment[]>> {
        if (!admissionNo) {
          return {
            code: 400,
            message: 'missing admission no',
            data: [] as ClinicMedicalAttachment[]
          }
        }

        const response = await request<ClinicApiListPayload<ClinicMedicalAttachment>>({
          url: `${this.url}?${buildAdmissionQuery(admissionNo)}`,
          method: 'POST',
          data: {},
          ...isaRawOptions
        })

        if (response.code !== 0) {
          return {
            code: response.code,
            message: response.message,
            data: [] as ClinicMedicalAttachment[]
          }
        }

        return {
          code: 0,
          message: 'ok',
          data: unwrapNestedList<ClinicMedicalAttachment>(response.data)
        }
      }
    },
    upload: {
      url: `${clinicMiniappBase}/attachment/upload/all`,
      name: '上传医疗附件',
      post: function (this: { url: string }, payload: ClinicMedicalAttachment) {
        const admissionNo = payload.admissionNo || ''
        return request<ClinicMutationResult>({
          url: `${this.url}?${buildAdmissionQuery(admissionNo)}`,
          method: 'POST',
          data: payload,
          ...isaRawOptions
        })
      }
    },
    delete: {
      url: `${clinicMiniappBase}/attachment/delete`,
      name: '删除医疗附件',
      post: function (this: { url: string }, payload: ClinicMedicalAttachment) {
        return request<ClinicMutationResult>({
          url: this.url,
          method: 'POST',
          data: payload,
          ...isaRawOptions
        })
      }
    }
  },

  annualHealthExam: {
    list: {
      url: `${clinicMiniappBase}/health-exam/annual/detail`,
      name: '年度体检',
      post: async function (
        this: { url: string },
        admissionNo: string
      ): Promise<ApiResponse<ClinicAnnualHealthExam[]>> {
        if (!admissionNo) {
          return {
            code: 400,
            message: 'missing admission no',
            data: [] as ClinicAnnualHealthExam[]
          }
        }

        const response = await request<ClinicAnnualHealthExamPayload>({
          url: `${this.url}?${buildAdmissionQuery(admissionNo)}`,
          method: 'POST',
          data: {},
          ...isaRawOptions
        })

        if (response.code !== 0) {
          return {
            code: response.code,
            message: response.message,
            data: [] as ClinicAnnualHealthExam[]
          }
        }

        return {
          code: 0,
          message: 'ok',
          data: unwrapAnnualReports(response.data)
        }
      }
    }
  },

  visitRecord: {
    list: {
      url: `${clinicMiniappBase}/visit-record/list`,
      name: '就诊记录',
      post: async function (
        this: { url: string },
        admissionNo: string
      ): Promise<ApiResponse<ClinicVisitRecord[]>> {
        if (!admissionNo) {
          return { code: 400, message: 'missing admission no', data: [] as ClinicVisitRecord[] }
        }

        const response = await request<ClinicApiListPayload<ClinicVisitRecord>>({
          url: `${this.url}?${buildAdmissionQuery(admissionNo)}`,
          method: 'POST',
          data: {},
          ...isaRawOptions
        })

        if (response.code !== 0) {
          return {
            code: response.code,
            message: response.message,
            data: [] as ClinicVisitRecord[]
          }
        }

        return {
          code: 0,
          message: 'ok',
          data: unwrapNestedList<ClinicVisitRecord>(response.data)
        }
      }
    },
    sign: {
      url: `${clinicMiniappBase}/visit-record/sign`,
      name: '签署就诊记录',
      post: function (this: { url: string }, payload: ClinicSignVisitRecordPayload) {
        return request<ClinicMutationResult>({
          url: this.url,
          method: 'POST',
          data: payload,
          ...isaRawOptions
        })
      }
    }
  },

  medicationApplication: {
    list: {
      url: `${clinicMiniappBase}/medication-application/list`,
      name: '用药申请列表',
      post: async function (
        this: { url: string },
        admissionNo: string,
        operatorFlag = 0
      ): Promise<ApiResponse<ClinicMedicationApplication[]>> {
        if (!admissionNo) {
          return {
            code: 400,
            message: 'missing admission no',
            data: [] as ClinicMedicationApplication[]
          }
        }

        const response = await request<ClinicApiListPayload<ClinicMedicationApplication>>({
          url: this.url,
          method: 'POST',
          data: { admissionNo, operatorFlag },
          ...isaRawOptions
        })

        if (response.code !== 0) {
          return {
            code: response.code,
            message: response.message,
            data: [] as ClinicMedicationApplication[]
          }
        }

        return {
          code: 0,
          message: 'ok',
          data: unwrapNestedList<ClinicMedicationApplication>(response.data)
        }
      }
    },
    detail: {
      url: `${clinicMiniappBase}/medication-application/detail`,
      name: '用药申请详情',
      post: async function (
        this: { url: string },
        id: string | number,
        admissionNo: string
      ): Promise<ApiResponse<ClinicMedicationApplication | null>> {
        if (!admissionNo || id == null || id === '') {
          return {
            code: 400,
            message: 'missing id or admission no',
            data: null as ClinicMedicationApplication | null
          }
        }

        const response = await request<ClinicApiObjectPayload<ClinicMedicationApplication>>({
          url: `${this.url}?${buildAdmissionQuery(admissionNo)}&id=${encodeURIComponent(String(id))}`,
          method: 'POST',
          data: {},
          ...isaRawOptions
        })

        if (response.code !== 0) {
          return {
            code: response.code,
            message: response.message,
            data: null as ClinicMedicationApplication | null
          }
        }

        return {
          code: 0,
          message: 'ok',
          data: unwrapNestedObject<ClinicMedicationApplication>(response.data)
        }
      }
    },
    withdraw: {
      url: `${clinicMiniappBase}/medication-application/withdraw`,
      name: '撤回用药申请',
      post: function (this: { url: string }, id: string | number, admissionNo: string) {
        if (!admissionNo || id == null || id === '') {
          return Promise.resolve({ code: 400, message: 'missing id or admission no', data: null })
        }

        return request<ClinicMutationResult>({
          url: `${this.url}?${buildAdmissionQuery(admissionNo)}&id=${encodeURIComponent(String(id))}`,
          method: 'POST',
          data: {},
          ...isaRawOptions
        })
      }
    },
    report: {
      url: `${clinicMiniappBase}/medication-application/report`,
      name: '提交用药报告',
      post: function (this: { url: string }, payload: ClinicMedicationReportPayload) {
        return request<ClinicMutationResult>({
          url: this.url,
          method: 'POST',
          data: payload,
          ...isaRawOptions
        })
      }
    }
  },

  uploadProofFile: {
    name: '上传疾病证明',
    post: (filePath: string) => uploadFileWithPrefix(filePath, CLINIC_UPLOAD_PREFIX)
  },

  uploadReportImage: {
    name: '上传用药报告图片',
    post: (filePath: string) => uploadFileWithPrefix(filePath, CLINIC_REPORT_UPLOAD_PREFIX)
  }
}

export default clinicApi
