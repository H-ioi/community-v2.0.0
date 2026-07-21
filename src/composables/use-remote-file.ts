/**
 * 远程附件打开编排：resolve URL、鉴权下载、previewImage / openDocument。
 * 页面传入 i18n 文案；utils/modules/media 仅保留纯 URL/类型工具。
 */
import {
  buildAuthDownloadHeader,
  isRemoteImageUrl,
  resolveRemoteFileUrl
} from '@/utils/modules/media'

type RemoteDocumentFileType = 'pdf' | 'doc' | 'docx'

/** 从 URL 扩展名推断 openDocument fileType；无扩展名时不猜测（对齐旧 annualreport / healthreport） */
function inferDocumentFileType(url: string): RemoteDocumentFileType | undefined {
  const lower = url.toLowerCase().split('?')[0]
  if (lower.endsWith('.pdf')) {
    return 'pdf'
  }
  if (lower.endsWith('.docx')) {
    return 'docx'
  }
  if (lower.endsWith('.doc')) {
    return 'doc'
  }
  return undefined
}

export interface OpenRemoteDocumentOptions {
  loadingTitle?: string
  downloadFailedMessage?: string
  openFailedMessage?: string
  /** download + openDocument 结束（含失败）时回调 */
  onComplete?: () => void
}

/** wx/uni.downloadFile + openDocument；ISA 网关 URL 自动带 Authorization */
export function openRemoteDocument(url: string, options: OpenRemoteDocumentOptions = {}): void {
  const {
    loadingTitle = '',
    downloadFailedMessage = '',
    openFailedMessage = '',
    onComplete
  } = options

  uni.showLoading({ title: loadingTitle, mask: true })
  const header = buildAuthDownloadHeader(url)
  const authDownload = Boolean(header)
  const fileType = inferDocumentFileType(url)

  if (import.meta.env.DEV) {
    console.warn('[openRemoteDocument]', { url, authDownload, hasAuthHeader: !!header, fileType })
  }

  const finish = () => {
    uni.hideLoading()
    onComplete?.()
  }

  uni.downloadFile({
    url,
    ...(header ? { header } : {}),
    success: (res) => {
      if (!res.tempFilePath) {
        finish()
        if (downloadFailedMessage) {
          uni.showToast({ title: downloadFailedMessage, icon: 'none' })
        }
        if (import.meta.env.DEV) {
          console.warn('[openRemoteDocument] missing tempFilePath', res)
        }
        return
      }
      if (authDownload && res.statusCode !== 200) {
        finish()
        if (downloadFailedMessage) {
          uni.showToast({ title: downloadFailedMessage, icon: 'none' })
        }
        if (import.meta.env.DEV) {
          console.warn('[openRemoteDocument] auth download status', res.statusCode, url)
        }
        return
      }
      uni.openDocument({
        filePath: res.tempFilePath,
        ...(fileType ? { fileType } : {}),
        showMenu: true,
        fail: (openError) => {
          if (openFailedMessage) {
            uni.showToast({ title: openFailedMessage, icon: 'none' })
          }
          if (import.meta.env.DEV) {
            console.warn('[openRemoteDocument] openDocument fail', openError)
          }
        },
        complete: finish
      })
    },
    fail: (downloadError) => {
      finish()
      if (downloadFailedMessage) {
        uni.showToast({ title: downloadFailedMessage, icon: 'none' })
      }
      if (import.meta.env.DEV) {
        console.warn('[openRemoteDocument] downloadFile fail', downloadError, url)
      }
    }
  })
}

export interface OpenRemoteFileOptions extends OpenRemoteDocumentOptions {
  noFileMessage?: string
  /** 图片 previewImage 时使用的 urls 列表；默认 [resolved] */
  previewUrls?: string[]
}

/** 相对/网关路径 → 绝对 URL；图片 previewImage，文档 openRemoteDocument */
export function openRemoteFile(path?: string | null, options: OpenRemoteFileOptions = {}): void {
  const resolved = resolveRemoteFileUrl(path)
  if (!resolved) {
    if (options.noFileMessage) {
      uni.showToast({ title: options.noFileMessage, icon: 'none' })
    }
    return
  }
  if (isRemoteImageUrl(resolved)) {
    const urls = options.previewUrls?.length ? options.previewUrls : [resolved]
    uni.previewImage({ urls, current: resolved })
    return
  }
  openRemoteDocument(resolved, options)
}
