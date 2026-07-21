/**
 * Sanitize backend HTML before uni-app rich-text rendering.
 * Pure string implementation — works on H5 and mini programs without DOM.
 */
const DANGEROUS_TAG_PATTERN =
  /<(script|style|iframe|object|embed|link|meta|base|form|input|button|textarea|select|svg|math)[^>]*>[\s\S]*?<\/\1>/gi
const DANGEROUS_SELF_CLOSING_TAG_PATTERN =
  /<(script|style|iframe|object|embed|link|meta|base|form|input|button|textarea|select|svg|math)[^>]*\/?>/gi
const EVENT_HANDLER_PATTERN = /\s+on\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi
const UNSAFE_URL_PATTERN =
  /\s(href|src|xlink:href)\s*=\s*(["'])\s*(?:javascript|vbscript|data(?![^"']*image\/))[^"']*\2/gi

export function sanitizeHtml(html: string | undefined | null): string {
  if (!html) {
    return ''
  }
  return String(html)
    .replace(DANGEROUS_TAG_PATTERN, '')
    .replace(DANGEROUS_SELF_CLOSING_TAG_PATTERN, '')
    .replace(EVENT_HANDLER_PATTERN, '')
    .replace(UNSAFE_URL_PATTERN, '')
}
