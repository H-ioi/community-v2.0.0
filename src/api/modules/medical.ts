/**
 * 校医规章制度：ISA miniapp regulation/getRegulation。
 */
import type { ApiResponse } from '@/types/modules/http'
import type {
  MedicalRegulationItem,
  MedicalRegulationListParams,
  MedicalRegulationListPayload
} from '@/types/modules/medical'
import { ISA_BASE } from '@/utils/api-endpoints'
import { request } from '@/utils/request'

const base = `${ISA_BASE}/isacommunity/clinic/miniapp/regulation`

const isaRawOptions = {
  noEncrypt: true as const,
  authMode: 'raw' as const
}

function unwrapRegulationRows(payload: unknown): MedicalRegulationItem[] {
  if (payload == null) {
    return []
  }
  if (Array.isArray(payload)) {
    return payload as MedicalRegulationItem[]
  }
  if (typeof payload !== 'object') {
    return []
  }
  const body = payload as Record<string, unknown>
  if (body.success === false) {
    return []
  }
  if (Array.isArray(body.data)) {
    return body.data as MedicalRegulationItem[]
  }
  const nested = body.data
  if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
    return [nested as MedicalRegulationItem]
  }
  if ('id' in body || 'cnTitle' in body || 'cn_filename' in body) {
    return [body as MedicalRegulationItem]
  }
  return []
}

function pickStringUrl(value: unknown): string {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed && trimmed !== '[object Object]') {
      return trimmed
    }
    return ''
  }
  if (!value || typeof value !== 'object') {
    return ''
  }
  const record = value as Record<string, unknown>
  for (const key of ['url', 'path', 'fileUrl', 'file_url', 'attachmentUrl', 'content_file']) {
    const nested = pickStringUrl(record[key])
    if (nested) {
      return nested
    }
  }
  return ''
}

/** 依次尝试各候选字段；避免 `attachmentUrl: ""` 阻断 `??` 回退到 content_file */
function pickFirstStringUrl(...candidates: unknown[]): string {
  for (const candidate of candidates) {
    const url = pickStringUrl(candidate)
    if (url) {
      return url
    }
  }
  return ''
}

function mapRegulationItem(raw: Record<string, unknown>): MedicalRegulationItem {
  const contentFile = pickFirstStringUrl(
    raw.content_file,
    raw.contentFile,
    raw.url,
    raw.fileUrl,
    raw.file_url
  )
  const attachmentUrl = pickFirstStringUrl(
    raw.attachmentUrl,
    raw.attachment_url,
    raw.content_file,
    raw.contentFile,
    raw.fileUrl,
    raw.file_url
  )
  return {
    id: (raw.id ?? raw.regulationId) as string | number | undefined,
    createTime: String(raw.createTime ?? raw.create_time ?? raw.created_at ?? ''),
    updateTime: String(raw.updateTime ?? raw.update_time ?? raw.updated_at ?? ''),
    cnTitle: String(raw.cnTitle ?? raw.cn_title ?? ''),
    enTitle: String(raw.enTitle ?? raw.en_title ?? ''),
    cnIntro: String(raw.cnIntro ?? raw.cn_intro ?? ''),
    enIntro: String(raw.enIntro ?? raw.en_intro ?? ''),
    cn_filename: String(raw.cn_filename ?? raw.cnFilename ?? ''),
    en_filename: String(raw.en_filename ?? raw.enFilename ?? ''),
    cn_filedesc: String(raw.cn_filedesc ?? raw.cnFiledesc ?? raw.cn_content ?? ''),
    en_filedesc: String(raw.en_filedesc ?? raw.enFiledesc ?? raw.en_content ?? ''),
    content_file: contentFile || undefined,
    attachmentUrl: attachmentUrl || undefined,
    wechat_url: pickFirstStringUrl(raw.wechat_url, raw.wechatUrl) || undefined
  }
}

const medicalApi = {
  regulationList: {
    url: `${base}/getRegulation`,
    name: '规章制度列表',
    get: async function (
      this: { url: string },
      params: MedicalRegulationListParams
    ): Promise<ApiResponse<MedicalRegulationItem[]>> {
      const externId = params.externId?.trim() || ''
      if (!externId) {
        return { code: 400, message: 'missing extern id', data: [] as MedicalRegulationItem[] }
      }

      const response = await request<MedicalRegulationListPayload>({
        url: this.url,
        method: 'GET',
        data: {
          externId,
          type: params.type ?? 1
        },
        ...isaRawOptions
      })

      if (response.code !== 0) {
        return {
          code: response.code,
          message: response.message,
          data: [] as MedicalRegulationItem[]
        }
      }

      const rows = unwrapRegulationRows(response.data).map((row) =>
        mapRegulationItem(row as Record<string, unknown>)
      )
      return { code: 0, message: 'ok', data: rows }
    }
  }
}

export default medicalApi
