import { UPLOAD_URL } from '@/utils/api-endpoints'

/** 统一 legacy 附件上传（prefix 区分业务域） */
export function uploadFileWithPrefix(filePath: string, prefix: string): Promise<string | null> {
  const apiKey = import.meta.env.VITE_API_LEGACY_API_KEY
  return new Promise<string | null>((resolve) => {
    uni.uploadFile({
      url: UPLOAD_URL,
      filePath,
      name: 'file',
      formData: { prefix },
      header: apiKey ? { apikey: apiKey } : {},
      success: (res) => {
        if (res.statusCode !== 200 || !res.data) {
          resolve(null)
          return
        }
        try {
          const body = JSON.parse(res.data) as { url?: string }
          resolve(body.url ?? null)
        } catch {
          resolve(null)
        }
      },
      fail: () => resolve(null)
    })
  })
}
