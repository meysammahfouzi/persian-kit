import { describe, expect, it } from 'vitest'
import { formatNumber, parseNumber, toLatinDigits, toPersianDigits } from './digits.js'

describe('toPersianDigits', () => {
  it('converts Latin and Arabic-Indic digits', () => {
    expect(toPersianDigits('0123456789')).toBe('۰۱۲۳۴۵۶۷۸۹')
    expect(toPersianDigits('٠١٢٣٤٥٦٧٨٩')).toBe('۰۱۲۳۴۵۶۷۸۹')
  })
  it('keeps Persian digits and other characters', () => {
    expect(toPersianDigits('۱۲ ab:/')).toBe('۱۲ ab:/')
  })
})

describe('parseNumber', () => {
  it.each([
    ['۱۲٫۵', 12.5], ['١٢٫٥', 12.5], ['12.5', 12.5],
    ['۱۲۳۴', 1234], ['١٢٣٤', 1234], ['1234', 1234],
    ['۱۲٣4', 1234], // mixed digit sets
    ['۱٬۲۳۴٬۵۶۷', 1234567], ['1,234', 1234], ['۱،۲۳۴', 1234],
    ['  ۴۲ ', 42], ['-۵٫۲۵', -5.25], ['−5', -5], ['٫۵', 0.5],
  ])('reads %s as %s', (input, expected) => {
    expect(parseNumber(input)).toEqual({ ok: true, value: expected })
  })
  it('reads a typed zero as a valid zero', () => {
    for (const z of ['0', '۰', '٠', '0.0', '۰٫۰']) expect(parseNumber(z)).toEqual({ ok: true, value: 0 })
  })
  it.each(['', '   ', 'abc', '۱۲abc', '1.2.3', '۱٫۲٫۳', '٫', '.', '-', '1e5', 'NaN', 'Infinity', '1,5', '12,34', '1,2345', '5.', '--5', '1 2'])(
    'reports %j as invalid, never 0',
    (input) => {
      const r = parseNumber(input)
      expect(r.ok).toBe(false)
      expect(r).not.toHaveProperty('value')
    },
  )
})

describe('formatNumber without grouping', () => {
  it('writes plain Persian digits', () => {
    expect(formatNumber(2233, { grouping: false })).toBe('۲۲۳۳')
    expect(formatNumber(91400, { grouping: false })).toBe('۹۱۴۰۰')
    expect(formatNumber(36.79, { grouping: false })).toBe('۳۶٫۷۹')
    expect(formatNumber(1234.5, { grouping: false, decimals: 2 })).toBe('۱۲۳۴٫۵۰')
  })
})

describe('formatNumber', () => {
  it.each([
    [0, undefined, '۰'], [7, undefined, '۷'], [999, undefined, '۹۹۹'], [1000, undefined, '۱٬۰۰۰'],
    [1234567, undefined, '۱٬۲۳۴٬۵۶۷'], [-1234, undefined, '-۱٬۲۳۴'],
    [12.5, undefined, '۱۲٫۵'], [12.5, 2, '۱۲٫۵۰'], [1234.5, 1, '۱٬۲۳۴٫۵'], [3, 2, '۳٫۰۰'],
  ])('formats %s (decimals %s) as %s', (n, decimals, expected) => {
    expect(formatNumber(n, { decimals })).toBe(expected)
  })
  it.each([NaN, Infinity, -Infinity, 1e21, 1e-7])('rejects %s', (n) => {
    expect(() => formatNumber(n)).toThrow(RangeError)
  })
  it('round-trips through parseNumber', () => {
    for (const n of [0, 5, 1234.5, 1000000, -42.25]) {
      expect(parseNumber(formatNumber(n))).toEqual({ ok: true, value: n })
    }
  })
})

describe('toLatinDigits', () => {
  it('converts Persian and Arabic-Indic digits and keeps everything else', () => {
    expect(toLatinDigits('۰۱۲۳۴۵۶۷۸۹')).toBe('0123456789')
    expect(toLatinDigits('٠١٢٣٤٥٦٧٨٩')).toBe('0123456789')
    expect(toLatinDigits('۱۴۰۵/۰۷/۲۲ ab-1')).toBe('1405/07/22 ab-1')
    expect(toLatinDigits('')).toBe('')
  })
})
