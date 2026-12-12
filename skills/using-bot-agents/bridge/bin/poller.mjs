// The poller: keeps the watch list, moves the ONE grok tab between watched bots, decides when a reply has
// settled, and appends events. A send runs through exclusive(), so no rotation moves the tab under it.
// State: ~/.claude/bot-agent-watch/.
//
// Who watches a target: owners {owner: expiresAt}, 0 = until unwatched. A session that sends to a bot
// owns it for SEND_TTL; a bot the sidebar shows working is owned by 'auto' for AUTO_TTL; `bawctl watch`
// owns it as 'cli' until unwatched. A target with no owner left is dropped.
import { appendFileSync, statSync, existsSync, readFileSync } from 'node:fs'
import { SITES } from '../extension/target.js'
import { loadJson, saveJson } from './json-store.mjs'
import { afterSeq, anchorHash, awaiting, coverage, EMPTY_SETTLE_MS, freshSince, liveOwners, nextTarget, pageMessage, settled } from './poll-core.mjs'

const TICK_MS = 2000
const SCAN_EVERY_MS = 10_000
const AUTO_TTL = 3 * 60_000
const SEND_TTL = 30 * 60_000
const KEEP = 8
const STUCK_MS = 60_000 // a page that stays loading/rendering/not-ready this long is reported
const REOPEN_MS = 30_000
const tickSites = Object.keys(SITES).filter((site) => site !== 'grok') // read by rotation; grok moves one tab

export function startPoller({ dir, call, linked, audit }) {
  const STATE = `${dir}/watches.json`
  const EVENTS = `${dir}/events.jsonl`
  let st = loadJson(STATE, {}, audit)
  const watched = (site) => Object.keys(st.targets).filter(t => t.startsWith(site + ':'))
  st.seq ??= 0
  const badLines = new Set()
  // Skip an idle cursor only after checking the same file and the last parsed sequence.
  let snapshot
  const fingerprint = () => {
    const st = statSync(EVENTS, { throwIfNoEntry: false, bigint: true })
    return st && [st.dev, st.ino, st.size, st.mtimeNs, st.ctimeNs].join(':')
  }
  const logged = () => {
    snapshot = undefined
    const before = fingerprint()
    if (!existsSync(EVENTS)) return []
    const out = []
    for (const line of readFileSync(EVENTS, 'utf8').split('\n')) {
      if (!line) continue
      try { out.push(JSON.parse(line)) } catch { if (!badLines.has(line)) { badLines.add(line); audit({ ev: 'events-bad-line', line: line.slice(0, 120) }) } }
    }
    if (before && before === fingerprint()) snapshot = { file: before, high: out.reduce((n, e) => Math.max(n, e.seq), 0) }
    return out
  }
  st.targets ??= {}
  st.names ??= {} // grok uuid -> sidebar name, learned from reads and clicks
  for (const w of Object.values(st.targets)) w.owners ??= { cli: 0 } // a watch from before owners existed
  for (const t of watched('dot').slice(1)) { delete st.targets[t]; audit({ ev: 'dot-dropped', target: t, why: 'one-dot-only' }) }
  const save = (next = st) => { saveJson(STATE, next, 1); st = next }
  // Finish the durable batch after a partial append or restart.
  const flushPending = (last) => {
    if (last === undefined) {
      const text = existsSync(EVENTS) ? readFileSync(EVENTS, 'utf8') : ''
      if (text && !text.endsWith('\n')) appendFileSync(EVENTS, '\n')
      last = logged().at(-1)?.seq ?? 0
    }
    if (st.pending?.length) {
      const missing = afterSeq(st.pending, last)
      if (missing.length) appendFileSync(EVENTS, missing.map((e) => `${JSON.stringify(e)}\n`).join(''))
    }
    const { pending, ...next } = st
    save({ ...next, seq: Math.max(st.seq, last) })
  }
  flushPending()
  const prev = {} // target -> last read
  const lastOk = new Map()
  let generation
  const lastStatus = {} // target -> last status kind, so a status is reported once
  const loading = new Set()
  let grok = { current: null, since: 0 }
  const rotations = Object.fromEntries(tickSites.map((site) => [site, { current: null, since: 0 }]))
  const lastRead = {} // site -> ms of its last read, for a site with a slower cadence (SITES.everyMs)
  let lastScan = 0
  const noTab = {} // site -> last open attempt and its status
  let readAt = 0 // last ok page read: the band's "read N s ago" (review: sol B04)
  let pollError = null // {at, error} of the last failed tick, cleared by a good one
  let scanError = null // {since, state} of failed sidebar reads in a row, cleared by a good one
  const badSince = {} // target -> when its reads stopped being ok
  const stable = {} // target -> {shape, since}: since when its messages read the same
  let busy = false
  let held = 0

  /** Save the new watch cursor with the events before appending them. */
  const commit = (evs, targets = st.targets) => {
    if (st.pending) flushPending()
    const last = st.seq
    const at = new Date().toISOString()
    const batch = evs.map((ev, i) => ({ seq: st.seq + i + 1, at, ...ev }))
    save({ ...st, targets, seq: st.seq + batch.length, pending: batch })
    flushPending(last)
    return st.seq
  }
  const emit = (ev) => commit([ev])
  // Report a problem state once, and `ok` only when it ends; a switch passes through loading and
  // rendering every rotation, so those are not reported.
  const status = (target, kind, extra = {}) => {
    const now = Date.now()
    if (kind === 'ok') delete badSince[target]
    else badSince[target] ??= now
    if (kind === 'loading' || kind === 'rendering' || kind === 'not-ready' || kind === 'no-messages') {
      if (now - badSince[target] < STUCK_MS) {
        if (kind === 'loading') loading.add(target)
        return
      }
      extra = { ...extra, detail: kind }
      kind = 'stuck'
    }
    loading.delete(target)
    if (lastStatus[target] === kind) return
    const previous = lastStatus[target]
    lastStatus[target] = kind
    if (kind === 'ok' && !previous) return
    emit({ kind: 'status', target, status: kind, ...extra })
  }
  const nameOf = (t) => st.targets[t]?.name || st.names[t.slice(5)] || ''

  function addOwner(target, owner, ttl, name = '') {
    const w = st.targets[target]
    const fresh = !w
    st.targets[target] = { ...(w || {}), name: name || w?.name || st.names[target.slice(5)] || '', owners: { ...(w?.owners || {}), [owner]: ttl ? Date.now() + ttl : 0 } }
    save()
    if (fresh) emit({ kind: 'watch', target, name: st.targets[target].name, owner })
  }

  function drop(target, why) {
    delete st.targets[target]
    delete prev[target]
    lastOk.delete(target)
    delete stable[target]
    delete lastStatus[target]
    delete badSince[target]
    loading.delete(target)
    const site = target.split(':')[0]
    if (!watched(site).length) delete noTab[site]
    emit({ kind: 'unwatch', target, why })
  }

  // Owners whose time ran out leave; 'auto' stays while the bot still works on a reply.
  function prune(now) {
    for (const [t, w] of Object.entries(st.targets)) {
      const owners = liveOwners(w.owners, now, !!w.awaiting)
      if (Object.keys(owners).length === Object.keys(w.owners).length) continue
      w.owners = owners
      if (Object.keys(owners).length) { save(); continue }
      drop(t, 'expired')
    }
  }

  async function openWatchedTab(site, target) {
    const at = Date.now()
    const o = await call('open', { target })
    const state = o.tabId ? 'loading' : o.reason ? `no-tab: ${o.reason}` : 'no-tab'
    if (watched(site).length) {
      const recovering = o.tabId && noTab[site]?.state !== 'loading'
      noTab[site] = { at, state, target }
      for (const t of o.tabId ? [target] : watched(site)) {
        if (!st.targets[t]) continue
        if (recovering) delete badSince[t]
        status(t, state)
      }
    }
    return o
  }

  async function missingTab(site, target, now) {
    const pending = noTab[site]
    if (!pending || (pending.state === 'loading' && pending.target !== target) ||
        now - pending.at >= (pending.state === 'no-tab: sending' ? TICK_MS : REOPEN_MS)) {
      const o = await openWatchedTab(site, target)
      audit({ ev: 'tab-reopen', target, ...o })
    }
    return noTab[site]?.state ?? 'tab-missing'
  }

  /** Keep a site's READ tab until its last watch is gone. */
  async function releaseIdle(tabs) {
    if (!Array.isArray(tabs)) return
    for (const t of tabs) {
      const site = t.site
      if (t.active || t.loading || (site && watched(site).length)) continue
      // Give a manual open time to establish its watch.
      if (Date.now() - t.openedAt < 15_000) continue
      const r = await call('close', { tabId: t.tabId }).catch((e) => ({ state: 'error', error: String(e.message).slice(0, 120) }))
      audit({ ev: 'tab-release', tabId: t.tabId, ...r })
    }
  }

  // One read of a target: baseline on first sight, then report messages after the cursor once settled.
  function digest(target, r) {
    const w = st.targets[target]
    if (!w) return
    if (!generation || generation !== linked()) return
    const p = prev[target]
    prev[target] = r
    if (r.state !== 'ok') return status(target, r.state)
    // An empty read reports `no-messages` unless this target's first read has yet to baseline it (ledger F5).
    if (!r.msgs.length && ((w.cursor === undefined && !SITES[r.site]?.thread) || w.cursor?.length || w.sent)) return status(target, 'no-messages')
    readAt = r.at
    lastOk.set(target, { at: r.at, generation })
    status(target, 'ok')
    if (r.site === 'grok' && r.name && st.names[target.slice(5)] !== r.name) { st.names[target.slice(5)] = r.name; if (!w.name) w.name = r.name; save() }
    if (r.msgs.at(-1)?.who === 'user') w.userSeenAt ??= r.at
    else delete w.userSeenAt
    const hasWorkingSignal = r.working !== null // the dot reader has no working signal
    const waiting = hasWorkingSignal && awaiting(r, w.userSeenAt, r.at)
    if (w.cursor === undefined) {
      // Just sent by the bridge: the baseline ends at that message, so a reply that came before this first
      // read is still new. Not on the page yet: wait one more read (up to a minute).
      const mine = w.sent ? r.msgs.findLastIndex((m) => m.who === 'user' &&
        (w.sent.anchor ? anchorHash(m) === w.sent.anchor : m.text === w.sent.text && m.h === w.sent.h)) : -1
      if (w.sent && mine < 0 && Date.now() - w.sent.at < 60_000) return
      // The pasted text never showed: the finished reply would become part of the baseline unseen (ledger F6).
      if (w.sent && mine < 0) status(target, 'send-not-seen')
      const lastUser = r.msgs.map((m) => m.who).lastIndexOf('user')
      const cut = mine >= 0 ? mine + 1 : waiting && lastUser >= 0 ? lastUser + 1 : r.msgs.length
      const { sent, ...rest } = w
      return save({ ...st, targets: { ...st.targets, [target]: { ...rest, cursor: r.msgs.slice(0, cut), awaiting: waiting } } })
    }
    const { fresh, gap } = freshSince(w.cursor, r.msgs)
    const shape = JSON.stringify(r.msgs)
    if (stable[target]?.shape !== shape) stable[target] = { shape, since: r.at }
    const done = settled(p, r) && (!r.msgs.some((m) => !m.text) || r.at - stable[target].since >= EMPTY_SETTLE_MS)
    w.awaiting = waiting || (hasWorkingSignal && fresh.length > 0 && !done)
    if (!fresh.length || !done) return
    commit([
      ...(gap ? [{ kind: 'history-gap', target, name: w.name }] : []),
      ...fresh.map((m) => ({ kind: m.who === 'bot' ? 'reply' : 'user', target, name: w.name, text: m.text, ...(m.at ? { msgAt: m.at } : {}),
        ...(m.cut ? { cut: true } : {}), ...(m.sid ? { sid: m.sid } : {}),
        ...(!hasWorkingSignal && m.who === 'bot' ? { completion: 'unconfirmed' } : {}) })),
    ], { ...st.targets, [target]: { ...w, cursor: r.msgs.slice(-KEEP) } })
  }

  async function tickThreadSite(site, now) {
    const ws = Object.fromEntries(watched(site).map(t => [t, st.targets[t]]))
    if (!Object.keys(ws).length) { rotations[site] = { current: null, since: 0 }; return }
    const { current, since } = rotations[site]
    const every = SITES[site].everyMs
    if (ws[current] && !(every && now - (lastRead[site] ?? 0) < every)) {
      lastRead[site] = now
      ws[current].visitedAt = now
      const r = { ...(await call('read', { target: current })), at: Date.now() }
      if (r.state === 'tab-missing') r.state = await missingTab(site, current, now)
      else delete noTab[site]
      digest(current, r)
    }
    const next = nextTarget(ws, current, since, now)
    if (next && next !== current && st.targets[next] === ws[next]) {
      const state = await missingTab(site, next, now)
      if (state === 'loading') rotations[site] = { current: next, since: now }
    }
  }

  // A bot the sidebar shows working is watched until it settles: replies to messages typed elsewhere
  // (the owner, a session's own client) are seen too. A name with no known UUID is clicked once to learn it.
  async function scan(now, tab) {
    if (now - lastScan < SCAN_EVERY_MS || tab.active) return false
    lastScan = now
    const b = await call('bots')
    if (b?.state !== 'ok') {
      if (scanError?.state !== b?.state) audit({ ev: 'scan-error', state: b?.state })
      scanError = { since: scanError?.since ?? now, state: b?.state }
      return false
    }
    scanError = null
    const byName = Object.create(null)
    for (const [u, n] of Object.entries(st.names)) (byName[n] ??= []).push(u)
    let moved = false
    for (const row of b.rows.filter((r) => r.working && r.name)) {
      let uuids = byName[row.name]
      if (!uuids) {
        const l = await call('learn', { name: row.name })
        audit({ ev: 'learn', name: row.name, ...l })
        moved = true
        if (l.state !== 'ok') continue
        uuids = [l.uuid]
        st.names[l.uuid] = row.name
      }
      for (const uuid of uuids) {
        const t = `grok:${uuid}`
        if (!st.targets[t]?.owners?.auto) addOwner(t, 'auto', AUTO_TTL, row.name)
        else st.targets[t].owners.auto = now + AUTO_TTL
        st.targets[t].awaiting = true
      }
    }
    save()
    return moved
  }

  const grokTab = async () => (await call('tabs')).find((t) => t.site === 'grok')
  const grokWatches = () => Object.fromEntries(watched('grok').map(t => [t, st.targets[t]]))

  async function tickGrok(now, tabs) {
    let tab = tabs.find((t) => t.site === 'grok')
    let ws = grokWatches()
    if (!tab) {
      grok = { current: null, since: 0 }
      const [target] = Object.keys(ws)
      if (!target) return
      const state = await missingTab('grok', target, now)
      Object.keys(ws).forEach((t) => status(t, state))
      return
    }
    delete noTab.grok
    if (tab.loading) {
      const target = Object.keys(ws).find(t => (tab.url || '').split(/[?#]/)[0].endsWith(t.slice(5)))
      if (target) status(target, 'loading')
      return
    }
    if (/^https:\/\/grok\.com\/(sign-in|login)/.test(tab.url || '')) return Object.keys(ws).forEach((t) => status(t, 'auth-required'))
    // While a Grok tab is borrowed, scan the sidebar for work. A learn click may move the tab.
    if (await scan(now, tab)) tab = (await grokTab()) || tab
    ws = grokWatches()
    if (!Object.keys(ws).length) return
    const current = Object.keys(ws).find((t) => (tab.url || '').split(/[?#]/)[0].endsWith(t.slice(5))) || null
    if (current !== grok.current) grok = { current, since: now }
    if (current) {
      ws[current].visitedAt = now
      digest(current, { ...(await call('read', { target: current })), at: Date.now() })
      if (['challenge', 'auth-required'].includes(prev[current]?.state)) return
    }
    const next = nextTarget(ws, current, grok.since, now)
    if (next && next !== current && !tab.active) {
      const g = await call('goto', { target: next, name: nameOf(next) })
      audit({ ev: 'rotate', from: current, to: next, action: g.action, ms: g.ms })
      if (!g.tabId || g.action === 'none') return
      ws[next].visitedAt = now
      delete prev[next]
      grok = { current: next, since: now }
    }
  }

  setInterval(async () => {
    if (busy || held) return
    busy = true
    const now = Date.now()
    try {
      if (st.pending) flushPending()
      const live = linked()
      if (!live) return
      if (generation !== live) {
        generation = live
        readAt = 0
        for (const t of Object.keys(st.targets)) {
          delete prev[t]
          delete stable[t]
          delete badSince[t]
          delete lastStatus[t]
        }
        loading.clear()
        for (const site of Object.keys(noTab)) delete noTab[site]
        for (const site of tickSites) lastRead[site] = 0
      }
      prune(now)
      const errors = []
      for (const site of tickSites) {
        try { await tickThreadSite(site, now) }
        catch (e) { errors.push(site + ': ' + e.message) }
      }
      const tabs = await call('tabs') // once per tick, after the reads, for grok and the idle release
      try { await tickGrok(now, tabs) } finally { await releaseIdle(tabs) }
      if (errors.length) throw new Error(errors.join(', '))
      pollError = null
    } catch (e) {
      const error = String(e.message || e).slice(0, 200)
      if (pollError?.error !== error) audit({ ev: 'poll-error', error })
      pollError = { at: now, error }
    } finally { busy = false }
  }, TICK_MS)

  return {
    async watch(target, name = '', owner = 'cli', ttl = 0) {
      const otherDot = target.startsWith('dot:') && watched('dot').find((t) => t !== target)
      if (otherDot) return { state: 'one-dot-only', target, watching: otherDot }
      addOwner(target, owner, ttl, name)
      const tabs = await call('tabs')
      const site = target.split(':')[0]
      // grok: the poller moves the one tab to this bot in turn. A missing tab is opened now.
      if (!tabs.some((t) => t.site === site)) {
        const o = await openWatchedTab(site, target)
        if (!o?.tabId) return { state: 'open-failed', target, owners: st.targets[target].owners, open: o }
      }
      return { state: 'watching', target, owners: st.targets[target].owners }
    },
    async unwatch(target, owner = '') {
      const w = st.targets[target]
      if (!w) return { state: 'not-watched' }
      if (owner) delete w.owners[owner]
      if (owner && Object.keys(w.owners).length) { save(); return { state: 'owner-removed', target, owners: w.owners } }
      drop(target, owner ? 'last-owner' : 'unwatch')
      return { state: 'unwatched', target }
    },
    /** Run fn with the poller stopped between ticks, after any running tick finishes. */
    async exclusive(fn) {
      held += 1
      try {
        while (busy) await new Promise((r) => setTimeout(r, 100))
        return await fn()
      } finally { held -= 1 }
    },
    beforeSend(target) {
      const site = target.split(':')[0]
      lastOk.delete(target)
      if (!SITES[site]?.singleTab) return
      delete noTab[site]
      for (const t of watched(site)) lastOk.delete(t)
    },
    sentEvent(attempt) {
      if (st.pending) flushPending()
      return logged().find(e => e.kind === 'sent' && e.attempt === attempt)
    },
    /** Record the send and reply anchor together. */
    sent(target, ev) {
      const done = this.sentEvent(ev.attempt)
      if (done) return done.seq
      const { sample, anchor, text: raw, ...sentEv } = ev
      const now = Date.now()
      const name = nameOf(target)
      const owner = ev.sid === '*' ? 'bcast' : ev.sid
      const w = { ...st.targets[target], name, awaiting: true, visitedAt: 0 }
      w.owners = { ...w.owners, [owner]: now + SEND_TTL }
      // The extension read the page just before its click: that transcript is the cursor, so a send cannot
      // hide a reply already on the page. No sample (or a cursor already set) keeps the old anchor guess.
      if (w.cursor === undefined && Array.isArray(sample)) { w.cursor = sample.slice(-KEEP); delete w.sent }
      const message = pageMessage(raw ?? '')
      if (w.cursor === undefined && (raw || anchor)) w.sent = { ...(anchor ? { anchor } : message), at: now }
      const { text, cut } = message
      return commit([{ kind: 'sent', target, name, ...sentEv, text, ...(cut ? { cut } : {}) }], { ...st.targets, [target]: w })
    },
    nameOf,
    /** The log's last seq, without parsing the log unless a batch is pending. */
    seq: () => (st.pending ? (logged().at(-1)?.seq ?? 0) : st.seq),
    list: () => Object.entries(st.targets).map(([t, w]) => ({
      target: t, name: w.name, awaiting: !!w.awaiting, visitedAt: w.visitedAt || null,
      current: t === grok.current || Object.values(rotations).some((x) => x.current === t),
      owners: w.owners, lastOkAt: lastOk.get(t)?.at ?? null,
      status: coverage(linked(), lastOk.get(t), lastStatus[t], loading.has(t), Date.now(), generation),
    })),
    events(after = 0, limit = 200) {
      const idle = !st.pending && snapshot && after >= snapshot.high && snapshot.file === fingerprint()
      const all = idle ? [] : logged()
      const events = afterSeq(all, after).slice(0, limit)
      const err = pollError || (scanError && Date.now() - scanError.since >= STUCK_MS ? { at: scanError.since, error: `sidebar: ${scanError.state}` } : null)
      // While a batch waits to be appended, the log ends earlier: never report a seq its log has not reached (ledger B1).
      const seq = st.pending ? (all.at(-1)?.seq ?? 0) : st.seq
      return { seq, readAt: generation === linked() && readAt || null, watched: Object.keys(st.targets).length, ...(err ? { pollError: err } : {}), ...(badLines.size ? { badLines: badLines.size } : {}), events }
    },
  }
}
