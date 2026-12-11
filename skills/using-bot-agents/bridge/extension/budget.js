// Budget for tabs bot-watch may borrow: a normal tab is the owner's (never touched); a managed tab is ours.
// Pure so both the extension and a self-check read the same rule.
// Owner, 2026-12-11: 「只能接受 read 幾家 bot 就幾個 page 不多開」「send 才是開完送出就關」
// One READ tab per site, with the existing normal-tab limit. SEND uses its own temporary tab.

export function budgetDecision({ normalTabs = 0, hasSiteTab = false, limit = 3 }) {
  if (hasSiteTab) return { open: false, reason: 'already-open' }
  if (normalTabs >= limit) return { open: false, reason: 'normal-full', normalTabs, limit }
  return { open: true, reason: 'ok' }
}
