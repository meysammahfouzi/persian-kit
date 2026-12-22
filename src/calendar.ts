import * as jalaali from 'jalaali-js'
import { toLatinDigits } from './digits.js'
import { isoToJalali, jalaliMonthLength } from './jalali.js'
import type { Parsed } from './result.js'

/** A Jalali calendar day, without a time. */
export interface JalaliDay {
  jy: number
  jm: number
  jd: number
}

const MIN_YEAR = -61 // range supported by jalaali-js
const MAX_YEAR = 3177

/** Weekday of a Jalali date with Saturday first: 0 = Saturday, 1 = Sunday, … 6 = Friday. */
export function jalaliWeekday(jy: number, jm: number, jd: number): number {
  jalaliMonthLength(jy, jm) // validates year and month
  if (!Number.isInteger(jd) || jd < 1 || jd > jalaliMonthLength(jy, jm)) throw new RangeError('invalid Jalali day')
  const { gy, gm, gd } = jalaali.toGregorian(jy, jm, jd)
  const sundayFirst = new Date(Date.UTC(gy, gm - 1, gd)).getUTCDay()
  return (sundayFirst + 1) % 7
}

/** Shape of a month grid: empty cells before day 1 (Saturday-first week) and the number of days. */
export function monthGrid(jy: number, jm: number): { leadingBlanks: number; length: number } {
  return { leadingBlanks: jalaliWeekday(jy, jm, 1), length: jalaliMonthLength(jy, jm) }
}

/** The month `n` months after (or before, when negative) the given one, or null past the supported years. */
export function addMonths(jy: number, jm: number, n: number): { jy: number; jm: number } | null {
  const index = jy * 12 + (jm - 1) + n
  const year = Math.floor(index / 12)
  if (year < MIN_YEAR || year > MAX_YEAR) return null
  return { jy: year, jm: (index % 12 + 12) % 12 + 1 }
}

/** The day `n` days after (or before) the given one, or null past the supported years. */
export function shiftDay(day: JalaliDay, n: number): JalaliDay | null {
  const { gy, gm, gd } = jalaali.toGregorian(day.jy, day.jm, day.jd)
  const moved = new Date(Date.UTC(gy, gm - 1, gd + n))
  const { jy, jm, jd } = jalaali.toJalaali(moved.getUTCFullYear(), moved.getUTCMonth() + 1, moved.getUTCDate())
  return jy < MIN_YEAR || jy > MAX_YEAR ? null : { jy, jm, jd }
}

/** The same day-of-month `n` months away, clamped to the length of the target month. */
export function shiftMonth(day: JalaliDay, n: number): JalaliDay | null {
  const target = addMonths(day.jy, day.jm, n)
  if (!target) return null
  return { ...target, jd: Math.min(day.jd, jalaliMonthLength(target.jy, target.jm)) }
}

/** The current Jalali date and time in the device's zone, to the minute. */
export function nowJalali(now: Date = new Date()) {
  const r = isoToJalali(now.toISOString().slice(0, 19) + 'Z')
  if (!r.ok) throw new Error(r.error)
  return r.value
}

const SEP = '(?:\\s*[/\\-.،٫٬]\\s*|\\s+)' // exactly one separator
const TYPED_DATE = new RegExp(`^(\\d{4})${SEP}(\\d{1,2})${SEP}(\\d{1,2})$`)
const COMPACT_DATE = /^(\d{4})(\d{2})(\d{2})$/

/**
 * A Jalali date as a person types it: `۱۴۰۵/۰۷/۲۲`, `1405-7-22`, `1405.07.22` or `14050722`, in any digit set,
 * with one of `/`, `-`, `.`, `،`, `٫`, `٬` or spaces between the parts. The date must exist (30 Esfand only in a leap year);
 * anything else is invalid, never a date of zeros.
 */
export function parseJalaliDate(text: string): Parsed<JalaliDay> {
  const s = toLatinDigits(text.trim())
  const match = TYPED_DATE.exec(s) ?? COMPACT_DATE.exec(s)
  if (!match) return { ok: false, error: 'not a Jalali date such as 1405/07/22' }
  const [jy, jm, jd] = [Number(match[1]), Number(match[2]), Number(match[3])]
  if (jy < MIN_YEAR || jy > MAX_YEAR || !jalaali.isValidJalaaliDate(jy, jm, jd)) return { ok: false, error: 'not a real Jalali date' }
  return { ok: true, value: { jy, jm, jd } }
}
