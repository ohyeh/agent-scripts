// Pure logic of the poller: no I/O, so it runs under `node poll-core.mjs --self-test`.
import { siteOfTarget } from '../extension/target.js'
import { createHash } from 'node:crypto'

const key = (m) => JSON.stringify([m.who, m.at || '', m.text, m.h, m.id])
// A 0.20.0 cursor saved neither `cut` nor `h`; a missing hash on either side is the same message (ledger B2).
const same = (a, b) => a.id || b.id ? !!a.id && a.id === b.id
  : a.who === b.who && (a.at || '') === (b.at || '') && a.text === b.text && (a.h === undefined || b.h === undefined || a.h === b.h)

/** Find the longest suffix of the old window at the head of the new one. */
export function freshSince(cursor, msgs) {
  for (let n = Math.min(cursor.length, msgs.length); n > 0; n--) {
    if (cursor.slice(-n).every((m, j) => same(m, msgs[j]))) return { fresh: msgs.slice(n), gap: false }
  }
  if (!cursor.length) return { fresh: msgs, gap: false }
  return { fresh: msgs.filter((m) => !cursor.some((c) => same(c, m))), gap: msgs.length > 0 }
}

export const USER_WAIT_MS = 5 * 60_000

export const awaiting = (r, userSeenAt, now) => !!r.working ||
  (r.msgs.at(-1)?.who === 'user' && (userSeenAt === undefined || now - userSeenAt < USER_WAIT_MS))

export function settled(prev, cur, gapMs = 1500) {
  if (!prev || prev.state !== 'ok' || cur.state !== 'ok' || cur.working || prev.working) return false
  if (cur.at - prev.at < gapMs) return false
  return prev.msgs.length === cur.msgs.length && prev.msgs.every((m, i) => key(m) === key(cur.msgs[i]))
}

export const EMPTY_SETTLE_MS = 20_000

export function pageMessage(text) {
  const t = text.trim().replace(/\s+/g, ' ')
  if (t.length <= 2000) return { text: t }
  let h = 0x811c9dc5
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193) >>> 0
  return { text: t.slice(0, 2000), cut: true, h: h.toString(36) }
}

// Match the extension's normalized and possibly clipped message without storing the prompt.
export const anchorHash = ({ text, h }) => createHash('sha256').update(JSON.stringify([text, h])).digest('hex')

export const afterSeq = (events, seq) => events.filter(e => e.seq > seq)

export function coverage(live, ok, state, loading, now, pollGeneration) {
  if (!live) return 'ext-disconnected'
  if (live !== pollGeneration) return 'unverified'
  if (state && state !== 'ok' && !loading) return state
  if (!ok || ok.generation !== live) return 'unverified'
  if (!(ok.at <= now && now - ok.at <= 300_000)) return 'stale'
  return loading ? 'loading' : 'ok'
}

export function nextReceipts(receipts, id, receipt) {
  const next = { ...receipts }
  delete next[id]
  if (!receipt) return next
  const ordered = Object.entries({ ...next, [id]: receipt }).sort(([, a], [, b]) => a.at.localeCompare(b.at))
  return Object.fromEntries(ordered.slice(-200))
}

/**
 * Pick the target the one grok tab should show next.
 * After a minimum dwell, serve an overdue target before another awaiting target.
 * Otherwise stay on the current awaiting target up to maxDwell, then serve the oldest awaiting target;
 * else round robin after `dwell` ms. `w` = {target: {awaiting, visitedAt}}.
 */
export function nextTarget(w, current, since, now, { dwell = 15_000, maxDwell = 120_000 } = {}) {
  const ts = Object.keys(w)
  if (!ts.length) return null
  if (!current || !w[current]) return ts.sort((a, b) => (w[a].visitedAt || 0) - (w[b].visitedAt || 0))[0]
  const stayed = now - since
  const others = ts.filter((t) => t !== current).sort((a, b) => (w[a].visitedAt || 0) - (w[b].visitedAt || 0))
  if (stayed >= dwell && others.length && now - (w[others[0]].visitedAt || 0) >= maxDwell) return others[0]
  if (w[current].awaiting && stayed < maxDwell) return current
  const waiting = others.find((t) => w[t].awaiting)
  if (waiting) return waiting
  return stayed >= dwell && others.length ? others[0] : current
}

/** Owners still watching: no expiry (0), not yet expired, or any owner while the bot still works on a reply. */
export function liveOwners(owners, now, awaitingReply) {
  return Object.fromEntries(Object.entries(owners || {}).filter(([, exp]) => exp === 0 || exp > now || awaitingReply))
}

/**
 * What an agent's message starts with: its session's tag and its mark (`[w:<sid8>] ⟨Claude⟩`), or `[w:*]` for a
 * broadcast. An untagged message reads as the owner's, so the bridge never sends one.
 */
export const HEADER_RE = /^\s*\[w:([0-9a-z]{8}|\*)\] ⟨[A-Za-z]+⟩/

/**
 * The send gate (the whole of it lives in the bridge, so a caller that skips bawctl cannot skip it).
 * roles: {front, sandbox} grok bot UUIDs from roles.json. Returns null to go on, else {state, ...why}.
 */
export function gateSend({ roles, rolesError, target, text }) {
  if (typeof text !== 'string' || !text.trim()) return { state: 'empty' }
  if (text.length > 8000) return { state: 'too-long' }
  if (!HEADER_RE.test(text)) return { state: 'bad-header' }
  const t = String(target)
  const site = siteOfTarget(t)
  if (!site) return { state: 'not-enabled' }
  const noRoles = { state: 'no-roles', ...(rolesError ? { error: rolesError } : {}) }
  if (site !== 'grok') {
    // dot, muse and duet: named destinations only (roles.json `"<site>": "<id>"` or `["<primary>", "<more>", ...]`).
    const list = [roles?.[site]].flat().filter((u) => typeof u === 'string' && u)
    if (t === 'muse:main') return { state: 'not-front' } // the home page has no composer
    if (!list.length) return noRoles
    return list.some((u) => t === `${site}:${u}`) ? null : { state: 'not-front', ...(site === 'dot' ? { dot: list[0].slice(0, 8) } : {}) }
  }
  const fronts = [roles?.front, roles?.sandbox].flat().filter((u) => typeof u === 'string' && u)
  if (!fronts.length || !roles.front) return noRoles
  const uuid = t.slice(5).toLowerCase()
  return fronts.some((u) => u.toLowerCase() === uuid) ? null : { state: 'not-front', front: fronts[0].slice(0, 8) }
}

if (process.argv[2] === '--self-test') {
  const { strict: assert } = await import('node:assert')
  assert.equal(anchorHash(pageMessage('one\n two')), anchorHash({ who: 'user', text: 'one two' }))
  const prefix = 'a'.repeat(2000)
  assert.notEqual(anchorHash(pageMessage(prefix + 'x')), anchorHash(pageMessage(prefix + 'y')))
  const { audienceOf } = await import('../../scripts/lib/core.ts')
  for (const sid of ['abcdef12', '01234567']) {
    assert.deepEqual([sid, '*', 'deadbeef'].map(tag => audienceOf(`[w:${tag}] reply`, sid)), ['mine', 'all', null])
    assert.equal(audienceOf(`quote [w:${sid}] reply`, sid), null)
  }
  const u = (t) => ({ who: 'user', text: t })
  const b = (t) => ({ who: 'bot', text: t })
  assert.deepEqual(freshSince([], [u('a'), b('x')]), { fresh: [u('a'), b('x')], gap: false })
  assert.deepEqual(freshSince([], []), { fresh: [], gap: false })
  assert.deepEqual(freshSince([u('a'), b('x')], [u('a'), b('x'), u('b'), b('y')]).fresh, [u('b'), b('y')])
  assert.deepEqual(freshSince([u('a'), b('x')], [u('a'), b('x')]).fresh, [])
  assert.deepEqual(freshSince([b('ok')], [b('ok'), u('q'), b('ok')]).fresh, [u('q'), b('ok')])
  assert.deepEqual(freshSince([u('ping'), b('pong')], [u('ping'), b('pong'), u('ping'), b('pong')]).fresh, [u('ping'), b('pong')])
  const win = (...ts) => ts.map((t, i) => (i % 2 ? b(t) : u(t)))
  assert.deepEqual(freshSince(win('1', '2', '3', '4', '5', '6', '7', '8'), win('3', '4', '5', '6', '7', '8', '9', '10')).fresh, win('9', '10'))
  const g = freshSince([b('gone')], [u('p'), b('1'), u('q'), b('2')])
  assert.equal(g.gap, true); assert.deepEqual(g.fresh, [u('p'), b('1'), u('q'), b('2')]) // review: sol B02 (whole window on a gap)
  assert.deepEqual(freshSince([u('q'), b('')], [u('q'), b('pong')]), { fresh: [b('pong')], gap: true })
  assert.deepEqual(freshSince([b('x')], []), { fresh: [], gap: false })
  // A 0.20.0 cursor has no `h`; the same long reply must not read as new (ledger B2).
  const oldLong = { who: 'bot', text: 'x'.repeat(2000) }
  const newLong = { who: 'bot', ...pageMessage('x'.repeat(2400)) }
  assert.equal(newLong.cut, true)
  assert.deepEqual(freshSince([oldLong], [newLong]), { fresh: [], gap: false })
  // A fresh cursor carries `h` on both sides: a different whole text is still new.
  assert.equal(freshSince([newLong], [{ who: 'bot', ...pageMessage('x'.repeat(2401)) }]).fresh.length, 1)
  // Dot: 0.20.0 read the article text (with the author label); the bubble read differs, so the message is new only then.
  assert.equal(freshSince([{ who: 'bot', at: 'a', text: 'dot [w:abcdef12] p' }], [{ who: 'bot', at: 'a', text: '[w:abcdef12] p' }]).fresh.length, 1)
  assert.deepEqual(freshSince([{ who: 'bot', at: 'a', text: '[w:abcdef12] p' }], [{ who: 'bot', at: 'a', text: '[w:abcdef12] p', h: 'zz' }]), { fresh: [], gap: false })
  const r = (at, working, ...msgs) => ({ state: 'ok', at, working, msgs })
  assert.equal(settled(r(0, false, u('q'), b('A')), r(2000, false, u('q'), b('A'))), true)
  assert.equal(settled(r(0, false, u('q'), b('A')), r(1000, false, u('q'), b('A'))), false) // too soon
  assert.equal(settled(r(0, true, u('q'), b('A')), r(2000, false, u('q'), b('A'))), false) // was working
  assert.equal(settled(r(0, false, u('q'), b('A')), r(2000, false, u('q'), b('AB'))), false) // still growing
  assert.equal(settled(r(0, false, b('A'), b('B')), r(2000, false, b('A+'), b('B'))), false) // an earlier one still grows (sol B12)
  assert.equal(settled(r(0, false, b('A'), u('note')), r(2000, false, b('A'), u('note'))), true) // a later owner note does not pin A (neon F2)
  assert.equal(settled(r(0, null, b('A')), r(15000, null, b('A'))), true) // the dot: no working signal
  assert.equal(awaiting(r(0, false, u('q')), undefined, 0), true)
  assert.equal(awaiting(r(0, false, u('q')), 0, USER_WAIT_MS - 1), true)
  assert.equal(awaiting(r(0, false, u('q')), 0, USER_WAIT_MS), false) // a notice with no reply stops pinning (neon F2)
  assert.equal(awaiting(r(0, true, b('x')), 0, 1e12), true)
  assert.deepEqual(pageMessage('  a\n\n b  '), { text: 'a b' })
  assert.equal(settled({ state: 'ok', at: 0, msgs: [{ who: 'bot', text: 'x', h: '1' }] }, { state: 'ok', at: 2000, msgs: [{ who: 'bot', text: 'x', h: '2' }] }), false)
  for (let n = 1998; n <= 2004; n++) {
    const text = 'x'.repeat(n)
    const a = pageMessage(` \n ${text} a`)
    const b = pageMessage(`${text} b`)
    assert.equal(a.text.length, Math.min(2000, n + 2))
    assert.equal(!!a.cut, n + 2 > 2000)
    assert.notDeepEqual(a, b)
  }
  const batch = Array.from({ length: 8 }, (_, i) => ({ seq: i + 1 }))
  for (const live of [undefined, 1, 2]) for (const generation of [1, 2])
    for (const age of [-1, 0, 299999, 300000, 300001]) for (const loading of [false, true])
      for (const state of ['ok', 'challenge', 'tab-missing', 'stuck']) {
        const result = coverage(live, { generation, at: 500000 - age }, state, loading, 500000, live)
        assert.equal(result === 'ok', live === generation && age >= 0 && age <= 300000 && !loading && state === 'ok')
        assert.notEqual(coverage(live, undefined, state, loading, 500000, live), 'ok')
        assert.equal(coverage(2, { generation: 1, at: 1 }, state, loading, 2, 1), 'unverified')
      }
  for (let stop = 0; stop <= batch.length; stop++) {
    assert.deepEqual([...batch.slice(0, stop), ...afterSeq(batch, stop)], batch)
  }
  let receipts = Object.fromEntries(Array.from({ length: 200 }, (_, i) => [`id-${i}`, { at: String(i).padStart(3, '0') }]))
  for (const id of ['123', '__proto__', 'constructor']) {
    receipts = nextReceipts(receipts, id, { at: '999' })
    assert.equal(Object.keys(receipts).length, 200)
    assert.equal(Object.hasOwn(receipts, id), true)
    assert.equal(Object.hasOwn(nextReceipts(receipts, id, null), id), false)
  }
  const w = { A: { awaiting: false, visitedAt: 1 }, B: { awaiting: false, visitedAt: 2 } }
  assert.equal(nextTarget(w, 'A', 0, 10_000), 'A')
  assert.equal(nextTarget(w, 'A', 0, 16_000), 'B')
  assert.equal(nextTarget({ ...w, B: { awaiting: true, visitedAt: 2 } }, 'A', 0, 1_000), 'B')
  assert.equal(nextTarget({ ...w, A: { awaiting: true, visitedAt: 1 } }, 'A', 0, 60_000), 'A')
  assert.equal(nextTarget({ ...w, A: { awaiting: true, visitedAt: 1 } }, 'A', 0, 130_000), 'B')
  // A pair of permanently awaiting threads must not starve a third thread.
  for (let n = 1; n <= 8; n++) for (let mask = 0; mask < 2 ** n; mask++) {
    const targets = Object.fromEntries(Array.from({ length: n }, (_, i) =>
      ['t' + i, { awaiting: !!(mask & (1 << i)), visitedAt: 0 }]))
    let current, since = 0
    for (let now = 1; now <= 40; now++) {
      const next = nextTarget(targets, current, since, now, { dwell: 1, maxDwell: 8 })
      assert.ok(Object.hasOwn(targets, next))
      if (current !== next) since = now
      current = next
      targets[current].visitedAt = now
      if (now >= 8 + n) for (const t of Object.values(targets)) assert.ok(now - t.visitedAt <= 8 + n)
    }
  }
  assert.deepEqual(liveOwners({ cli: 0, a: 5, b: 20 }, 10, false), { cli: 0, b: 20 })
  assert.deepEqual(liveOwners({ a: 5 }, 10, true), { a: 5 }) // still working: kept past expiry
  assert.deepEqual(liveOwners(undefined, 10, false), {})
  const roles = { front: 'aaaaaaaa-0000-0000-0000-000000000000', sandbox: 'bbbbbbbb-0000-0000-0000-000000000000' }
  const ok = '[w:1a8de326] ⟨Claude⟩ #t1 ask｜hi'
  assert.equal(gateSend({ roles, target: `grok:${roles.sandbox}`, text: ok }), null)
  assert.equal(gateSend({ roles, target: `grok:${roles.front}`, text: '[w:*] ⟨Claude⟩ all' }), null)
  assert.equal(gateSend({ roles, target: `grok:${roles.front}`, text: 'hi' }).state, 'bad-header')
  assert.equal(gateSend({ roles, target: `grok:${roles.front}`, text: '[w:t254u] ⟨Claude⟩ x' }).state, 'bad-header')
  assert.equal(gateSend({ roles, target: 'grok:cccccccc-0000-0000-0000-000000000000', text: ok }).state, 'not-front')
  assert.equal(gateSend({ roles: {}, target: `grok:${roles.front}`, text: ok }).state, 'no-roles')
  // synthetic, never the owner's real dot: this repo is public (SKILL.md: UUIDs differ per account)
  const DOT = 'cccccccc-dddd-eeee-ffff-000000000000~11111111111111111111111111111111'
  // the dot is allowed only when roles names it; grok behavior is unchanged
  assert.equal(gateSend({ roles, target: `dot:${DOT}`, text: ok }).state, 'no-roles')
  assert.equal(gateSend({ roles: { ...roles, dot: DOT }, target: `dot:${DOT}`, text: ok }), null)
  assert.equal(gateSend({ roles: { ...roles, dot: DOT }, target: 'dot:other', text: ok }).state, 'not-front')
  assert.equal(gateSend({ roles: { ...roles, dot: DOT }, target: `dot:${DOT}`, text: 'hi' }).state, 'bad-header')
  assert.equal(gateSend({ roles: { ...roles, dot: DOT }, target: 'grok:cccccccc-0000-0000-0000-000000000000', text: ok }).state, 'not-front')
  assert.equal(gateSend({ roles: { ...roles, dot: DOT }, target: `grok:${roles.front}`, text: ok }), null)
  assert.equal(gateSend({ roles, target: `grok:${roles.front}`, text: ' ' }).state, 'empty')
  // muse and duet: one named destination each, same gate as the dot
  const CHAN = 'chan_00000000000000000000000A'
  const MUSE = '00000000-0000-4000-8000-000000000001'
  assert.equal(gateSend({ roles, target: `muse:${MUSE}`, text: ok }).state, 'no-roles')
  assert.equal(gateSend({ roles: { ...roles, muse: MUSE }, target: `muse:${MUSE}`, text: ok }), null)
  assert.equal(gateSend({ roles: { ...roles, muse: MUSE }, target: 'muse:main', text: ok }).state, 'not-front')
  assert.deepEqual(gateSend({ roles: { ...roles, muse: MUSE }, target: `muse:${MUSE.replace('1', '3')}`, text: ok }), { state: 'not-front' })
  // a list: primary first, more threads added over time; each listed one is sendable, others are not
  const MUSE2 = '00000000-0000-4000-8000-000000000002' // any second id
  assert.equal(gateSend({ roles: { ...roles, muse: [MUSE, MUSE2] }, target: `muse:${MUSE2}`, text: ok }), null)
  assert.equal(gateSend({ roles: { ...roles, muse: [MUSE, MUSE2] }, target: `muse:${MUSE}`, text: ok }), null)
  assert.equal(gateSend({ roles: { ...roles, muse: [MUSE, MUSE2] }, target: 'muse:main', text: ok }).state, 'not-front')
  assert.equal(gateSend({ roles: { ...roles, muse: [] }, target: `muse:${MUSE}`, text: ok }).state, 'no-roles')
  assert.equal(gateSend({ roles, target: `duet:${CHAN}`, text: ok }).state, 'no-roles')
  assert.equal(gateSend({ roles: { ...roles, duet: CHAN }, target: `duet:${CHAN}`, text: ok }), null)
  assert.equal(gateSend({ roles: { ...roles, duet: CHAN }, target: 'duet:chan_other', text: ok }).state, 'not-front')
  assert.deepEqual(gateSend({ roles: { ...roles, dot: DOT }, target: 'dot:other', text: ok }), { state: 'not-front', dot: DOT.slice(0, 8) })
  assert.equal(gateSend({ roles, rolesError: 'bad json', target: `duet:${CHAN}`, text: ok }).error, 'bad json')
  assert.equal(gateSend({ roles, target: 'other:x', text: ok }).state, 'not-enabled')
  assert.equal(gateSend({ roles, target: 'constructor:x', text: ok }).state, 'not-enabled')
  console.log('PASS poll-core self-test')
}
