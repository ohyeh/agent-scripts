// Run: node skills/using-bot-agents/bridge/extension/budget.selfcheck.mjs
import { budgetDecision } from './budget.js'
import assert from 'node:assert/strict'
const sites = new Set()
for (const site of ['grok', 'dot']) {
  assert.equal(budgetDecision({ normalTabs: 2, hasSiteTab: sites.has(site) }).open, true)
  sites.add(site)
  assert.deepEqual(budgetDecision({ normalTabs: 2, hasSiteTab: sites.has(site) }), { open: false, reason: 'already-open' })
}
assert.deepEqual(budgetDecision({ normalTabs: 3 }), { open: false, reason: 'normal-full', normalTabs: 3, limit: 3 })
console.log('budget self-check: PASS')
