# persian-kit

Persian (Jalali) calendar and Persian digit helpers in TypeScript, for any project that shows or reads Persian dates and numbers. Only dependency: [`jalaali-js`](https://www.npmjs.com/package/jalaali-js). No React, no storage, no DOM.

Not published to a registry: install it from git.

## Install

A plain git dependency, pinned to a version tag. The package builds itself on install (`prepare` runs `tsc`).

```sh
npm install github:meysammahfouzi/persian-kit#v1.0.0
```

```ts
import { parseNumber, formatNumber, isoToJalali, parseJalaliDate } from 'persian-kit'
```

ESM only. Types ship with the package and do not expose `jalaali-js` types.

## The rules

1. **Invalid input is reported, never turned into 0.** Parsers return `Parsed<T>` (`{ ok: true, value } | { ok: false, error }`). Empty text, letters, `1,5`, `1e5`, `1405/13/01` are all `ok: false`.
2. **Jalali to ISO and back keeps the date and time**, for any time zone offset.
3. A change to these rules is a breaking change and needs a major version.

## API

| Area | Functions |
|---|---|
| Digits | `toPersianDigits`, `toLatinDigits` (Persian and Arabic-Indic to Latin) |
| Numbers | `parseNumber(text)` accepts any digit set, `.` or `٫` decimals, `,` `٬` `،` thousands only in groups of three; `formatNumber(n, { decimals, grouping })` writes Persian digits with `٬` and `٫` |
| Conversion | `isoToJalali(iso, tzOffsetMinutes?)`, `jalaliToIso(parts, tzOffsetMinutes?)`, `formatJalali(iso, tz?)` (`۱۴۰۵/۰۹/۱۴ ۱۲:۳۰`) |
| Calendar | `isLeapJalali`, `jalaliMonthLength`, `jalaliWeekday` (0 = Saturday … 6 = Friday), `monthGrid` (leading blanks and length), `addMonths`, `shiftMonth`, `shiftDay`, `nowJalali` |
| Typed dates | `parseJalaliDate(text)` reads `۱۴۰۵/۰۷/۲۲`, `1405-7-22`, `1405.07.22`, `14050722` |
| Names | `JALALI_MONTH_NAMES`, `JALALI_WEEKDAY_NAMES`, `JALALI_WEEKDAY_INITIALS` (Saturday first, same order as `jalaliWeekday`) |

`tzOffsetMinutes` is minutes east of UTC (Tehran standard time is 210); left out, the device zone is used. Supported Jalali years: -61 to 3177 (the range of `jalaali-js`).

## Development

```sh
npm ci
npm run lint && npm run typecheck && npm test && npm run build
```

Releases: bump the version by hand (`npm version --no-git-tag-version`), rename the changelog's `[Unreleased]`, merge, then tag the squash commit on `main` (`git tag vX.Y.Z && git push origin vX.Y.Z`). Consumers pin that tag.

## License

[MIT](LICENSE)
