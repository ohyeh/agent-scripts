// Band render test (mods/README.md "How to check a surface"): rows and header as text, real row shapes.
// Run: node --test mods/bot-agent-watch/tests/band.test.mjs
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { cells, fit } from '../hooks/lib/core.ts'
import { headerTail, rowParts, rowText } from '../hooks/band.ts'

const NOW = 1_000_000_000
const FORGET = '[ ✕ forget ]'
const row = (r, width = 100) =>
  rowText(rowParts({ watched: true, awaiting: false, onTab: false, ...r }, NOW, width, cells(FORGET)), FORGET)
const GROK = 'grok:ac2ef850-8fa2-4b80-a515-7bfb6c4684b9'
const DOT = 'dot:21c6ad36e24b8c2f9045f67aa492a8e376af802876e6b1672a7bc32ada5f1a74~6b106dbf69a08199b5298803064bfa5a'
const MUSE = 'muse:96274a86-47aa-4054-b307-484317f10f7c'
const DUET = 'duet:chan_013o1k2mnZeMBffQ8Pg8oQdR'
const head = { bots: 4, waiting: 1, bridge: 'ok', lastRead: NOW - 3000, stale: false, now: NOW, running: '0.21.14' }
const lines = []
const show = (label, text) => { lines.push(`${label.padEnd(16)}${text}`); return text }

test('rows carry the site, the READ-tab mark and the wording per site', () => {
  assert.equal(show('grok replying', row({ target: GROK, name: 'NOVA agent', awaiting: true, onTab: true, last: '[w:2fee9e98] #kobo-simple…' })),
    `  ◐ grok NOVA agent replying · on tab ${FORGET} 「[w:2fee9e98] #kobo-simple…」`)
  assert.equal(show('dot new reply', row({ target: DOT, lastWake: NOW - 40_000, wakes: 1, last: '[w:2fee9e98] #q5 result' })),
    `  ✦ dot  dot new reply 40s ago · woke 1× ${FORGET} 「[w:2fee9e98] #q5 result」`)
  assert.equal(show('muse listening', row({ target: MUSE })), `  ● muse 96274a86 listening ${FORGET}`)
  assert.equal(show('duet stuck', row({ target: DUET, problem: 'stuck' })), `  ▲ duet chan_013 stuck ${FORGET}`)
  assert.equal(show('dot awaiting', row({ target: DOT, awaiting: true })), `  ◐ dot  dot awaiting ${FORGET}`) // no working signal: not "replying"
  assert.equal(show('dot idle', row({ target: DOT, watched: false })), `  ● dot  dot idle ${FORGET}`)
})

test('a row never exceeds the width and keeps its site tag at 60 columns', () => {
  const r = row({ target: GROK, name: 'NOVA 替身·agent 很長很長很長的名字', awaiting: true, onTab: true, wakes: 12 }, 60)
  show('narrow 60', r)
  assert.ok(cells(r) <= 60, `row too wide: ${cells(r)}`)
  assert.match(r, /^ {2}◐ grok /)
})

test('header: version note first, symbol with every warning (rule 5)', () => {
  assert.equal(show('header ok', headerTail(head)), '· 4 bots · 1 replying · read 3s ago ')
  assert.equal(show('header ⟳', headerTail({ ...head, running: '0.21.7', installed: '0.21.10' })), '· ⟳ 0.21.10 · 4 bots · 1 replying · read 3s ago ')
  assert.equal(headerTail({ ...head, installed: '0.21.14' }), headerTail(head)) // same version: no marker
  assert.equal(headerTail({ ...head, installed: undefined }), headerTail(head)) // dev load or unreadable: no marker
  assert.equal(show('header stale', headerTail({ ...head, stale: true, lastRead: NOW - 180_000 })), '· 4 bots · 1 replying · ! read 3m ago ')
  assert.equal(headerTail({ ...head, stale: true, lastRead: undefined }), '· 4 bots · 1 replying · ! no page read yet ')
  assert.equal(show('header down', headerTail({ ...head, bridge: 'bridge-down' })), '· 4 bots · 1 replying · ⚠ bridge bridge-down ')
  assert.equal(show('header wake', headerTail({ ...head, refusals: 2 })), '· 4 bots · 1 replying · ! wake pending · read 3s ago ')
  assert.match(headerTail({ ...head, pollError: 'boom' }), /⚠ poll error: boom/)
  assert.equal(headerTail({ ...head, bots: 1, waiting: 0 }), '· 1 bot · read 3s ago ')
})

test('narrow header: fit cuts the read age before the version note', () => {
  const t = headerTail({ ...head, running: '0.21.7', installed: '0.21.10' })
  const cut = fit(t, 22)
  show('header cut 22', cut)
  assert.ok(cut.startsWith('· ⟳ 0.21.10 · 4 bots'), cut)
  assert.ok(!cut.includes('read'))
})

test('MOD_VERSION matches plugin.json', () => {
  const v = /const MOD_VERSION = '([^']+)'/.exec(readFileSync(new URL('../hooks/register.ts', import.meta.url), 'utf8'))?.[1]
  assert.equal(v, JSON.parse(readFileSync(new URL('../.claude-plugin/plugin.json', import.meta.url), 'utf8')).version)
  assert.equal(v, head.running)
})

test.after(() => console.log(`\n▌bot agent watch v${head.running} ${headerTail({ ...head, running: '0.21.7', installed: '0.21.10' })}[ ▸ open ][ ⧉ page ] [-]\n${lines.join('\n')}`))
