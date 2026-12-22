import { describe, expect, it } from 'vitest'
import { addMonths, jalaliWeekday, monthGrid, nowJalali, parseJalaliDate, shiftDay, shiftMonth } from './calendar.js'
import { formatJalali, jalaliMonthLength } from './jalali.js'

describe('jalaliWeekday (0 = Saturday … 6 = Friday)', () => {
  it('1 Farvardin 1405 is Saturday (21 March 2026)', () => {
    expect(jalaliWeekday(1405, 1, 1)).toBe(0)
  })
  it('known dates: 14 Azar 1405 is Saturday (5 December 2026), 1 Mehr 1404 is Tuesday (23 September 2025)', () => {
    expect(jalaliWeekday(1405, 9, 14)).toBe(0)
    expect(jalaliWeekday(1404, 7, 1)).toBe(3)
  })
  it('Friday is 6: 1 Farvardin 1404 (21 March 2025)', () => {
    expect(jalaliWeekday(1404, 1, 1)).toBe(6)
    expect(jalaliWeekday(1403, 12, 30)).toBe(5)
  })
  it('each day is one weekday after the previous, across months and years, leap and common', () => {
    let prev = jalaliWeekday(1402, 1, 1)
    for (let jy = 1402; jy <= 1406; jy++) {
      for (let jm = 1; jm <= 12; jm++) {
        for (let jd = 1; jd <= jalaliMonthLength(jy, jm); jd++) {
          if (jy === 1402 && jm === 1 && jd === 1) continue
          const w = jalaliWeekday(jy, jm, jd)
          expect(w, `${jy}/${jm}/${jd}`).toBe((prev + 1) % 7)
          prev = w
        }
      }
    }
  })
  it('rejects a day or month out of range', () => {
    expect(() => jalaliWeekday(1404, 12, 30)).toThrow(RangeError)
    expect(() => jalaliWeekday(1404, 13, 1)).toThrow(RangeError)
    expect(() => jalaliWeekday(1404, 1, 0)).toThrow(RangeError)
  })
})

describe('monthGrid', () => {
  it('Farvardin 1405 starts in the first column with 31 days', () => {
    expect(monthGrid(1405, 1)).toEqual({ leadingBlanks: 0, length: 31 })
  })
  it('Ordibehesht 1405 starts on Tuesday (3 blanks) because Farvardin has 31 days', () => {
    expect(monthGrid(1405, 2)).toEqual({ leadingBlanks: 3, length: 31 })
  })
  it('a month can start on Friday (6 blanks)', () => {
    const starts = Array.from({ length: 12 }, (_, i) => monthGrid(1404, i + 1).leadingBlanks)
    expect(starts).toContain(6)
  })
  it('blanks + days always fit in 5 or 6 rows and the next month starts where this one ends', () => {
    for (let jy = 1403; jy <= 1405; jy++) {
      for (let jm = 1; jm <= 12; jm++) {
        const { leadingBlanks, length } = monthGrid(jy, jm)
        expect(leadingBlanks).toBeGreaterThanOrEqual(0)
        expect(leadingBlanks).toBeLessThanOrEqual(6)
        const next = addMonths(jy, jm, 1)!
        expect(monthGrid(next.jy, next.jm).leadingBlanks).toBe((leadingBlanks + length) % 7)
      }
    }
  })
  it('Esfand has 30 days in a leap year and 29 otherwise', () => {
    expect(monthGrid(1403, 12).length).toBe(30)
    expect(monthGrid(1404, 12).length).toBe(29)
  })
})

describe('addMonths', () => {
  it('rolls over years in both directions', () => {
    expect(addMonths(1405, 12, 1)).toEqual({ jy: 1406, jm: 1 })
    expect(addMonths(1405, 1, -1)).toEqual({ jy: 1404, jm: 12 })
    expect(addMonths(1405, 9, 15)).toEqual({ jy: 1406, jm: 12 })
    expect(addMonths(1405, 9, -9)).toEqual({ jy: 1404, jm: 12 })
  })
  it('returns null past the supported years', () => {
    expect(addMonths(3177, 12, 1)).toBeNull()
    expect(addMonths(-61, 1, -1)).toBeNull()
  })
})

describe('shiftDay and shiftMonth', () => {
  it('moves across month and year ends', () => {
    expect(shiftDay({ jy: 1405, jm: 1, jd: 31 }, 1)).toEqual({ jy: 1405, jm: 2, jd: 1 })
    expect(shiftDay({ jy: 1403, jm: 12, jd: 30 }, 1)).toEqual({ jy: 1404, jm: 1, jd: 1 })
    expect(shiftDay({ jy: 1404, jm: 1, jd: 1 }, -1)).toEqual({ jy: 1403, jm: 12, jd: 30 })
    expect(shiftDay({ jy: 1405, jm: 9, jd: 14 }, 7)).toEqual({ jy: 1405, jm: 9, jd: 21 })
  })
  it('shiftMonth clamps the day to the shorter month', () => {
    expect(shiftMonth({ jy: 1405, jm: 6, jd: 31 }, 1)).toEqual({ jy: 1405, jm: 7, jd: 30 })
    expect(shiftMonth({ jy: 1404, jm: 11, jd: 30 }, 1)).toEqual({ jy: 1404, jm: 12, jd: 29 })
    expect(shiftMonth({ jy: 1405, jm: 1, jd: 5 }, -1)).toEqual({ jy: 1404, jm: 12, jd: 5 })
  })
  it('returns null past the supported years', () => {
    expect(shiftMonth({ jy: 3177, jm: 12, jd: 1 }, 1)).toBeNull()
  })
})

describe('nowJalali', () => {
  it('converts the given instant to the device zone, to the minute', () => {
    const now = new Date(2026, 11, 5, 18, 37, 42) // local wall clock: 5 December 2026
    expect(nowJalali(now)).toEqual({ jy: 1405, jm: 9, jd: 14, hour: 18, minute: 37 })
  })
})

describe('parseJalaliDate', () => {
  it.each([
    '۱۴۰۵/۰۷/۲۲', '1405-7-22', '1405.07.22', '14050722', '۱۴۰۵۰۷۲۲', '١٤٠٥/٠٧/٢٢', '1405 7 22', ' 1405/7/22 ', '۱۴۰۵،۷،۲۲',
    '1405/07-22', // mixed separators
  ])('reads %j as 22 Mehr 1405', (text) => {
    expect(parseJalaliDate(text)).toEqual({ ok: true, value: { jy: 1405, jm: 7, jd: 22 } })
  })
  it('accepts 30 Esfand only in a leap year', () => {
    expect(parseJalaliDate('1403/12/30').ok).toBe(true)
    expect(parseJalaliDate('1404/12/30').ok).toBe(false)
  })
  it.each([
    '', '   ', 'abc', '1405', '1405/7', '05/07/22', '1405/13/01', '1405/00/10', '1405/07/00', '1405/07/32', '1405/07/31',
    '1405/7/22/1', '1405//7/22', '140507221', '1405072', '1405/07/22 12:30', '1405/7/2.5', '-1405/07/22', '99999999', '0000/00/00',
  ])('reports %j as invalid, never a date made of zeros', (text) => {
    const r = parseJalaliDate(text)
    expect(r.ok).toBe(false)
    expect(r).not.toHaveProperty('value')
  })
  it('reads the date part of what formatJalali shows', () => {
    const shown = formatJalali('2025-03-20T21:00:00Z', 210)
    expect(shown.ok).toBe(true)
    if (shown.ok) expect(parseJalaliDate(shown.value.slice(0, 10))).toEqual({ ok: true, value: { jy: 1404, jm: 1, jd: 1 } })
  })
})
