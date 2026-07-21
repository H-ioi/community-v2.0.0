/**
 * 对齐 old `formatRidingWeekDay.js`：乘车星期展示转义；提交仍用 Mon/Tue。
 */
const WEEK_DAY_I18N_KEY: Record<string, string> = {
  Mon: 'schoolBus.weekMon',
  Tue: 'schoolBus.weekTue',
  Wed: 'schoolBus.weekWed',
  Thu: 'schoolBus.weekThu',
  Fri: 'schoolBus.weekFri',
  Sat: 'schoolBus.weekSat',
  Sun: 'schoolBus.weekSun',
  Tues: 'schoolBus.weekTue',
  Thur: 'schoolBus.weekThu'
}

function ridingWeekDayLabels(
  ridingWeekDay: string | null | undefined,
  t: (key: string) => string,
  locale: string
): string[] {
  if (ridingWeekDay == null || ridingWeekDay === '') {
    return []
  }
  const isEnglish = locale.toLowerCase().startsWith('en')
  return String(ridingWeekDay)
    .split(',')
    .map((day) => day.trim())
    .filter(Boolean)
    .map((day) => {
      if (isEnglish) {
        return day
      }
      const key = WEEK_DAY_I18N_KEY[day]
      return key ? t(key) : day
    })
}

export function formatRidingWeekDayDisplay(
  ridingWeekDay: string | null | undefined,
  t: (key: string) => string,
  locale: string
): string {
  return ridingWeekDayLabels(ridingWeekDay, t, locale).join(',')
}

export function parseRidingWeekDayChips(
  ridingWeekDay: string | null | undefined,
  t: (key: string) => string,
  locale: string
): string[] {
  return ridingWeekDayLabels(ridingWeekDay, t, locale)
}
