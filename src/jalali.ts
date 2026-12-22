import * as jalaali from 'jalaali-js'
import { toPersianDigits } from './digits.js'
import type { Parsed } from './result.js'

/** A Jalali calendar date and wall-clock time (minute precision). */
export interface JalaliDateTime {
  jy: number
  jm: number
  jd: number
  hour: number
  minute: number
}

const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/
const MIN_YEAR = -61 // range supported by jalaali-js
const MAX_YEAR = 3177

export function isLeapJalali(jy: number): boolean {
  return jalaali.isLeapJalaaliYear(jy)
}

/** Days in a Jalali month (1 to 12); throws RangeError for a year or month out of range. */
export function jalaliMonthLength(jy: number, jm: number): number {
  if (!Number.isInteger(jy) || jy < MIN_YEAR || jy > MAX_YEAR || !Number.isInteger(jm) || jm < 1 || jm > 12) {
    throw new RangeError('invalid Jalali year or month')
  }
  return jalaali.jalaaliMonthLength(jy, jm)
}

/**
 * ISO 8601 instant to Jalali date and time.
 * `tzOffsetMinutes` is minutes east of UTC (Tehran standard time is 210); it defaults to the device's zone.
 */
export function isoToJalali(iso: string, tzOffsetMinutes?: number): Parsed<JalaliDateTime> {
  if (!ISO_RE.test(iso)) return { ok: false, error: 'not an ISO 8601 date and time' }
  const instant = new Date(iso)
  if (Number.isNaN(instant.getTime())) return { ok: false, error: 'not a real date' }
  // Date rolls "Feb 30" over to Mar 2: when the text has no offset shift, its date must survive.
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  const wall = new Date(Date.UTC(y!, m! - 1, d!))
  if (wall.getUTCFullYear() !== y || wall.getUTCMonth() !== m! - 1 || wall.getUTCDate() !== d) {
    return { ok: false, error: 'not a real date' }
  }
  const offset = tzOffsetMinutes ?? -instant.getTimezoneOffset()
  const local = new Date(instant.getTime() + offset * 60_000)
  const { jy, jm, jd } = jalaali.toJalaali(local.getUTCFullYear(), local.getUTCMonth() + 1, local.getUTCDate())
  return { ok: true, value: { jy, jm, jd, hour: local.getUTCHours(), minute: local.getUTCMinutes() } }
}

/** Jalali date and time to a UTC ISO 8601 string (`YYYY-MM-DDTHH:mm:00.000Z`). Same offset rule as `isoToJalali`. */
export function jalaliToIso(parts: JalaliDateTime, tzOffsetMinutes?: number): Parsed<string> {
  const { jy, jm, jd, hour, minute } = parts
  if (![jy, jm, jd, hour, minute].every(Number.isInteger)) return { ok: false, error: 'all parts must be whole numbers' }
  if (jy < MIN_YEAR || jy > MAX_YEAR || !jalaali.isValidJalaaliDate(jy, jm, jd)) return { ok: false, error: 'not a real Jalali date' }
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return { ok: false, error: 'not a real time' }
  const { gy, gm, gd } = jalaali.toGregorian(jy, jm, jd)
  const ms =
    tzOffsetMinutes === undefined
      ? new Date(gy, gm - 1, gd, hour, minute).getTime()
      : Date.UTC(gy, gm - 1, gd, hour, minute) - tzOffsetMinutes * 60_000
  return { ok: true, value: new Date(ms).toISOString() }
}

/** Display text such as `۱۴۰۵/۰۹/۱۴ ۱۲:۳۰`, or an invalid result when the ISO text is invalid. */
export function formatJalali(iso: string, tzOffsetMinutes?: number): Parsed<string> {
  const r = isoToJalali(iso, tzOffsetMinutes)
  if (!r.ok) return r
  const { jy, jm, jd, hour, minute } = r.value
  const p2 = (n: number) => String(n).padStart(2, '0')
  return { ok: true, value: toPersianDigits(`${jy}/${p2(jm)}/${p2(jd)} ${p2(hour)}:${p2(minute)}`) }
}
