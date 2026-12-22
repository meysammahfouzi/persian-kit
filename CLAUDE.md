# CLAUDE.md

## Stack

TypeScript, ESM only, Vitest. One dependency: `jalaali-js`. No React, no storage, no DOM (ESLint enforces it). A general-purpose library: keep it free of anything specific to one consumer.

Rules that must not change without a major version: invalid input is reported as `{ ok: false }`, never turned into 0; Jalali to ISO and back keeps date and time.

Public API is `src/index.ts`; tests sit beside the code. `dist/` is built by `prepare` (consumers install from git), so keep relative imports with `.js` extensions and keep `jalaali-js` types out of the public types.

## Commands

- Install: `npm ci`
- Checks before a PR: `npm run lint && npm run typecheck && npm test && npm run build` (put the `ci-blocked` label on the PR before the first push; the local run is the check)

## Release

- Version files: package.json ("version" line only; package-lock.json carries it too, so run `npm version --no-git-tag-version`)
- Changelog: `CHANGELOG.md` (hand-written, `## [Unreleased]` on top)
- Checks: npm run lint && npm run typecheck && npm test && npm run build
- Deploy: none: a git tag on main is the release (`git tag vX.Y.Z && git push origin vX.Y.Z`); consumers pin the tag. Never publish to a registry.
- **First release:** `package.json` is already `1.0.0`. The first release must not bump it: only rename `## [Unreleased]` to `## 1.0.0 - <date>`, then tag `v1.0.0` on main's squash commit. Later releases bump by hand.
