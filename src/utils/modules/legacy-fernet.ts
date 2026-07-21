import type { RequestOptions } from '@/types/modules/http'
import AES from 'crypto-js/aes'
import Base64 from 'crypto-js/enc-base64'
import Utf8 from 'crypto-js/enc-utf8'
import { lib } from 'crypto-js'

const LEGACY_ENCRYPT_STORAGE_KEY = 'cm_legacy_encrypt_enable'

interface LegacyEncryptState {
  encrypt_enable?: boolean
  key?: string
}

function padBase64String(value: string): string {
  let str = value
  while (str.length % 4) {
    str += '='
  }
  return str
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  return uni.base64ToArrayBuffer(base64)
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  return uni.arrayBufferToBase64(buffer)
}

function extractFernetKey(keyBase64: string) {
  try {
    const fullKey = base64ToArrayBuffer(keyBase64)
    const aesKeyBytes = new Uint8Array(fullKey).slice(-16)
    return Base64.parse(arrayBufferToBase64(aesKeyBytes.buffer))
  } catch (error) {
    console.error('extract fernet key failed', error)
    return null
  }
}

function parseFernetData(data: string) {
  try {
    const base64Data = data.replace(/-/g, '+').replace(/_/g, '/')
    const paddedData = padBase64String(base64Data)
    const rawData = base64ToArrayBuffer(paddedData)

    if (rawData.byteLength < 57) {
      throw new Error('fernet payload too short')
    }

    const ivBytes = new Uint8Array(rawData.slice(9, 25))
    const cipherBytes = new Uint8Array(rawData.slice(25, rawData.byteLength - 32))

    return {
      iv: Base64.parse(arrayBufferToBase64(ivBytes.buffer)),
      ciphertext: Base64.parse(arrayBufferToBase64(cipherBytes.buffer))
    }
  } catch (error) {
    console.error('parse fernet payload failed', error)
    return null
  }
}

/** Fernet 密文通常以 gAAAAA 开头 */
export function isFernetCiphertext(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith('gAAAAA')
}

/** legacy 接口 Fernet 响应解密，对齐 old/src/library/fernet.js。 */
function decryptLegacyFernet(data: string, key: string): unknown {
  if (!data || !key) {
    return null
  }

  try {
    const aesKey = extractFernetKey(key)
    if (!aesKey) {
      throw new Error('fernet key extract failed')
    }

    const fernetData = parseFernetData(data)
    if (!fernetData?.iv || !fernetData.ciphertext) {
      throw new Error('fernet payload parse failed')
    }

    const cipherParams = lib.CipherParams.create({ ciphertext: fernetData.ciphertext })
    const decrypted = AES.decrypt(cipherParams, aesKey, {
      iv: fernetData.iv
    })
    const plaintextStr = decrypted.toString(Utf8)
    if (!plaintextStr) {
      return null
    }

    try {
      return JSON.parse(plaintextStr) as unknown
    } catch {
      return plaintextStr
    }
  } catch (error) {
    console.error('decryptLegacyFernet failed', error)
    return null
  }
}

/** 对齐 old encrypt.js：网关 `{ success, data: { encrypt_enable, key } }` 或平铺字段 */
function unwrapEncryptState(payload: unknown): LegacyEncryptState | null {
  if (!payload || typeof payload !== 'object') {
    return null
  }
  const record = payload as Record<string, unknown>
  if ('encrypt_enable' in record || 'key' in record) {
    return {
      encrypt_enable: Boolean(record.encrypt_enable),
      key: typeof record.key === 'string' ? record.key : undefined
    }
  }
  if ('data' in record && record.data && typeof record.data === 'object') {
    return unwrapEncryptState(record.data)
  }
  return null
}

function readCachedEncryptState(): LegacyEncryptState | null {
  const cached = uni.getStorageSync(LEGACY_ENCRYPT_STORAGE_KEY) as LegacyEncryptState | ''
  if (!cached || typeof cached !== 'object') {
    return null
  }
  return cached
}

function writeCachedEncryptState(state: LegacyEncryptState) {
  uni.setStorageSync(LEGACY_ENCRYPT_STORAGE_KEY, state)
}

function clearCachedEncryptState() {
  uni.removeStorageSync(LEGACY_ENCRYPT_STORAGE_KEY)
}

/** 直接用 uni.request 拉 key，避免与 request.ts 循环依赖 */
async function fetchEncryptState(force = false): Promise<LegacyEncryptState | null> {
  if (!force) {
    const cached = readCachedEncryptState()
    if (cached?.key) {
      return cached
    }
  }

  const baseUrl = import.meta.env.VITE_API_JAVA_BASE_URL
  if (!baseUrl) {
    return null
  }

  const legacyApiKey = import.meta.env.VITE_API_LEGACY_API_KEY
  const sessionId = Array.from({ length: 32 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join('')

  let result: UniNamespace.RequestSuccessCallbackResult
  try {
    result = await uni.request({
      url: `${baseUrl}/common/fernet-encrypt/`,
      method: 'GET',
      timeout: 10000,
      header: {
        'Content-Type': 'application/json',
        'x-target-scene': 'community',
        'x-target-sessionid': sessionId,
        ...(legacyApiKey ? { apikey: legacyApiKey } : {})
      }
    })
  } catch (error) {
    console.error('fetch legacy encrypt key failed', error)
    return readCachedEncryptState()
  }

  if (result.statusCode < 200 || result.statusCode >= 300) {
    return readCachedEncryptState()
  }

  const nextState = unwrapEncryptState(result.data)
  if (nextState?.key) {
    writeCachedEncryptState(nextState)
    return nextState
  }
  return readCachedEncryptState()
}

/** App 启动时可预拉 encrypt key，避免首个 legacy 登录才触发解密 */
export function prefetchLegacyEncryptState() {
  void fetchEncryptState().catch(() => undefined)
}

function tryDecryptWithState(payload: string, state: LegacyEncryptState | null): unknown | null {
  if (!state?.encrypt_enable || !state.key) {
    return null
  }
  return decryptLegacyFernet(payload, state.key)
}

/** legacy Fernet 解密只在请求层收口，页面与 api 模块不感知。 */
export async function decryptLegacyResponse<T>(
  payload: T,
  url: string,
  options: RequestOptions<unknown>
): Promise<T> {
  const bypassUrls = [
    import.meta.env.VITE_API_NEW_BASE_URL,
    import.meta.env.VITE_API_ISA_GATEWAY_BASE_URL,
    import.meta.env.VITE_API_TAIDII_BASE_URL,
    import.meta.env.VITE_API_TAIDII_ORDER_BASE_URL,
    import.meta.env.VITE_API_CUSTOMER_SERVICE_BASE_URL,
    import.meta.env.VITE_API_CUSTOMER_SERVICE_WS_URL
  ].filter(Boolean)
  if (
    options.noEncrypt ||
    bypassUrls.some((item) => url.toLowerCase().includes(item.toLowerCase()))
  ) {
    return payload
  }
  if (!isFernetCiphertext(payload)) {
    return payload
  }

  let encryptState = await fetchEncryptState()
  let decrypted = tryDecryptWithState(payload, encryptState)

  if (decrypted === null) {
    clearCachedEncryptState()
    encryptState = await fetchEncryptState(true)
    decrypted = tryDecryptWithState(payload, encryptState)
  }

  if (decrypted === null) {
    return {
      code: -1,
      message: 'legacy fernet decrypt failed',
      data: null
    } as T
  }
  return decrypted as T
}
