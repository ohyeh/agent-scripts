#!/usr/bin/env node
// Usage: node tab-claim.cli.mjs plan <target> [--own <tabId>] [--pending] [--live]
// Prints the step plan a caller must run, then the guard verdict. Exit 1 on a guard violation.
// This is the callsite a browser step reads; it does not touch Chrome itself.
import { guardCheck, openSequence } from './tab-claim.mjs'

const [cmd, target, ...rest] = process.argv.slice(2)
if (cmd !== 'plan' || !target) {
  console.error('usage: tab-claim.cli.mjs plan <target> [--own <tabId>] [--pending] [--live]')
  process.exit(2)
}
const ownIdx = rest.indexOf('--own')
const ownTab = ownIdx >= 0 ? { id: Number(rest[ownIdx + 1]) } : null
const plan = openSequence({ target, ownTab, pendingOpen: rest.includes('--pending'), liveHasTarget: rest.includes('--live') })
const g = guardCheck(plan)
process.stdout.write(JSON.stringify({ target, plan, guard: g }) + '\n')
process.exit(g.ok ? 0 : 1)
