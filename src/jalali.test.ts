import { describe, expect, it } from 'vitest'
import { formatJalali, isLeapJalali, isoToJalali, jalaliMonthLength, jalaliToIso } from './jalali.js'

const TEHRAN = 210 // minutes east of UTC, standard time
const at = (jy: number, jm: number, jd: number, hour = 12, minute = 0) => ({ jy, jm, jd, hour, minute })
const j = (iso: string, tz = 0) => {
  const r = isoToJalali(iso, tz)
  if (!r.ok) throw new Error(r.error)
  return [r.value.jy, r.value.jm, r.value.jd]
}

describe('leap years and month lengths', () => {
  it('knows leap and non-leap years', () => {
    expect(isLeapJalali(1403)).toBe(true)
    expect(isLeapJalali(1404)).toBe(false)
  })
  it('Esfand has 30 days in a leap year and 29 otherwise', () => {
    expect(jalaliMonthLength(1403, 12)).toBe(30)
    expect(jalaliMonthLength(1404, 12)).toBe(29)
  })
  it('months 1-6 have 31 days and 7-11 have 30', () => {
    expect(jalaliMonthLength(1404, 6)).toBe(31)
    expect(jalaliMonthLength(1404, 7)).toBe(30)
  })
  it.each([[1404, 0], [1404, 13], [1404, 1.5], [5000, 1]])('rejects year %s month %s', (y, m) => {
    expect(() => jalaliMonthLength(y, m)).toThrow(RangeError)
  })
})

describe('isoToJalali boundaries', () => {
  it('month ends: 31 Farvardin to 1 Ordibehesht, 30 Shahrivar to 1 Mehr, 30 Bahman to 1 Esfand', () => {
    expect(j('2025-04-20T12:00:00Z')).toEqual([1404, 1, 31])
    expect(j('2025-04-21T12:00:00Z')).toEqual([1404, 2, 1])
    expect(j('2025-09-22T12:00:00Z')).toEqual([1404, 6, 31])
    expect(j('2025-09-23T12:00:00Z')).toEqual([1404, 7, 1])
    expect(j('2026-02-19T12:00:00Z')).toEqual([1404, 11, 30])
    expect(j('2026-02-20T12:00:00Z')).toEqual([1404, 12, 1])
  })
  it('year end in a leap year: 30 Esfand 1403 then 1 Farvardin 1404', () => {
    expect(j('2025-03-20T12:00:00Z')).toEqual([1403, 12, 30])
    expect(j('2025-03-21T12:00:00Z')).toEqual([1404, 1, 1])
  })
  it('year end in a non-leap year: 29 Esfand 1404 then 1 Farvardin 1405', () => {
    expect(j('2026-03-20T12:00:00Z')).toEqual([1404, 12, 29])
    expect(j('2026-03-21T12:00:00Z')).toEqual([1405, 1, 1])
  })
  it('the time zone can move the date across midnight', () => {
    expect(j('2025-03-20T21:00:00Z', 0)).toEqual([1403, 12, 30])
    expect(j('2025-03-20T21:00:00Z', TEHRAN)).toEqual([1404, 1, 1])
    expect(isoToJalali('2025-03-20T21:00:00Z', TEHRAN)).toMatchObject({ ok: true, value: { hour: 0, minute: 30 } })
  })
  it('uses the device zone when no offset is given', () => {
    const iso = '2025-03-20T12:00:00Z'
    const offset = -new Date(iso).getTimezoneOffset()
    expect(isoToJalali(iso)).toEqual(isoToJalali(iso, offset))
  })
  it.each(['', 'abc', '2025-03-20', '2025-13-01T00:00:00Z', '2025-02-30T00:00:00Z', '2025-03-20 12:00', '2025-03-20T12:00'])(
    'reports %j as invalid',
    (iso) => {
      expect(isoToJalali(iso, 0).ok).toBe(false)
    },
  )
})

describe('jalaliToIso', () => {
  it('converts a valid date and time', () => {
    expect(jalaliToIso(at(1403, 12, 30, 12, 30), 0)).toEqual({ ok: true, value: '2025-03-20T12:30:00.000Z' })
    expect(jalaliToIso(at(1404, 1, 1, 0, 30), TEHRAN)).toEqual({ ok: true, value: '2025-03-20T21:00:00.000Z' })
  })
  it('accepts 30 Esfand only in a leap year', () => {
    expect(jalaliToIso(at(1403, 12, 30), 0).ok).toBe(true)
    expect(jalaliToIso(at(1404, 12, 30), 0).ok).toBe(false)
    expect(jalaliToIso(at(1404, 12, 29), 0).ok).toBe(true)
  })
  it.each([
    ['month 13', at(1404, 13, 1)], ['month 0', at(1404, 0, 1)], ['day 0', at(1404, 1, 0)],
    ['31 Mehr', at(1404, 7, 31)], ['32 Farvardin', at(1404, 1, 32)], ['hour 24', at(1404, 1, 1, 24)],
    ['minute 60', at(1404, 1, 1, 12, 60)], ['negative hour', at(1404, 1, 1, -1)], ['fraction', at(1404, 1, 1.5)],
    ['NaN day', at(1404, 1, NaN)], ['year out of range', at(3178, 1, 1)],
  ])('reports %s as invalid', (_name, parts) => {
    expect(jalaliToIso(parts, 0).ok).toBe(false)
  })
  it('without an offset it uses the device zone', () => {
    const r = jalaliToIso(at(1404, 6, 15, 8, 5))
    expect(r.ok).toBe(true)
    if (r.ok) expect(isoToJalali(r.value)).toEqual({ ok: true, value: at(1404, 6, 15, 8, 5) })
  })
})

describe('round trip keeps the date and time', () => {
  const samples = [
    at(1403, 1, 1, 0, 0), at(1403, 12, 30, 23, 59), at(1404, 1, 1, 0, 0), at(1404, 6, 31, 23, 59),
    at(1404, 7, 1, 0, 1), at(1404, 12, 29, 23, 59), at(1405, 1, 1, 0, 0), at(1405, 12, 29, 12, 34),
  ]
  it.each(samples)('Jalali to ISO and back: %j', (parts) => {
    for (const tz of [0, TEHRAN, -300, undefined]) {
      const iso = jalaliToIso(parts, tz)
      expect(iso.ok).toBe(true)
      if (iso.ok) expect(isoToJalali(iso.value, tz)).toEqual({ ok: true, value: parts })
    }
  })
  it('every day of 1403 to 1405 survives the trip, with the right month lengths', () => {
    let days = 0
    for (const jy of [1403, 1404, 1405]) {
      for (let jm = 1; jm <= 12; jm++) {
        for (let jd = 1; jd <= jalaliMonthLength(jy, jm); jd++) {
          const iso = jalaliToIso(at(jy, jm, jd, 12, 0), TEHRAN)
          expect(iso.ok).toBe(true)
          if (iso.ok) expect(isoToJalali(iso.value, TEHRAN)).toEqual({ ok: true, value: at(jy, jm, jd, 12, 0) })
          days++
        }
      }
    }
    expect(days).toBe(366 + 365 + 365)
  })
  it('ISO to Jalali and back', () => {
    for (const iso of ['2025-03-20T20:29:00.000Z', '2025-03-20T20:30:00.000Z', '2026-03-20T23:59:00.000Z', '2024-02-29T00:00:00.000Z']) {
      const r = isoToJalali(iso, TEHRAN)
      expect(r.ok).toBe(true)
      if (r.ok) expect(jalaliToIso(r.value, TEHRAN)).toEqual({ ok: true, value: iso })
    }
  })
})

describe('formatJalali', () => {
  it('shows Persian digits and zero-padding', () => {
    expect(formatJalali('2025-03-20T21:00:00Z', TEHRAN)).toEqual({ ok: true, value: '۱۴۰۴/۰۱/۰۱ ۰۰:۳۰' })
    expect(formatJalali('2025-03-20T12:00:00Z', 0)).toEqual({ ok: true, value: '۱۴۰۳/۱۲/۳۰ ۱۲:۰۰' })
  })
  it('reports invalid input', () => {
    expect(formatJalali('nope').ok).toBe(false)
  })
})
