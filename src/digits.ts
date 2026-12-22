import type { Parsed } from './result.js'

const PERSIAN_ZERO = 0x06f0
const ARABIC_ZERO = 0x0660
const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹'

/** Persian (۰-۹) and Arabic-Indic (٠-٩) digits to Latin; other characters are kept. */
export function toLatinDigits(s: string): string {
  return s.replace(/[۰-۹٠-٩]/g, (c) => {
    const code = c.charCodeAt(0)
    return String(code >= PERSIAN_ZERO + 0 && code <= PERSIAN_ZERO + 9 ? code - PERSIAN_ZERO : code - ARABIC_ZERO)
  })
}

/** Latin and Arabic-Indic digits to Persian digits; other characters are kept. */
export function toPersianDigits(s: string): string {
  return toLatinDigits(s).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]!)
}

/**
 * Number text as the user typed it, in any digit set, to a number.
 * Decimal separator: `.` or `٫`. Thousands separator: `,` `٬` `،`, accepted only in
 * proper groups of three ("1,234" yes, "1,5" no), so a typo never becomes a different number.
 * Anything else (empty, letters, two decimal points, "1e5", NaN) is invalid, never 0.
 */
export function parseNumber(input: string): Parsed<number> {
  const s = toLatinDigits(input.trim().replace(/[٬،]/g, ',').replace(/٫/g, '.').replace(/−/g, '-'))
  if (!/^-?(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?|\.\d+)$/.test(s)) {
    return { ok: false, error: 'not a number' }
  }
  const value = Number(s.replace(/,/g, ''))
  return Number.isFinite(value) ? { ok: true, value } : { ok: false, error: 'not a number' }
}

/** A number for display: Persian digits, `٬` between thousands (unless `grouping` is false), `٫` before decimals. */
export function formatNumber(n: number, options: { decimals?: number; grouping?: boolean } = {}): string {
  if (!Number.isFinite(n)) throw new RangeError('n must be a finite number')
  const text = options.decimals === undefined ? String(n) : n.toFixed(options.decimals)
  if (/e/i.test(text)) throw new RangeError('n is too large or too small to format')
  const [int = '', frac] = text.split('.')
  const grouped = options.grouping === false ? int : int.replace(/\B(?=(\d{3})+(?!\d))/g, '٬')
  return toPersianDigits(frac === undefined ? grouped : `${grouped}٫${frac}`)
}
