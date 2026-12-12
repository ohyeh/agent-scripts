import { strict as assert } from 'node:assert'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import {
  afterSeq, anchorHash, audienceOf, awaiting, coverage, freshSince,
  gateSend, isUnhydrated, liveOwners, loadJson, nextReceipts, nextTarget,
  pageMessage, settled, USER_WAIT_MS,
} from '../bin/poll-core.mjs'

const u = (t, extra = {}) => ({ who: 'user', text: t, ...extra })
const b = (t, extra = {}) => ({ who: 'bot', text: t, ...extra })
const r = (at, working, ...msgs) => ({ state: 'ok', at, working, msgs })

// P1: Anchor & Dot Markdown normalization (C4)
assert.equal(anchorHash(pageMessage('one\n two')), anchorHash({ who: 'user', text: 'one two' }))
assert.equal(anchorHash(pageMessage('`code` **bold** # h1', 'dot'), 'dot'), anchorHash({ who: 'user', text: 'code bold h1' }, 'dot'))
assert.equal(anchorHash(pageMessage('`code` **bold**', 'dot'), 'dot'), anchorHash({ who: 'user', text: '你 code bold' }, 'dot'))
const prefix = 'a'.repeat(2000)
assert.notEqual(anchorHash(pageMessage(prefix + 'x')), anchorHash(pageMessage(prefix + 'y')))
for (let n = 1998; n <= 2004; n++) {
  const a = pageMessage(` \n ${'x'.repeat(n)} a`), b2 = pageMessage(`${'x'.repeat(n)} b`)
  assert.equal(a.text.length, Math.min(2000, n + 2)); assert.equal(!!a.cut, n + 2 > 2000); assert.notDeepEqual(a, b2)
}

// P2: Header & Audience isolation
for (const sid of ['abcdef12', '01234567']) {
  assert.deepEqual([sid, '*', 'deadbeef'].map((tag) => audienceOf(`[w:${tag}] reply`, sid)), ['mine', 'all', null])
  assert.equal(audienceOf(`quote [w:${sid}] reply`, sid), null)
}

// P3: Cursor Suffix Alignment, C1 ID Stability & Upgrade Boundary (C5)
assert.deepEqual(freshSince([], [u('a'), b('x')]), { fresh: [u('a'), b('x')], gap: false })
assert.deepEqual(freshSince([u('a'), b('x')], [u('a'), b('x'), u('b'), b('y')]).fresh, [u('b'), b('y')])
assert.deepEqual(freshSince([b('ok')], [b('ok'), u('q'), b('ok')]).fresh, [u('q'), b('ok')])
const win = (...ts) => ts.map((t, i) => (i % 2 ? b(t) : u(t)))
assert.deepEqual(freshSince(win('1', '2', '3', '4', '5', '6', '7', '8'), win('3', '4', '5', '6', '7', '8', '9', '10')).fresh, win('9', '10'))
const g = freshSince([b('gone')], [u('p'), b('1'), u('q'), b('2')])
assert.equal(g.gap, true); assert.deepEqual(g.fresh, [u('p'), b('1'), u('q'), b('2')])
assert.deepEqual(freshSince([{ who: 'bot', text: 'x'.repeat(2000) }], [{ who: 'bot', ...pageMessage('x'.repeat(2400)) }]), { fresh: [], gap: false })
// C1: Dot id prevents reply badge mutation from causing history-gap or duplicate re-emission
const dotCur = [u('q1', { id: 'user:t1', at: 't1' }), b('r1', { id: 'bot:t2', at: 't2' })]
const dotMut = [u('q1 1 則回覆', { id: 'user:t1', at: 't1' }), b('r1 查看回覆', { id: 'bot:t2', at: 't2' }), u('q2', { id: 'user:t3', at: 't3' })]
assert.deepEqual(freshSince(dotCur, dotMut), { fresh: [dotMut[2]], gap: false })
// C5: Upgrade boundary where old cursor has no `id` and new 0.3.60 read has `id`
assert.deepEqual(freshSince([u('hi', { at: 't1' }), b('ok', { at: 't2' })], [u('hi', { id: 'user:t1', at: 't1' }), b('ok', { id: 'bot:t2', at: 't2' })]), { fresh: [], gap: false })
assert.equal(freshSince([{ who: 'bot', at: 'a', text: 'dot [w:abcdef12] p' }], [{ who: 'bot', at: 'a', text: '[w:abcdef12] p' }]).fresh.length, 1)

// P4: Reply Settling & C2 Hydration Guard
assert.equal(settled(r(0, false, u('q'), b('A')), r(2000, false, u('q'), b('A'))), true)
assert.equal(settled(r(0, false, u('q'), b('A')), r(1000, false, u('q'), b('A'))), false)
assert.equal(settled(r(0, true, u('q'), b('A')), r(2000, false, u('q'), b('A'))), false)
assert.equal(settled(r(0, false, b('A'), b('B')), r(2000, false, b('A+'), b('B'))), false)
assert.equal(isUnhydrated(r(0, false, u(''), b(''))), true)
assert.equal(isUnhydrated(r(0, false, u(''), b('hi'))), true)
assert.equal(isUnhydrated(r(0, false, u('hi'), b(''))), false)
assert.equal(awaiting(r(0, false, u('q')), 0, USER_WAIT_MS - 1), true)
assert.equal(awaiting(r(0, false, u('q')), 0, USER_WAIT_MS), false)

// P5 & P7: Coverage Soundness & Binary-search afterSeq Equivalence
const batch = Array.from({ length: 12 }, (_, i) => ({ seq: i + 1 }))
for (let stop = 0; stop <= batch.length; stop++) assert.deepEqual(afterSeq(batch, stop), batch.filter((e) => e.seq > stop))
for (const live of [undefined, 1, 2]) for (const gen of [1, 2])
  for (const age of [-1, 0, 299999, 300000, 300001]) for (const loading of [false, true])
    for (const state of ['ok', 'challenge', 'tab-missing', 'stuck']) {
      assert.equal(coverage(live, { generation: gen, at: 500000 - age }, state, loading, 500000, live) === 'ok', live === gen && age >= 0 && age <= 300000 && !loading && state === 'ok')
    }

// P6 & P8: Receipt Bounding + Prototype Pollution + Liveness (C3)
let receipts = Object.fromEntries(Array.from({ length: 200 }, (_, i) => [`id-${i}`, { at: String(i).padStart(3, '0') }]))
for (const id of ['123', '__proto__', 'constructor']) {
  receipts = nextReceipts(receipts, id, { at: '999' })
  assert.equal(Object.keys(receipts).length, 200); assert.equal(Object.hasOwn(receipts, id), true)
  assert.equal(Object.hasOwn(nextReceipts(receipts, id, null), id), false)
}
assert.equal(nextTarget({ A: { unsettled: true, visitedAt: 1 }, B: { visitedAt: 2 } }, 'A', 0, 1000), 'A')
for (let n = 1; n <= 8; n++) for (let mask = 0; mask < 2 ** n; mask++) {
  const targets = Object.fromEntries(Array.from({ length: n }, (_, i) => ['t' + i, { awaiting: !!(mask & (1 << i)), visitedAt: 0 }]))
  let cur, since = 0
  for (let now = 1; now <= 40; now++) {
    const next = nextTarget(targets, cur, since, now, { dwell: 1, maxDwell: 8 })
    assert.ok(Object.hasOwn(targets, next))
    if (cur !== next) since = now
    cur = next; targets[cur].visitedAt = now
    if (now >= 8 + n) for (const t of Object.values(targets)) assert.ok(now - t.visitedAt <= 8 + n)
  }
}

// P9 & P10 & P11 & P12: Owners, GateSend, and Corrupt-JSON Isolation
assert.deepEqual(liveOwners({ cli: 0, a: 5, b: 20 }, 10, false), { cli: 0, b: 20 })
assert.deepEqual(liveOwners({ a: 5 }, 10, true), { a: 5 })
const roles = { front: 'aaaaaaaa-0000-0000-0000-000000000000', sandbox: 'bbbbbbbb-0000-0000-0000-000000000000', dot: 'cccccccc-dddd-eeee-ffff-000000000000~11111111111111111111111111111111' }
const ok = '[w:1a8de326] ⟨Claude⟩ #t1 ask｜hi'
assert.equal(gateSend({ roles, target: `grok:${roles.sandbox}`, text: ok }), null)
assert.equal(gateSend({ roles, target: `dot:${roles.dot}`, text: '[w:1a8de326] ⟨Claude⟩ ' + 'x'.repeat(4000) }).state, 'too-long')
assert.equal(gateSend({ roles, target: `grok:${roles.front}`, text: 'hi' }).state, 'bad-header')
assert.equal(gateSend({ roles, target: 'constructor:x', text: ok }).state, 'not-enabled')
const tmp = mkdtempSync(`${tmpdir()}/pw-`)
try {
  const f = `${tmp}/bad.json`; writeFileSync(f, '{broken')
  assert.deepEqual(loadJson(f, { ok: 1 }), { ok: 1 })
} finally { rmSync(tmp, { recursive: true, force: true }) }
console.log('PASS poll-core self-test (P1-P12)')
