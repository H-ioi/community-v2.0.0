import { API_NEW_BASE_URL, ISA_BASE } from '@/utils/api-endpoints'
import { getToken } from '@/utils/storage'

const DEFAULT_MEDIA_BASE_URL = 'https://media2.isagzth.com/parent-weapp/weixin'
const DEFAULT_REMOTE_FILE_BASE_URL = 'https://media2.isagzth.com'

export function getMediaUrl(path: string): string {
  const base = (import.meta.env.VITE_MEDIA_BASE_URL ?? DEFAULT_MEDIA_BASE_URL).replace(/\/$/, '')
  const file = path.replace(/^\//, '')
  return `${base}/${file}`
}

/** 上传/附件相对路径 → 可 download/preview 的绝对 URL（已是 http(s) 则原样返回） */
export function resolveRemoteFileUrl(path?: string | null): string {
  if (!path) {
    return ''
  }
  const value = String(path).trim()
  if (!value) {
    return ''
  }
  if (/^https?:\/\//i.test(value)) {
    return value
  }
  if (value.startsWith('//')) {
    return `https:${value}`
  }
  // host/path without protocol (e.g. media2.isagzth.com/u_xxx.pdf)
  if (/^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}\//i.test(value)) {
    return `https://${value.replace(/^\//, '')}`
  }
  if (value.startsWith('/isacommunity') || value.startsWith('isacommunity/')) {
    const gatewayBase = String(ISA_BASE || API_NEW_BASE_URL).replace(/\/$/, '')
    return `${gatewayBase}/${value.replace(/^\//, '')}`
  }
  if (value.startsWith('clinic/') || value.startsWith('/clinic/')) {
    const gatewayBase = String(ISA_BASE || API_NEW_BASE_URL).replace(/\/$/, '')
    const withCommunity = gatewayBase.includes('/isacommunity')
      ? gatewayBase
      : `${gatewayBase}/isacommunity`
    return `${withCommunity}/${value.replace(/^\//, '')}`
  }
  if (/^\/?isa-auth-media\//i.test(value)) {
    return `https://media.isagzth.com/${value.replace(/^\//, '')}`
  }
  const base = DEFAULT_REMOTE_FILE_BASE_URL.replace(/\/$/, '')
  return `${base}/${value.replace(/^\//, '')}`
}

function getIsaGatewayHosts(): string[] {
  return [ISA_BASE, API_NEW_BASE_URL]
    .filter(Boolean)
    .map((base) => {
      try {
        return new URL(String(base)).hostname
      } catch {
        return ''
      }
    })
    .filter(Boolean)
}

function isIsaGatewayUrl(fileUrl: string): boolean {
  try {
    return getIsaGatewayHosts().includes(new URL(fileUrl).hostname)
  } catch {
    return false
  }
}

/** media.isagzth.com/isa-auth-media 需带 token（与 ISA 网关一致） */
function isAuthMediaUrl(fileUrl: string): boolean {
  try {
    const parsed = new URL(fileUrl)
    return parsed.hostname === 'media.isagzth.com' && /\/isa-auth-media\//i.test(parsed.pathname)
  } catch {
    return false
  }
}

function needsAuthDownloadHeader(fileUrl: string): boolean {
  return isIsaGatewayUrl(fileUrl) || isAuthMediaUrl(fileUrl)
}

/** ISA 网关 / isa-auth-media 附件下载需带 raw token（wx.downloadFile 不走 request.ts）；CDN/legacy 域名不加 header */
export function buildAuthDownloadHeader(fileUrl: string): Record<string, string> | undefined {
  if (!needsAuthDownloadHeader(fileUrl)) {
    return undefined
  }
  const token = getToken()
  return token ? { Authorization: token } : undefined
}

export function isRemoteImageUrl(url: string): boolean {
  return /\.(png|jpe?g|gif|webp)(\?.*)?$/i.test(url)
}

/** PDF/Office 或网关文件下载链（非 H5 正文页） */
function isRemoteDocumentUrl(url: string): boolean {
  const trimmed = url.trim()
  if (!trimmed) {
    return false
  }
  const lower = trimmed.toLowerCase().split('?')[0]
  if (/\.(pdf|doc|docx)$/i.test(lower)) {
    return true
  }
  if (/(\/download|\/file\/|content_file|attach|regulation\/file|isa-auth-media)/i.test(trimmed)) {
    return true
  }
  if (/media2\.isagzth\.com/i.test(trimmed) && !/\.html?$/i.test(lower)) {
    return true
  }
  return false
}

interface RegulationDocumentSource {
  content_file?: string | null
  attachmentUrl?: string | null
  wechat_url?: string | null
}

function normalizeRegulationUrlCandidate(value?: string | null): string {
  const trimmed = value?.trim() || ''
  if (!trimmed || trimmed === '[object Object]') {
    return ''
  }
  return trimmed
}

/** 规章制度附件：对齐旧 card.vue — 仅 content_file → attachmentUrl → wechat_url 中的文档链，不认非 PDF/H5 绝对链 */
export function pickRegulationDocumentUrl(item: RegulationDocumentSource): string | undefined {
  for (const raw of [item.content_file, item.attachmentUrl, item.wechat_url]) {
    const url = normalizeRegulationUrlCandidate(raw)
    if (url && isRemoteDocumentUrl(url)) {
      return url
    }
  }
  return undefined
}
