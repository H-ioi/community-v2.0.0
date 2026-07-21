/** GET 查询串：数组重复 key（schoolId=a&schoolId=b），对齐 old/src/library/query.js stringifyQuery */
function stringifyQuery(params: Record<string, unknown> | undefined | null): string {
  if (!params || typeof params !== 'object') {
    return ''
  }

  const parts: string[] = []
  Object.keys(params).forEach((key) => {
    const value = params[key]
    if (value === undefined) {
      return
    }

    const encodedKey = encodeURIComponent(key)
    if (Array.isArray(value)) {
      value.forEach((item) => {
        const normalized = item == null ? '' : String(item)
        parts.push(`${encodedKey}=${encodeURIComponent(normalized)}`)
      })
      return
    }

    const normalized = value == null ? '' : String(value)
    parts.push(`${encodedKey}=${encodeURIComponent(normalized)}`)
  })

  return parts.join('&')
}

export function appendQueryToUrl(
  url: string,
  params: Record<string, unknown> | undefined | null
): string {
  const query = stringifyQuery(params)
  if (!query) {
    return url
  }
  const separator = url.includes('?') ? '&' : '?'
  return `${url}${separator}${query}`
}
