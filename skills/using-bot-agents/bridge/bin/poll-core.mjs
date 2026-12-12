// Pure logic of the poller + JSON persistence helpers (`node poll-core.mjs --self-test`).
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { SITES, siteOfTarget } from '../extension/target.js'

export function loadJson(file, fallback, audit) {
  if (!existsSync(file)) return structuredClone(fallback)
  try { return JSON.parse(readFileSync(file, 'utf8')) }
  catch (e) {
    const bak = `${file}.corrupt-${Date.now()}`
    try { renameSync(file, bak) } catch {}
    audit?.({ ev: 'state-corrupt', file, bak, error: String(e.message) })
    return structuredClone(fallback)
  }
}

export function saveJson(file, data, indent) {
  const tmp = `${file}.tmp`
  writeFileSync(tmp, JSON.stringify(data, null, indent))
  renameSync(tmp, file)
}

export const TAG_RE = /^\s*\[w:([0-9a-z]{8}|\*)\]/
export const HEADER_RE = /^\s*\[w:([0-9a-z]{8}|\*)\] ⟨[A-Za-z]+⟩/
export const audienceOf = (text, token) => { const m = TAG_RE.exec(text); return !m ? null : m[1] === '*' ? 'all' : m[1] === token ? 'mine' : null }

const key = (m) => JSON.stringify([m.who, m.at || '', m.text, m.h, m.id])
const same = (a, b) => a.id && b.id ? a.id === b.id
  : a.who === b.who && (a.at || '') === (b.at || '') && a.text === b.text && (a.h === undefined || b.h === undefined || a.h === b.h)

export function freshSince(cursor, msgs) {
  for (let n = Math.min(cursor.length, msgs.length); n > 0; n--) {
    if (cursor.slice(-n).every((m, j) => same(m, msgs[j]))) return { fresh: msgs.slice(n), gap: false }
  }
  if (!cursor.length) return { fresh: msgs, gap: false }
  return { fresh: msgs.filter((m) => !cursor.some((c) => same(c, m))), gap: msgs.length > 0 }
}

export const USER_WAIT_MS = 5 * 60_000
export const EMPTY_SETTLE_MS = 20_000
export const awaiting = (r, userSeenAt, now) => !!r.working || (r.msgs.at(-1)?.who === 'user' && (userSeenAt === undefined || now - userSeenAt < USER_WAIT_MS))
export const isUnhydrated = (r) => !!r?.msgs?.length && (r.msgs.every((m) => !m.text) || r.msgs.some((m) => m.who === 'user' && !m.text))

export function settled(prev, cur, gapMs = 1500) {
  if (!prev || prev.state !== 'ok' || cur.state !== 'ok' || cur.working || prev.working) return false
  if (cur.at - prev.at < gapMs) return false
  return prev.msgs.length === cur.msgs.length && prev.msgs.every((m, i) => key(m) === key(cur.msgs[i]))
}

export function pageMessage(text, site) {
  const s = site === 'dot' ? text.replace(/[`*_~#>]/g, '').trim().replace(/\s+/g, ' ').replace(/^你\s+/, '') : text.trim().replace(/\s+/g, ' ')
  if (s.length <= 2000) return { text: s }
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0
  return { text: s.slice(0, 2000), cut: true, h: h.toString(36) }
}

export const anchorHash = ({ text, h }, site) => createHash('sha256').update(JSON.stringify([
  site === 'dot' ? text.replace(/[`*_~#>]/g, '').trim().replace(/\s+/g, ' ').replace(/^你\s+/, '') : text, h,
])).digest('hex')

export function afterSeq(events, seq) {
  let lo = 0, hi = events.length
  while (lo < hi) { const mid = (lo + hi) >> 1; if (events[mid].seq <= seq) lo = mid + 1; else hi = mid }
  return events.slice(lo)
}

export function coverage(live, ok, state, loading, now, pollGeneration) {
  if (!live) return 'ext-disconnected'
  if (live !== pollGeneration) return 'unverified'
  if (state && state !== 'ok' && !loading) return state
  if (!ok || ok.generation !== live) return 'unverified'
  if (!(ok.at <= now && now - ok.at <= 300_000)) return 'stale'
  return loading ? 'loading' : 'ok'
}

export function nextReceipts(receipts, id, receipt) {
  const next = { ...receipts }; delete next[id]
  if (!receipt) return next
  return Object.fromEntries(Object.entries({ ...next, [id]: receipt }).sort(([, a], [, b]) => a.at.localeCompare(b.at)).slice(-200))
}

export function nextTarget(w, current, since, now, { dwell = 15_000, maxDwell = 120_000 } = {}) {
  const ts = Object.keys(w); if (!ts.length) return null
  if (!current || !w[current]) return ts.sort((a, b) => (w[a].visitedAt || 0) - (w[b].visitedAt || 0))[0]
  const stayed = now - since, others = ts.filter((t) => t !== current).sort((a, b) => (w[a].visitedAt || 0) - (w[b].visitedAt || 0))
  if (stayed >= dwell && others.length && now - (w[others[0]].visitedAt || 0) >= maxDwell) return others[0]
  if ((w[current].awaiting || w[current].unsettled) && stayed < maxDwell) return current
  const waiting = others.find((t) => w[t].awaiting || w[t].unsettled)
  return waiting || (stayed >= dwell && others.length ? others[0] : current)
}

export const liveOwners = (owners, now, awaitingReply) => Object.fromEntries(Object.entries(owners || {}).filter(([, exp]) => exp === 0 || exp > now || awaitingReply))

export function gateSend({ roles, rolesError, target, text }) {
  if (typeof text !== 'string' || !text.trim()) return { state: 'empty' }
  const t = String(target), site = siteOfTarget(t)
  if (text.length > (SITES[site]?.maxChars ?? 8000)) return { state: 'too-long' }
  if (!HEADER_RE.test(text)) return { state: 'bad-header' }
  if (!site) return { state: 'not-enabled' }
  const noRoles = { state: 'no-roles', ...(rolesError ? { error: rolesError } : {}) }
  if (site !== 'grok') {
    const list = [roles?.[site]].flat().filter((u) => typeof u === 'string' && u)
    if (t === 'muse:main') return { state: 'not-front' }
    if (!list.length) return noRoles
    return list.some((u) => t === `${site}:${u}`) ? null : { state: 'not-front', ...(site === 'dot' ? { dot: list[0].slice(0, 8) } : {}) }
  }
  const fronts = [roles?.front, roles?.sandbox].flat().filter((u) => typeof u === 'string' && u)
  if (!fronts.length || !roles.front) return noRoles
  const uuid = t.slice(5).toLowerCase()
  return fronts.some((u) => u.toLowerCase() === uuid) ? null : { state: 'not-front', front: fronts[0].slice(0, 8) }
}

if (process.argv[2] === '--self-test') import('../test/poll-core.test.mjs').catch((e) => { console.error(e); process.exit(1) })
