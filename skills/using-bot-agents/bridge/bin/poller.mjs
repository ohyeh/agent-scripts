// Unified 1-slot poller with in-memory indexed events + C1-C5 fixes.
import { appendFileSync, existsSync, readFileSync, statSync } from 'node:fs'
import { SITES, showsTarget, siteOfTarget } from '../extension/target.js'
import { afterSeq, anchorHash, awaiting, coverage, EMPTY_SETTLE_MS, freshSince, isUnhydrated, liveOwners, loadJson, nextTarget, pageMessage, saveJson, settled } from './poll-core.mjs'

const TICK_MS = 2000, SCAN_EVERY_MS = 10_000, AUTO_TTL = 3 * 60_000, SEND_TTL = 30 * 60_000, KEEP = 8, STUCK_MS = 60_000, REOPEN_MS = 30_000

export function startPoller({ dir, call, linked, audit }) {
  const STATE = `${dir}/watches.json`, EVENTS = `${dir}/events.jsonl`
  let st = loadJson(STATE, {}, audit)
  st.seq ??= 0; st.targets ??= {}; st.names ??= {}
  for (const w of Object.values(st.targets)) w.owners ??= { cli: 0 }
  const watched = (site) => Object.keys(st.targets).filter((t) => t.startsWith(site + ':'))
  for (const t of watched('dot').slice(1)) { delete st.targets[t]; audit({ ev: 'dot-dropped', target: t, why: 'one-dot-only' }) }
  const save = (next = st) => { saveJson(STATE, next, 1); st = next }
  const badLines = new Set(), sentByAttempt = new Map()
  let memEvents = [], lastIno = 0, lastSize = 0
  const indexEvents = (evs) => { for (const e of evs) if (e.kind === 'sent' && e.attempt) sentByAttempt.set(e.attempt, e) }
  const reloadEvents = () => {
    memEvents = []; sentByAttempt.clear(); lastIno = 0; lastSize = 0
    if (!existsSync(EVENTS)) return
    const s = statSync(EVENTS, { throwIfNoEntry: false }); if (s) { lastIno = s.ino; lastSize = s.size }
    for (const line of readFileSync(EVENTS, 'utf8').split('\n')) {
      if (!line) continue
      try { memEvents.push(JSON.parse(line)) } catch { if (!badLines.has(line)) { badLines.add(line); audit({ ev: 'events-bad-line', line: line.slice(0, 120) }) } }
    }
    indexEvents(memEvents)
  }
  const flushPending = (last) => {
    if (last === undefined) {
      const text = existsSync(EVENTS) ? readFileSync(EVENTS, 'utf8') : ''
      if (text && !text.endsWith('\n')) appendFileSync(EVENTS, '\n')
      reloadEvents(); last = memEvents.at(-1)?.seq ?? 0
    }
    if (st.pending?.length) {
      const missing = afterSeq(st.pending, last)
      if (missing.length) {
        appendFileSync(EVENTS, missing.map((e) => `${JSON.stringify(e)}\n`).join(''))
        memEvents.push(...missing); indexEvents(missing)
        const s = statSync(EVENTS, { throwIfNoEntry: false }); if (s) { lastIno = s.ino; lastSize = s.size }
      }
    }
    const { pending, ...next } = st; save({ ...next, seq: Math.max(st.seq, last) })
  }
  flushPending()

  const prev = {}, lastOk = new Map(), lastStatus = {}, loading = new Set(), lastRead = {}, badSince = {}, stable = {}
  let generation, slot = { current: null, since: 0 }, lastScan = 0, noTab = null, readAt = 0, pollError = null, scanError = null, busy = false, held = 0
  const commit = (evs, targets = st.targets) => {
    if (st.pending) flushPending()
    const last = st.seq, at = new Date().toISOString(), batch = evs.map((ev, i) => ({ seq: st.seq + i + 1, at, ...ev }))
    save({ ...st, targets, seq: st.seq + batch.length, pending: batch }); flushPending(last); return st.seq
  }
  const emit = (ev) => commit([ev])
  const nameOf = (t) => st.targets[t]?.name || st.names[t.slice(5)] || ''
  const status = (target, kind, extra = {}) => {
    const now = Date.now()
    if (kind === 'ok') delete badSince[target]; else badSince[target] ??= now
    if (['loading', 'rendering', 'not-ready', 'no-messages'].includes(kind)) {
      if (now - badSince[target] < STUCK_MS) { if (kind === 'loading') loading.add(target); return }
      extra = { ...extra, detail: kind }; kind = 'stuck'
    }
    loading.delete(target); if (lastStatus[target] === kind) return
    const previous = lastStatus[target]; lastStatus[target] = kind
    if (kind === 'ok' && !previous) return
    emit({ kind: 'status', target, status: kind, ...extra })
  }
  const addOwner = (target, owner, ttl, name = '') => {
    const w = st.targets[target], fresh = !w
    st.targets[target] = { ...(w || {}), name: name || w?.name || st.names[target.slice(5)] || '', owners: { ...(w?.owners || {}), [owner]: ttl ? Date.now() + ttl : 0 } }
    save(); if (fresh) emit({ kind: 'watch', target, name: st.targets[target].name, owner })
  }
  const drop = (target, why) => {
    delete st.targets[target]; delete prev[target]; lastOk.delete(target); delete stable[target]; delete lastStatus[target]; delete badSince[target]; loading.delete(target)
    emit({ kind: 'unwatch', target, why })
  }
  const prune = (now) => {
    for (const [t, w] of Object.entries(st.targets)) {
      const owners = liveOwners(w.owners, now, !!w.awaiting)
      if (Object.keys(owners).length === Object.keys(w.owners).length) continue
      w.owners = owners; if (Object.keys(owners).length) save(); else drop(t, 'expired')
    }
  }
  async function openWatchedTab(target) {
    const at = Date.now(), o = await call('open', { target }), state = o.tabId ? 'loading' : o.reason ? `no-tab: ${o.reason}` : 'no-tab'
    const recovering = o.tabId && noTab?.state !== 'loading'
    noTab = { at, state, reason: o.reason || '', target }
    if (st.targets[target]) { if (recovering) delete badSince[target]; status(target, state) }
    return o
  }
  async function releaseIdle(tabs) {
    if (!Array.isArray(tabs)) return
    const hasWatches = Object.keys(st.targets).length > 0
    for (let i = 0; i < tabs.length; i++) {
      const t = tabs[i]; if (t.active || t.loading || (i === 0 && hasWatches) || Date.now() - t.openedAt < 15_000) continue
      const r = await call('close', { tabId: t.tabId }).catch((e) => ({ state: 'error', error: String(e.message).slice(0, 120) }))
      audit({ ev: 'tab-release', tabId: t.tabId, ...r })
    }
  }
  function digest(target, r) {
    const w = st.targets[target]; if (!w || !generation || generation !== linked()) return
    const p = prev[target]; prev[target] = r
    if (r.state !== 'ok') { w.unsettled = ['loading', 'rendering'].includes(r.state) && Date.now() - slot.since < 25_000; return status(target, r.state) }
    if (isUnhydrated(r)) { w.unsettled = Date.now() - slot.since < 25_000; return status(target, 'rendering') }
    if (!r.msgs.length && ((w.cursor === undefined && !SITES[r.site]?.thread) || w.cursor?.length || w.sent)) return status(target, 'no-messages')
    readAt = r.at; lastOk.set(target, { at: r.at, generation }); status(target, 'ok')
    if (r.site === 'grok' && r.name && st.names[target.slice(5)] !== r.name) { st.names[target.slice(5)] = r.name; if (!w.name) w.name = r.name; save() }
    if (r.msgs.at(-1)?.who === 'user') w.userSeenAt ??= r.at; else delete w.userSeenAt
    const hasWorking = r.working !== null, waiting = hasWorking && awaiting(r, w.userSeenAt, r.at), site = siteOfTarget(target)
    if (w.cursor === undefined) {
      const mine = w.sent ? r.msgs.findLastIndex((m) => m.who === 'user' && (w.sent.anchor ? anchorHash(m, site) === w.sent.anchor : m.text === w.sent.text && m.h === w.sent.h)) : -1
      if (w.sent && mine < 0 && Date.now() - w.sent.at < 60_000) { w.unsettled = true; return }
      if (w.sent && mine < 0) status(target, 'send-not-seen')
      const lastUser = r.msgs.map((m) => m.who).lastIndexOf('user'), cut = mine >= 0 ? mine + 1 : waiting && lastUser >= 0 ? lastUser + 1 : r.msgs.length
      const { sent, ...rest } = w
      return save({ ...st, targets: { ...st.targets, [target]: { ...rest, cursor: r.msgs.slice(0, cut), awaiting: waiting, unsettled: false } } })
    }
    const { fresh, gap } = freshSince(w.cursor, r.msgs), shape = JSON.stringify(r.msgs)
    if (stable[target]?.shape !== shape) stable[target] = { shape, since: r.at }
    const done = settled(p, r) && (!r.msgs.some((m) => !m.text) || r.at - stable[target].since >= EMPTY_SETTLE_MS)
    w.awaiting = waiting || (hasWorking && fresh.length > 0 && !done); w.unsettled = fresh.length > 0 && !done
    if (!fresh.length || !done) return
    commit([
      ...(gap ? [{ kind: 'history-gap', target, name: w.name }] : []),
      ...fresh.map((m) => ({
        kind: m.who === 'bot' ? 'reply' : 'user', target, name: w.name, text: m.text,
        ...(m.at ? { msgAt: m.at } : {}), ...(m.cut ? { cut: true } : {}), ...(m.sid ? { sid: m.sid } : {}),
        ...(!hasWorking && m.who === 'bot' ? { completion: 'unconfirmed' } : {}),
      })),
    ], { ...st.targets, [target]: { ...w, cursor: r.msgs.slice(-KEEP), unsettled: false } })
  }
  async function scan(now, tab) {
    if (now - lastScan < SCAN_EVERY_MS || tab.active) return false
    lastScan = now
    const b = await call('bots')
    if (b?.state !== 'ok') { if (scanError?.state !== b?.state) audit({ ev: 'scan-error', state: b?.state }); scanError = { since: scanError?.since ?? now, state: b?.state }; return false }
    scanError = null; const byName = Object.create(null); let moved = false
    for (const [u, n] of Object.entries(st.names)) (byName[n] ??= []).push(u)
    for (const row of b.rows.filter((r) => r.working && r.name)) {
      let uuids = byName[row.name]
      if (!uuids) {
        const l = await call('learn', { name: row.name }); audit({ ev: 'learn', name: row.name, ...l }); moved = true
        if (l.state !== 'ok') continue
        uuids = [l.uuid]; st.names[l.uuid] = row.name
      }
      for (const uuid of uuids) {
        const t = `grok:${uuid}`; if (!st.targets[t]?.owners?.auto) addOwner(t, 'auto', AUTO_TTL, row.name); else st.targets[t].owners.auto = now + AUTO_TTL
        st.targets[t].awaiting = true
      }
    }
    save(); return moved
  }
  setInterval(async () => {
    if (busy || held) return
    busy = true; const now = Date.now()
    try {
      if (st.pending) flushPending(); const live = linked(); if (!live) return
      if (generation !== live) {
        generation = live; readAt = 0; noTab = null; loading.clear()
        for (const t of Object.keys(st.targets)) { delete prev[t]; delete stable[t]; delete badSince[t]; delete lastStatus[t] }
        for (const k of Object.keys(lastRead)) delete lastRead[k]
      }
      prune(now); let tabs = await call('tabs')
      try {
        let tab = tabs[0]
        if (tab?.site === 'grok' && !tab.loading && !/^https:\/\/grok\.com\/(sign-in|login)/.test(tab.url || '') && await scan(now, tab)) { tabs = await call('tabs'); tab = tabs[0] }
        const ws = st.targets; if (!Object.keys(ws).length) { slot = { current: null, since: 0 }; return }
        const current = tab ? Object.keys(ws).find((t) => showsTarget(tab.pendingUrl || tab.url, t)) || null : null
        if (current !== slot.current) slot = { current, since: now }
        if (current && tab) {
          ws[current].unsettled = tab.loading ? (now - slot.since < 25_000) : ws[current].unsettled
          if (!tab.loading) {
            const site = siteOfTarget(current), every = SITES[site]?.everyMs
            if (site === 'grok' && /^https:\/\/grok\.com\/(sign-in|login)/.test(tab.url || '')) status(current, 'auth-required')
            else if (!every || now - (lastRead[current] ?? 0) >= every) {
              lastRead[current] = now; ws[current].visitedAt = now
              digest(current, { ...(await call('read', { target: current })), at: Date.now() })
            }
          }
        }
        const next = nextTarget(ws, current, slot.since, now)
        if (next && next !== current && !tab?.active) {
          const curSite = current && siteOfTarget(current), nextSite = siteOfTarget(next)
          if (curSite === 'grok' && nextSite === 'grok' && tab) {
            const g = await call('goto', { target: next, name: nameOf(next) }); audit({ ev: 'rotate', from: current, to: next, action: g.action, ms: g.ms })
            if (g.tabId && g.action !== 'none') { delete badSince[next]; ws[next].visitedAt = now; delete prev[next]; slot = { current: next, since: now } }
          } else if (!noTab || noTab.target !== next || now - noTab.at >= (noTab.reason === 'sending' ? TICK_MS : REOPEN_MS)) {
            const o = await openWatchedTab(next); audit({ ev: 'tab-reopen', target: next, ...o })
            if (o.tabId) { delete badSince[next]; ws[next].visitedAt = now; delete prev[next]; slot = { current: next, since: now } }
          }
        }
      } finally { await releaseIdle(tabs) }
      pollError = null
    } catch (e) { const error = String(e.message || e).slice(0, 200); if (pollError?.error !== error) audit({ ev: 'poll-error', error }); pollError = { at: now, error } }
    finally { busy = false }
  }, TICK_MS)
  return {
    async watch(target, name = '', owner = 'cli', ttl = 0) {
      const otherDot = target.startsWith('dot:') && watched('dot').find((t) => t !== target)
      if (otherDot) return { state: 'one-dot-only', target, watching: otherDot }
      addOwner(target, owner, ttl, name); const tabs = await call('tabs')
      if (!tabs.length) { const o = await openWatchedTab(target); if (!o?.tabId) return { state: 'open-failed', target, owners: st.targets[target].owners, open: o } }
      return { state: 'watching', target, owners: st.targets[target].owners }
    },
    async unwatch(target, owner = '') {
      const w = st.targets[target]; if (!w) return { state: 'not-watched' }
      if (owner) delete w.owners[owner]
      if (owner && Object.keys(w.owners).length) { save(); return { state: 'owner-removed', target, owners: w.owners } }
      drop(target, owner ? 'last-owner' : 'unwatch'); return { state: 'unwatched', target }
    },
    async exclusive(fn) { held += 1; try { while (busy) await new Promise((r) => setTimeout(r, 50)); return await fn() } finally { held -= 1 } },
    beforeSend(target) { lastOk.delete(target); noTab = null; for (const t of Object.keys(st.targets)) lastOk.delete(t) },
    sentEvent(attempt) { if (st.pending) flushPending(); return sentByAttempt.get(attempt) },
    sent(target, ev) {
      const done = this.sentEvent(ev.attempt); if (done) return done.seq
      const { sample, anchor, text: raw, ...sentEv } = ev, now = Date.now(), name = nameOf(target), owner = ev.sid === '*' ? 'bcast' : ev.sid, site = siteOfTarget(target)
      const w = { ...st.targets[target], name, awaiting: true, visitedAt: 0 }; w.owners = { ...w.owners, [owner]: now + SEND_TTL }
      if (w.cursor === undefined && Array.isArray(sample)) { w.cursor = sample.slice(-KEEP); delete w.sent }
      const message = pageMessage(raw ?? ''); if (w.cursor === undefined && (raw || anchor)) w.sent = { ...(anchor ? { anchor } : pageMessage(raw ?? '', site)), at: now }
      return commit([{ kind: 'sent', target, name, ...sentEv, text: message.text, ...(message.cut ? { cut: true } : {}) }], { ...st.targets, [target]: w })
    },
    nameOf,
    seq: () => (st.pending ? (memEvents.at(-1)?.seq ?? 0) : st.seq),
    list: () => Object.entries(st.targets).map(([t, w]) => ({
      target: t, name: w.name, awaiting: !!w.awaiting, visitedAt: w.visitedAt || null, current: t === slot.current,
      owners: w.owners, lastOkAt: lastOk.get(t)?.at ?? null, status: coverage(linked(), lastOk.get(t), lastStatus[t], loading.has(t), Date.now(), generation),
    })),
    events(after = 0, limit = 200) {
      if (st.pending) flushPending()
      else { const s = statSync(EVENTS, { throwIfNoEntry: false }); if (s && (s.ino !== lastIno || s.size < lastSize)) reloadEvents() }
      const events = afterSeq(memEvents, after).slice(0, limit)
      const err = pollError || (scanError && Date.now() - scanError.since >= STUCK_MS ? { at: scanError.since, error: `sidebar: ${scanError.state}` } : null)
      return { seq: st.pending ? (memEvents.at(-1)?.seq ?? 0) : st.seq, readAt: generation === linked() && readAt || null, watched: Object.keys(st.targets).length, ...(err ? { pollError: err } : {}), ...(badLines.size ? { badLines: badLines.size } : {}), events }
    },
  }
}
