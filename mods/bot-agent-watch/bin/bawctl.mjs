#!/usr/bin/env node
// CLI for the local bot-watch bridge. One JSON line on stdout; exit 0 when the call answered (send: only "sent"),
// 1 when the bridge or the extension failed (bridge-down, ext-disconnected, error).
//   bawctl health|status|tabs|bots|watches|reload|show
//   bawctl events [after]
//   bawctl read|open|close|peek|watch|unwatch <target> ['name=..&owner=..&ttl=..']
//   bawctl send <target> [requestId] < message      (the message is stdin, never an argument)
//   bawctl wait <sid8> [after] [timeoutSec]   block until a reply tagged [w:<sid8>] (or [w:*]) lands; prints it.
//        For CLIs without the mod: run it in the background after a send, with the seq the send printed: then
//        only that bot's reply counts. Exit 3 on timeout (default 900 s), 4 when the bridge or the extension
//        stays down for 60 s.
const [cmd, target = '', extra = ''] = process.argv.slice(2)
const METHOD = { wait: 'GET', health: 'GET', status: 'GET', tabs: 'GET', read: 'GET', open: 'POST', close: 'POST', reload: 'POST', show: 'POST', peek: 'POST', bots: 'GET', goto: 'POST', watch: 'POST', unwatch: 'POST', watches: 'GET', events: 'GET', send: 'POST' }
if (!METHOD[cmd]) {
  console.error('usage: bawctl health|status|tabs|bots|watches|reload|show | bawctl events [after] | bawctl read|open|close|peek|watch|unwatch <target> [query] | bawctl goto grok:<uuid> [query] | bawctl send <target> [requestId] < message\ntarget: grok:<uuid>, dot:<id>, muse:<uuid>, muse:main, or duet:chan_<id>')
  process.exit(2)
}
const port = process.env.BOT_WATCH_BRIDGE_PORT || 39240
if (cmd === 'wait') {
  const sid = target
  if (!/^[0-9a-z]{8}$/.test(sid) || (extra !== '' && !/^\d+$/.test(extra))) { console.error('usage: bawctl wait <sid8> [after] [timeoutSec]'); process.exit(2) }
  const get = async (after) => (await fetch(`http://127.0.0.1:${port}/events?after=${after}`, { headers: { 'X-Bot-Watch': '1' }, signal: AbortSignal.timeout(10_000) })).json()
  const until = Date.now() + (Number(process.argv[5]) || 900) * 1000
  let after = extra === '' ? null : Number(extra) - 1 // from the send itself: its event names the bot
  let bot = null
  let downSince = null
  let why = ''
  let bad = 0 // unreadable lines in the bridge's log: a reply may be among them (review: sol B13)
  while (Date.now() < until) {
    try {
      const r = await get(after ?? 1e15)
      if (!Array.isArray(r.events)) throw new Error(String(r.state || 'bad answer'))
      bad = Number(r.badLines) || 0
      if (after === null && Number.isFinite(r.seq)) after = r.seq
      for (const e of r.events) {
        after = e.seq
        if (e.seq === Number(extra) && e.kind === 'sent') { bot = e.target; continue }
        const tag = e.sid ?? /^\s*\[w:([0-9a-z]{8}|\*)\]/.exec(e.text || '')?.[1]
        // Only replies after `after`: a reply's own seq given as `after` waits for the next one (review: neon r2 F2).
        if (e.kind === 'reply' && (extra === '' || e.seq > Number(extra)) && (tag === sid || tag === '*') && (!bot || e.target === bot)) { console.log(JSON.stringify(e)); process.exit(0) }
      }
      if (r.ext === 'disconnected') throw new Error('ext-disconnected')
      downSince = null
    } catch (e) {
      // A bridge restart takes seconds: keep waiting, but say so after a minute instead of a silent timeout.
      why = String(e?.cause?.code || e?.message || e)
      downSince ??= Date.now()
      if (Date.now() - downSince > 60_000) { console.log(JSON.stringify({ state: why === 'ext-disconnected' ? 'ext-disconnected' : 'bridge-down', error: why, after })); process.exit(4) }
    }
    await new Promise((r) => setTimeout(r, 2000))
  }
  console.log(JSON.stringify({ state: 'timeout', after, ...(downSince ? { error: why } : {}), ...(bad ? { badLines: bad, note: 'events.jsonl has unreadable lines; a reply may be among them (see bridge.jsonl events-bad-line)' } : {}) }))
  process.exit(3)
}
let url = `http://127.0.0.1:${port}/${cmd}`
let body
if (cmd === 'events') url += `?after=${Number(target) || 0}`
else if (cmd === 'send') {
  const parts = []
  for await (const chunk of process.stdin) parts.push(chunk)
  body = JSON.stringify({ target, text: Buffer.concat(parts).toString('utf8').replace(/\n+$/, ''), requestId: extra })
} else if (target) url += `?target=${encodeURIComponent(target)}${extra ? `&${extra}` : ''}`
try {
  const r = await fetch(url, { method: METHOD[cmd], headers: { 'X-Bot-Watch': '1', ...(body ? { 'content-type': 'application/json' } : {}) }, body, signal: cmd === 'send' ? undefined : AbortSignal.timeout(60_000) })
  const out = await r.json()
  console.log(JSON.stringify(out))
  const failed = ['ext-disconnected', 'error', 'one-dot-only', 'open-failed'].includes(out.state)
  process.exit(r.ok && !failed && (cmd !== 'send' || out.state === 'sent') ? 0 : 1)
} catch (e) {
  // A send that outlives this client may still click: say so, never "down".
  const late = e.name === 'TimeoutError' || e.name === 'AbortError'
  console.log(JSON.stringify({ state: late ? 'client-timeout' : 'bridge-down', error: String(e.cause?.code || e.message) }))
  process.exit(1)
}
