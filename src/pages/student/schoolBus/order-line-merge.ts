/**
 * 对齐 old `lineItem.vue` / `registration_form.vue`：同路线+站点+频次线路合并乘车星期展示与提交。
 */
import type { SchoolBusOrderLineItem } from '@/types/modules/school-bus'

const WEEK_DAYS_ORDER = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as const

export function getOrderLineMergeKey(item: SchoolBusOrderLineItem): string {
  if (item.lineId != null && item.stationId != null && item.studentLineType != null) {
    return `${item.lineId}-${item.stationId}-${item.studentLineType}`
  }
  const lineName = item.lineCnName || item.lineEnName || ''
  const stationName = item.stationCnName || item.stationEnName || ''
  return `${lineName}-${stationName}-${item.studentLineType}`
}

export function mergeRidingWeekDays(lines: Array<{ ridingWeekDay?: string }>): string {
  const days = new Set<string>()
  lines.forEach((line) => {
    if (!line.ridingWeekDay) {
      return
    }
    String(line.ridingWeekDay)
      .split(',')
      .map((day) => day.trim())
      .filter(Boolean)
      .forEach((day) => days.add(day))
  })
  return WEEK_DAYS_ORDER.filter((day) => days.has(day)).join(',')
}

export function mergeOrderLinesForDisplay(
  orderLines: SchoolBusOrderLineItem[]
): SchoolBusOrderLineItem[] {
  if (!orderLines.length) {
    return []
  }
  return groupApiOrderLinesByMergeKey(orderLines).map((group) => ({
    ...group[0],
    ridingWeekDay: mergeRidingWeekDays(group)
  }))
}

export function groupApiOrderLinesByMergeKey(
  orderLines: SchoolBusOrderLineItem[]
): SchoolBusOrderLineItem[][] {
  if (!orderLines.length) {
    return []
  }
  const groups: SchoolBusOrderLineItem[][] = []
  const groupMap = new Map<string, SchoolBusOrderLineItem[]>()
  orderLines.forEach((item) => {
    const key = getOrderLineMergeKey(item)
    if (!groupMap.has(key)) {
      const group: SchoolBusOrderLineItem[] = []
      groupMap.set(key, group)
      groups.push(group)
    }
    groupMap.get(key)!.push(item)
  })
  return groups
}

export function getRidingWeekDayValues(
  ridingWeekDay: string | string[] | null | undefined,
  studentLineType: string | number | null | undefined
): string[] {
  const type = String(studentLineType ?? '')
  if (type === '2') {
    if (!ridingWeekDay) {
      return []
    }
    return [String(Array.isArray(ridingWeekDay) ? ridingWeekDay[0] : ridingWeekDay).split(',')[0]]
  }
  if (Array.isArray(ridingWeekDay)) {
    return ridingWeekDay
  }
  return ridingWeekDay
    ? String(ridingWeekDay)
        .split(',')
        .map((day) => day.trim())
        .filter(Boolean)
    : []
}

export function getDefaultRidingWeekDays(studentLineType: string | number): string[] {
  const type = String(studentLineType)
  if (type === '2') {
    return []
  }
  if (type === '0') {
    return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
  }
  if (type === '1') {
    return ['Mon', 'Fri']
  }
  return []
}

export interface SchoolBusFormLineDraft {
  id: string
  canShow: boolean
  lineId: string | number | null
  lineName: string
  lineType: string | null
  lineTypeName: string
  weekDaysId: string | number | null
  stationPriceId: string | number | null
  stationId: string | number | null
  stationName: string
  ridingWeekDay: string
}

export function getFormLineMergeKey(line: SchoolBusFormLineDraft): string | null {
  if (!line.lineId || !line.stationId || line.lineType == null || line.lineType === '') {
    return null
  }
  return `${line.lineId}-${line.stationId}-${line.lineType}`
}

export function buildSubmitOrderLines(lines: SchoolBusFormLineDraft[]) {
  const filled = lines.filter(
    (item) =>
      item.canShow &&
      item.lineId != null &&
      item.lineType != null &&
      item.lineType !== '' &&
      item.ridingWeekDay &&
      item.stationId != null &&
      item.stationPriceId != null
  )
  const groups: SchoolBusFormLineDraft[][] = []
  const groupMap = new Map<string, SchoolBusFormLineDraft[]>()
  filled.forEach((line) => {
    const key = getFormLineMergeKey(line)
    if (!key) {
      return
    }
    if (!groupMap.has(key)) {
      const group: SchoolBusFormLineDraft[] = []
      groupMap.set(key, group)
      groups.push(group)
    }
    groupMap.get(key)!.push(line)
  })
  return groups.map((group) => {
    const first = group[0]
    const days = new Set<string>()
    group.forEach((line) => {
      getRidingWeekDayValues(line.ridingWeekDay, line.lineType).forEach((day) => days.add(day))
    })
    return {
      lineId: first.lineId!,
      weekDaysId: first.weekDaysId,
      stationPriceId: first.stationPriceId!,
      stationId: first.stationId!,
      studentLineType: Number(first.lineType),
      ridingWeekDay: WEEK_DAYS_ORDER.filter((day) => days.has(day)).join(',')
    }
  })
}
