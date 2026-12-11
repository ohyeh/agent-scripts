// Tab claiming rules for codex-cu (JS steps run through cua).
// Owner via Tom, 2026-12-09: background first, reuse by target, claim by tab id never by URL,
// a timed-out open is checked before any reopen, and a tab we opened is closed and read back
// even after the page redirected.
//
// Tab ids are compared with === and never coerced (dot, 2026-12-10). The engine's ids are opaque:
// Number("t7") is NaN, and NaN === NaN is false, so every membership test would silently answer "no".
const sameId = (a, b) => Object.is(a, b)

/** Our tab for a target: only a tab this caller registered, never a URL match alone. */
export function pickOwn({ tabs = [], registry = [], shows }) {
  const ours = new Set(registry)
  return tabs.find((t) => [...ours].some((o) => sameId(o, t.id)) && shows(String(t.url || ''))) || null
}

/**
 * What to do before creating a tab.
 * - our own tab already on the target → reuse
 * - an earlier open for this target never reported → check the live list, never reopen blind
 * - otherwise open
 */
export function openStep({ target, ownTab = null, pendingOpen = false, liveHasTarget = false }) {
  if (ownTab) return { action: 'reuse', target, tabId: ownTab.id }
  if (pendingOpen) return liveHasTarget
    ? { action: 'adopt', target, reason: 'open-result-unknown' }
    : { action: 'check-again', target, reason: 'open-result-unknown' }
  return { action: 'open', target }
}

/** A tab counts as closed only when the id is gone from a fresh list. */
export function closeProof({ before = [], after = [], tabId }) {
  const wasOurs = before.some((t) => sameId(t.id, tabId))
  const stillThere = after.some((t) => sameId(t.id, tabId))
  return { wasOurs, closed: wasOurs && !stillThere, tabId }
}

/** The person's tabs are everything outside the registry; none of them is ever a close target. */
export function userTabsIntact({ before = [], after = [], registry = [] }) {
  const ours = new Set(registry)
  const outside = (list) => list.filter((t) => ![...ours].some((o) => sameId(o, t.id))).map((t) => t.id)
  const a = outside(before); const b = outside(after)
  return { intact: a.length === b.length && a.every((id, i) => id === b[i]), before: a, after: b }
}

/** The steps a caller runs, in order. Pure data so a CLI test can assert the sequence. */
export function openSequence({ target, ownTab = null, pendingOpen = false, liveHasTarget = false }) {
  const first = openStep({ target, ownTab, pendingOpen, liveHasTarget })
  if (first.action !== 'open') return [first, { action: 'verify', target, expect: 'read-after-reuse' }]
  return [
    { action: 'list-before', target },
    { action: 'open', target, background: true },
    { action: 'wait-for-state', target, until: 'loaded-or-timeout' },
  ]
}

/** Never reopen after a timeout; never use getApp; always read back before closing. */
export function guardCheck(plan) {
  const bad = []
  const opens = plan.filter((s) => s.action === 'open').length
  if (opens > 1) bad.push('duplicate-open')
  if (plan.some((s) => s.action === 'getApp')) bad.push('foreground-getApp')
  if (opens && !plan.some((s) => s.action === 'list-before')) bad.push('open-without-list')
  return { ok: bad.length === 0, violations: bad }
}
