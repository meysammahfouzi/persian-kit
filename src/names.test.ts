import { describe, expect, it } from 'vitest'
import { JALALI_MONTH_NAMES, JALALI_WEEKDAY_INITIALS, JALALI_WEEKDAY_NAMES } from './names.js'
import { jalaliWeekday } from './calendar.js'

describe('names', () => {
  it('has twelve month names, Farvardin first and Esfand last', () => {
    expect(JALALI_MONTH_NAMES).toHaveLength(12)
    expect(JALALI_MONTH_NAMES[0]).toBe('فروردین')
    expect(JALALI_MONTH_NAMES[11]).toBe('اسفند')
  })
  it('has seven weekday names in the order of jalaliWeekday: Saturday first, Friday last', () => {
    expect(JALALI_WEEKDAY_NAMES).toHaveLength(7)
    expect(JALALI_WEEKDAY_INITIALS).toHaveLength(7)
    expect(JALALI_WEEKDAY_NAMES[0]).toBe('شنبه')
    expect(JALALI_WEEKDAY_NAMES[6]).toBe('جمعه')
    expect(JALALI_WEEKDAY_INITIALS.join('')).toBe('شیدسچپج')
    // 14 Azar 1405 is a Saturday (see calendar.test.ts)
    expect(JALALI_WEEKDAY_NAMES[jalaliWeekday(1405, 9, 14)]).toBe('شنبه')
  })
})
