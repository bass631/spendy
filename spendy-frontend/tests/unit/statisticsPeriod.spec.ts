import { expect, it } from 'vitest'
import {
  getPeriodRange, movePresetPeriod, todayInMoscow,
} from '@/features/statistics/statisticsPeriod'

const custom = { from: '', to: '' }

it('takes the current date from the same time zone as the backend', () => {
  expect(todayInMoscow(new Date('2026-12-10T22:00:00Z'))).toBe('2026-12-11')
})

it('resolves full calendar periods through leap days and year boundaries', () => {
  expect(movePresetPeriod('day', '2028-03-01', -1)).toBe('2028-02-29')
  const anchor = movePresetPeriod('month', '2028-03-31', -1)
  expect(getPeriodRange({ mode: 'month', anchor, custom })).toEqual({ from: '2028-02-01', to: '2028-02-29' })
  expect(getPeriodRange({ mode: 'week', anchor: '2027-01-01', custom }))
    .toEqual({ from: '2026-12-28', to: '2027-01-03' })
  expect(getPeriodRange({ mode: 'year', anchor: '2027-12-31', custom }))
    .toEqual({ from: '2027-01-01', to: '2027-12-31' })
})

it('rejects incomplete or reversed ranges and accepts both dates on the same day', () => {
  const selection = { mode: 'custom' as const, anchor: '2026-12-11', custom }
  expect(getPeriodRange(selection)).toBeNull()
  expect(getPeriodRange({ ...selection, custom: { from: '2026-12-11', to: '2026-12-10' } })).toBeNull()
  const singleDay = { from: '2026-12-11', to: '2026-12-11' }
  expect(getPeriodRange({ ...selection, custom: singleDay })).toEqual(singleDay)
})
