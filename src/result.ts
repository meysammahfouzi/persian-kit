/** Outcome of reading or converting user input: a value, or the reason it is invalid. */
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }
