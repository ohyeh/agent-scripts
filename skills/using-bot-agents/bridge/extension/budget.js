// One READ per site. User tabs are never slots. Single-tab sites lend the slot to SEND.
export function budgetDecision({ hasSiteTab, sending }) {
  if (sending) return { open: false, reason: 'sending' }
  if (hasSiteTab) return { open: false, reason: 'already-open' }
  return { open: true, reason: 'ok' }
}
