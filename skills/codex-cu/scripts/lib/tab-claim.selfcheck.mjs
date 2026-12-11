// Run: node skills/codex-cu/scripts/lib/tab-claim.selfcheck.mjs
import { closeProof, openStep, pickOwn, userTabsIntact } from './tab-claim.mjs'
import assert from 'node:assert/strict'

const shows = (u) => u.includes('/bot/AAA')
const own = { id: 7, url: 'https://grok.com/bot/AAA' }

// reuse by id, not by URL alone: another tab showing the same page is not ours
assert.deepEqual(openStep({ target: 'grok:AAA', ownTab: own }), { action: 'reuse', target: 'grok:AAA', tabId: 7 })
assert.equal(pickOwn({ tabs: [{ id: 9, url: own.url }], registry: [], shows }), null)
assert.equal(pickOwn({ tabs: [{ id: 9, url: own.url }], registry: [9], shows }).id, 9)

// a timed-out open is checked before any reopen
assert.equal(openStep({ target: 'grok:AAA', pendingOpen: true, liveHasTarget: true }).action, 'adopt')
assert.equal(openStep({ target: 'grok:AAA', pendingOpen: true, liveHasTarget: false }).action, 'check-again')

// close needs proof from a fresh list; a tab we never owned is not "closed" by absence
assert.deepEqual(closeProof({ before: [{ id: 5 }], after: [], tabId: 5 }), { wasOurs: true, closed: true, tabId: 5 })
assert.equal(closeProof({ before: [{ id: 5 }], after: [{ id: 5 }], tabId: 5 }).closed, false)
assert.equal(closeProof({ before: [], after: [], tabId: 5 }).closed, false)

// the person's tabs are never touched
assert.equal(userTabsIntact({ before: [{ id: 1 }, { id: 2 }, { id: 5 }], after: [{ id: 1 }, { id: 2 }], registry: [5] }).intact, true)
assert.equal(userTabsIntact({ before: [{ id: 1 }, { id: 2 }], after: [{ id: 1 }], registry: [] }).intact, false)

// background first: openStep never asks for focus
assert.equal(openStep({ target: 'grok:AAA', ownTab: null }).action, 'open')
console.log('tab-claim self-check: PASS')

import { guardCheck, openSequence } from './tab-claim.mjs'
// background-first: an open plan lists before it opens, and never twice
const plan = openSequence({ target: 'grok:AAA' })
assert.deepEqual(plan.map((s) => s.action), ['list-before', 'open', 'wait-for-state'])
assert.equal(plan.find((s) => s.action === 'open').background, true)
assert.equal(guardCheck(plan).ok, true)
// a reuse plan never opens
assert.equal(openSequence({ target: 'grok:AAA', ownTab: own }).some((s) => s.action === 'open'), false)
// guards catch the bugs they name
assert.equal(guardCheck([{ action: 'open' }, { action: 'open' }]).ok, false)
assert.equal(guardCheck([{ action: 'list-before' }, { action: 'open' }, { action: 'getApp' }]).ok, false)
console.log('tab-claim plan self-check: PASS')
