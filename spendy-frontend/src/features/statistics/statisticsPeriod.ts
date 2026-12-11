export type PresetPeriod = 'day' | 'week' | 'month' | 'year'
export type PeriodMode = PresetPeriod | 'custom'

export interface DateRange {
  from: string
  to: string
}

export interface PeriodSelection {
  mode: PeriodMode
  anchor: string
  custom: DateRange
}

const moscowDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit', day: '2-digit',
})
const russianDate = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric',
})
const russianDay = new Intl.DateTimeFormat('ru-RU', { timeZone: 'UTC', day: 'numeric', month: 'long' })
const russianMonth = new Intl.DateTimeFormat('ru-RU', { timeZone: 'UTC', month: 'long', year: 'numeric' })

export function todayInMoscow(now = new Date()): string {
  return moscowDate.format(now)
}

function toDate(value: string) {
  // Use UTC for arithmetic on calendar dates, independently of the browser's time zone.
  return new Date(`${value}T00:00:00Z`)
}

function toIso(date: Date) {
  return date.toISOString().slice(0, 10)
}

export function shiftDays(value: string, days: number) {
  const date = toDate(value)
  date.setUTCDate(date.getUTCDate() + days)
  return toIso(date)
}

export function shiftMonths(value: string, months: number) {
  const date = toDate(value)
  date.setUTCMonth(date.getUTCMonth() + months, 1)
  return toIso(date)
}

export function mondayOf(value: string) {
  return shiftDays(value, -((toDate(value).getUTCDay() + 6) % 7))
}

export function movePresetPeriod(mode: PresetPeriod, anchor: string, step: number) {
  switch (mode) {
    case 'day': return shiftDays(anchor, step)
    case 'week': return shiftDays(anchor, step * 7)
    case 'month': return shiftMonths(anchor, step)
    case 'year': return shiftMonths(`${anchor.slice(0, 4)}-01-01`, step * 12)
  }
}

export function getPeriodRange({ mode, anchor, custom }: PeriodSelection): DateRange | null {
  switch (mode) {
    case 'custom':
      return custom.from && custom.to && custom.from <= custom.to ? custom : null
    case 'day':
      return { from: anchor, to: anchor }
    case 'week': {
      const from = mondayOf(anchor)
      return { from, to: shiftDays(from, 6) }
    }
    case 'month':
      return { from: `${anchor.slice(0, 7)}-01`, to: shiftDays(shiftMonths(anchor, 1), -1) }
    case 'year':
      return { from: `${anchor.slice(0, 4)}-01-01`, to: `${anchor.slice(0, 4)}-12-31` }
  }
}

export function formatDate(value: string) {
  return russianDate.format(toDate(value)).replace(/\s+г\.$/, '')
}

export function formatMonth(value: string) {
  const label = russianMonth.format(toDate(value)).replace(/\s+г\.$/, '')
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export function formatPresetPeriod(mode: PresetPeriod, anchor: string) {
  switch (mode) {
    case 'day': return formatDate(anchor)
    case 'month': return formatMonth(anchor)
    case 'year': return `${anchor.slice(0, 4)} год`
    case 'week': {
      const from = mondayOf(anchor)
      const to = shiftDays(from, 6)
      if (from.slice(0, 7) === to.slice(0, 7)) {
        return `${toDate(from).getUTCDate()}–${formatDate(to)}`
      }
      const start = from.slice(0, 4) === to.slice(0, 4) ? russianDay.format(toDate(from)) : formatDate(from)
      return `${start} — ${formatDate(to)}`
    }
  }
}
