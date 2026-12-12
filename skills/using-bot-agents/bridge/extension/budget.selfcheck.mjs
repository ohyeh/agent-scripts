import { budgetDecision } from './budget.js'
import { SITES } from './target.js'
import assert from 'node:assert/strict'

let cases = 0
for (const site of Object.values(SITES)) {
  for (const hasSiteTab of [false, true]) for (const send of [false, true]) {
    const sending = !!site.singleTab && send
    for (let normalTabs = 0; normalTabs <= 1024; normalTabs++) {
      const r = budgetDecision({ normalTabs, hasSiteTab, sending })
      assert.equal(r.open, !(hasSiteTab || sending))
      assert.equal(r.reason, sending ? 'sending' : hasSiteTab ? 'already-open' : 'ok')
      assert.equal(budgetDecision({ normalTabs, hasSiteTab: true, sending }).open, false)
      cases++
    }
  }
}
console.log('PASS READ admission:', cases)
