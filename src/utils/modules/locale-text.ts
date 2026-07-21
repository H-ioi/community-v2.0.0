export function pickLocalized(locale: string, cnValue?: string, enValue?: string): string {
  if (locale === 'zh-CN') {
    return cnValue || enValue || ''
  }
  return enValue || cnValue || ''
}
