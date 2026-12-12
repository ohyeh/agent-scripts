// bot-agent-watch service worker: 1-slot managed tab + temporary background send tabs.
import { pageOp, sidebarOp } from './read.js'
import { SITES, isThread, showsTarget, siteOfTarget, siteOfUrl, targetUrl } from './target.js'

const BRIDGE = 'ws://127.0.0.1:39240/ext', GROUP = 'bot-watch', MINE = 'managedTabIds', TEMPORARY = 'temporaryTabIds', RENDER_GRACE_MS = 10_000
let ws = null, reloading = false, nextQ = 1, tabQueue = Promise.resolve()
const switchedAt = new Map(), temporaryTabs = new Map(), queries = new Map()
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const runExclusive = (fn) => { const next = tabQueue.then(fn); tabQueue = next.catch(() => {}); return next }
const mine = async () => (await chrome.storage.local.get(MINE))[MINE] || []
const remember = (slots) => chrome.storage.local.set({ [MINE]: slots }), rememberTemp = () => chrome.storage.session.set({ [TEMPORARY]: [...temporaryTabs] })
const inTab = async (tabId, func, args) => (await chrome.scripting.executeScript({ target: { tabId }, func, ...(args === undefined ? {} : { args }) }))[0]?.result
const tryTab = (tabId, func, args = []) => inTab(tabId, func, args).catch((e) => ({ state: 'not-ready', error: String(e?.message || e).slice(0, 120) }))
const siteOf = (target) => { const url = targetUrl(target); if (!url) throw new Error(`bad target ${String(target).slice(0, 80)}`); const site = siteOfTarget(target); return { url: url + (SITES[site].hash || ''), site, id: target.slice(site.length + 1) } }
async function managedTabs() {
  return (await Promise.all((await mine()).map(async (s) => {
    const t = await chrome.tabs.get(s.id).catch(() => null)
    return t && Object.hasOwn(SITES, s.site) && siteOfUrl(t.pendingUrl || t.url) === s.site ? { ...t, site: s.site } : null
  }))).filter(Boolean)
}
const slotTab = async (site) => (await managedTabs()).find((t) => !site || t.site === site)
async function closeTemporary(id) {
  await chrome.tabs.remove(id).catch(() => {}); if (await chrome.tabs.get(id).catch(() => null)) return false
  temporaryTabs.delete(id); await rememberTemp(); return true
}
const sweepTemporary = async () => { for (const id of [...temporaryTabs.keys()]) await closeTemporary(id) }
const startup = runExclusive(async () => {
  for (const e of (await chrome.storage.session.get(TEMPORARY))[TEMPORARY] || []) { const [id, site] = Array.isArray(e) ? e : [e, null]; temporaryTabs.set(id, site) }
  await sweepTemporary(); const m = await managedTabs()
  if (m.length > 1) { for (const x of m.slice(1)) if (!x.active && x.status !== 'loading') await chrome.tabs.remove(x.id).catch(() => {}); await remember((await managedTabs()).slice(0, 1).map(({ id, site }) => ({ id, site }))) }
})
async function sending(site) {
  for (const [id, owner] of temporaryTabs) if ((!site || !owner || owner === site) && await chrome.tabs.get(id).catch(() => null)) return true
  return false
}
async function userTabShows(windowId, target) {
  const ids = new Set((await mine()).map((s) => s.id))
  return (await chrome.tabs.query({ windowId })).some((t) => !ids.has(t.id) && !temporaryTabs.has(t.id) && showsTarget(t.pendingUrl || t.url, target))
}
async function openManaged({ target }) {
  await startup; const { url, site } = siteOf(target), cur = (await managedTabs())[0]
  if (await sending()) return { state: 'queued', action: 'none', reason: 'sending' }
  if (cur) {
    if (cur.site === site && showsTarget(cur.pendingUrl || cur.url, target)) return { action: 'already-open', tabId: cur.id }
    if (cur.active) return { state: 'queued', action: 'none', reason: 'owner-viewing' }
    await chrome.tabs.update(cur.id, { url }); await remember([{ id: cur.id, site }]); switchedAt.set(cur.id, Date.now()); return { action: 'navigated', tabId: cur.id }
  }
  const win = await chrome.windows.getLastFocused({ windowTypes: ['normal'] })
  if (await userTabShows(win.id, target)) return { state: 'queued', action: 'none', reason: 'user-tab-open' }
  const made = await chrome.tabs.create({ windowId: win.id, index: 0, url, active: false })
  const [group] = await chrome.tabGroups.query({ title: GROUP, windowId: win.id }).catch(() => [])
  const gid = await chrome.tabs.group({ tabIds: [made.id], ...(group ? { groupId: group.id } : { createProperties: { windowId: win.id } }) }).catch(() => null)
  if (gid != null) await chrome.tabGroups.update(gid, { title: GROUP, color: 'grey', collapsed: true }).catch(() => {})
  await sleep(120)
  if (!await chrome.tabs.get(made.id).catch(() => null)) return { state: 'queued', action: 'none', reason: 'browser-cap' }
  try { await remember([{ id: made.id, site }]) } catch (e) { await chrome.tabs.remove(made.id).catch(() => {}); throw e }
  await chrome.tabs.update(made.id, { autoDiscardable: false }).catch(() => {}); switchedAt.set(made.id, Date.now()); return { action: 'opened', tabId: made.id }
}
const open = (args) => runExclusive(() => openManaged(args))
async function closeManaged({ target, tabId }) {
  const id = Number(tabId); if (tabId && (!Number.isSafeInteger(id) || id <= 0)) return { action: 'none', reason: 'not-managed', tabId }
  const tab = tabId ? (await managedTabs()).find((x) => x.id === id) : await slotTab(target ? siteOf(target).site : undefined)
  if (!tab) return tabId ? { action: 'none', reason: 'not-managed', tabId } : { action: 'none' }
  if (tab.active || tab.status === 'loading') { if (tabId) return { action: 'none', reason: 'busy', tabId: id }; throw new Error('READ tab busy') }
  await chrome.tabs.remove(tab.id).catch(() => {}); await remember((await mine()).filter((s) => s.id !== tab.id)); return { action: 'closed', tabId: tab.id }
}
const close = (args) => runExclusive(() => closeManaged(args))
async function read({ target }) {
  const { site, id } = siteOf(target), tab = await slotTab(site)
  if (tab?.pendingUrl) return showsTarget(tab.pendingUrl, target) ? { tabId: tab.id, state: 'loading' } : { state: 'tab-missing' }
  if (!tab || !showsTarget(tab.url, target)) return { state: 'tab-missing' }
  const info = { tabId: tab.id, active: tab.active, discarded: tab.discarded, loading: tab.status === 'loading' }
  if (tab.discarded) return { ...info, state: 'discarded' }
  if (!switchedAt.has(tab.id)) switchedAt.set(tab.id, Date.now())
  return { ...info, ...((await tryTab(tab.id, pageOp, [site, id, 'read', '', { allowEmpty: Date.now() - switchedAt.get(tab.id) > RENDER_GRACE_MS }])) || { state: 'no-result' }) }
}
async function readFresh({ target }) {
  const { tabId, reason } = await open({ target }); if (!tabId) return { state: `no-tab: ${reason}`, reason }
  let page = { tabId, state: 'loading' }
  for (let t0 = Date.now(), lim = isThread(target) ? 25_000 : 15_000; Date.now() - t0 < lim; await sleep(300)) {
    const tab = await chrome.tabs.get(tabId).catch(() => null); if (!tab) return { state: 'not-open', reason: 'tab-closed' }
    if (tab.status !== 'complete') continue
    page = await read({ target }); if (['ok', 'auth-required', 'challenge'].includes(page.state)) return page
  }
  return page
}
async function peek({ target, reload = false, ms = 6000 }) {
  const { site, id } = siteOf(target); if (site === 'duet') return read({ target })
  const tab = await slotTab(site); if (!tab || !showsTarget(tab.url, target)) return { state: 'tab-missing' }
  const [prev] = await chrome.tabs.query({ active: true, windowId: tab.windowId }), wait = Math.min(Math.max(Number(ms) || 0, 1000), 15_000)
  if (tab.groupId >= 0) await chrome.tabGroups.update(tab.groupId, { collapsed: false }).catch(() => {})
  await chrome.tabs.update(tab.id, { active: true })
  try { if (reload) await chrome.tabs.reload(tab.id); await sleep(wait); return { tabId: tab.id, shownMs: wait, ...((await inTab(tab.id, pageOp, [site, id, 'read', '', { allowEmpty: true }])) || { state: 'no-result' }) } }
  finally { const [now] = await chrome.tabs.query({ active: true, windowId: tab.windowId }); if (prev && prev.id !== tab.id && now?.id === tab.id) await chrome.tabs.update(prev.id, { active: true }); if (tab.groupId >= 0) await chrome.tabGroups.update(tab.groupId, { collapsed: true }).catch(() => {}) }
}
async function clickRow(tabId, name) {
  const arg = String(name).slice(0, 80), row = await tryTab(tabId, sidebarOp, ['click', arg])
  if (row?.state !== 'no-row' || (await tryTab(tabId, sidebarOp, ['list', true]))?.state !== 'expanding') return row
  await sleep(1200); return tryTab(tabId, sidebarOp, ['click', arg])
}
async function bots() {
  const tab = await slotTab('grok'); if (!tab) return { state: 'tab-missing' }
  let r = await tryTab(tab.id, sidebarOp, ['list', true])
  if (r?.state === 'expanding') { await sleep(1200); r = await tryTab(tab.id, sidebarOp, ['list', false]) }
  return r || { state: 'no-result' }
}
async function goto({ target, name = '' }) {
  const { url, site } = siteOf(target); if (site !== 'grok') throw new Error('goto is grok only')
  const tab = await slotTab('grok'); if (!tab) return open({ target })
  if (showsTarget(tab.pendingUrl || tab.url, target)) return { action: 'already-open', tabId: tab.id, ms: 0 }
  if (tab.active) return { action: 'none', reason: 'active' }
  const t0 = Date.now(); let why = 'no-name'
  if (name) {
    const r = await clickRow(tab.id, name); why = r?.state || 'no-result'
    if (r?.state === 'clicked') {
      switchedAt.set(tab.id, Date.now())
      while (Date.now() - t0 < 8000) { if (showsTarget((await chrome.tabs.get(tab.id).catch(() => null))?.url, target)) return { action: 'clicked', tabId: tab.id, ms: Date.now() - t0 }; await sleep(150) }
      why = 'click-wrong-target'
    }
  }
  await chrome.tabs.update(tab.id, { url }); switchedAt.set(tab.id, Date.now()); return { action: 'navigated', why, tabId: tab.id, ms: Date.now() - t0 }
}
async function withBackgroundTab(target, deadline, expired, use) {
  const tab = await runExclusive(async () => {
    await startup; if (reloading || Date.now() >= deadline) return { error: 'reloading or deadline' }
    if (await sending()) throw new Error('send tab still open')
    const cur = (await managedTabs())[0]; if (cur) await closeManaged({ tabId: cur.id })
    const win = await chrome.windows.getLastFocused({ windowTypes: ['normal'] })
    const made = await chrome.tabs.create({ windowId: win.id, index: 0, url: siteOf(target).url, active: false })
    temporaryTabs.set(made.id, siteOfTarget(target)); try { await rememberTemp() } catch (e) { await closeTemporary(made.id); throw e }
    await sleep(120); if (!await chrome.tabs.get(made.id).catch(() => null)) { temporaryTabs.delete(made.id); await rememberTemp(); return { error: 'browser-cap' } }
    return made
  }).catch((e) => ({ error: String(e.message).slice(0, 120) }))
  if (!tab.id) return { state: 'no-tab: open-failed', reason: tab.error === 'browser-cap' ? 'browser-cap' : 'open-failed', error: tab.error }
  let res, tabClosed; try { res = await Promise.race([expired, use(tab.id)]) } finally { tabClosed = await runExclusive(() => closeTemporary(tab.id)) }
  return { ...res, tabId: tab.id, tabClosed }
}
async function send({ target, text }) {
  const { site, id } = siteOf(target), maxChars = SITES[site].maxChars
  if (maxChars && text.length > maxChars) return { state: 'too-long', max: maxChars }
  const loadMs = SITES[site].thread ? 40_000 : 30_000, extraMs = loadMs - 15_000, t0 = Date.now(), deadline = t0 + 55_000 + extraMs
  let attempted = false, wt, tt
  const timeout = () => ({ state: attempted ? 'unconfirmed' : 'not-open', reason: 'send-deadline', ms: Date.now() - t0 })
  const expired = new Promise((r) => { wt = setTimeout(() => r(timeout()), 55_000 + extraMs) }), total = new Promise((r) => { tt = setTimeout(() => r(timeout()), 60_000 + extraMs) })
  const count = (tabId, opts = {}) => inTab(tabId, pageOp, [site, id, 'count', text, opts]).catch(() => null)
  const run = withBackgroundTab(target, deadline, expired, async (tabId) => {
    const until = Math.min(deadline, t0 + loadMs); let completeAt, detail, sub
    for (; Date.now() < until; await sleep(200)) {
      const tab = await chrome.tabs.get(tabId).catch(() => null)
      if (!tab) { sub = { state: 'not-open', reason: SITES[site].singleTab ? 'site-closed-tab' : 'tab-closed' }; break }
      if (tab.status !== 'complete' || tab.pendingUrl || !showsTarget(tab.url, target)) continue
      completeAt ??= Date.now(); if (!await inTab(tabId, () => true).catch(() => false) || Date.now() >= until) continue
      attempted = true; const r = await inTab(tabId, pageOp, [site, id, 'submit', text, { strict: Date.now() - completeAt < 6000, until }]).catch(() => null)
      if (!r) { sub = { state: 'unconfirmed' }; break }; if (r.state !== 'submitted') attempted = false; if (r.state !== 'not-open') { sub = r; break }; detail = r.detail
    }
    sub ??= { state: 'not-open', reason: 'load-timeout', ...(detail ? { detail } : {}) }
    if (sub.state !== 'submitted') return { ...sub, ms: Date.now() - t0 }
    const result = (state, extra) => ({ state, via: sub.via, ms: Date.now() - t0, sample: sub.sample, ...extra })
    let msgId, accepted
    if (site === 'duet') { for (; Date.now() < deadline - 10_000; await sleep(200)) if ((msgId = (await count(tabId, { before: sub.before }))?.id)) break; accepted = msgId && 'server-row-id' }
    else {
      let seen, userAt
      for (const accUntil = Math.min(deadline, Date.now() + 30_000); Date.now() < accUntil; await sleep(150)) {
        seen = await count(tabId); if (seen?.count > sub.before) { if (seen.reply) { accepted = 'reply-started'; break }; userAt ??= Date.now(); if (seen.timestamped && Date.now() - userAt >= 2500) { accepted = 'timestamped-user'; break } }
      }
      accepted ||= seen?.count > sub.before ? (seen.timestamped ? 'timestamped-user' : 'user-visible') : undefined
    }
    if (!accepted) return result('unconfirmed', { reason: 'acceptance-unseen' })
    const since = Date.now(); if (since >= deadline || !await chrome.tabs.reload(tabId).then(() => true, () => false)) return result('unconfirmed', { reason: since >= deadline ? 'send-deadline' : 'reload-failed', accepted })
    for (const vUntil = Math.min(deadline, Date.now() + loadMs); Date.now() < vUntil; await sleep(200)) {
      const seen = await count(tabId, { since, ...(site === 'duet' ? { before: sub.before, id: msgId } : {}) })
      if (site === 'duet' ? seen?.id === msgId : seen?.count > sub.before) return result('sent', { accepted, confirmed: 'reload', ...(msgId ? { messageId: msgId } : {}) })
    }
    return result('unconfirmed', { reason: 'reload-unverified', accepted })
  })
  try { return await Promise.race([run, total]) } finally { clearTimeout(wt); clearTimeout(tt) }
}
async function learn({ name }) {
  const tab = await slotTab('grok'); if (!tab) return { state: 'tab-missing' }; if (tab.active) return { state: 'owner-viewing' }
  const from = tab.url, r = await clickRow(tab.id, name); if (r?.state !== 'clicked') return { state: r?.state || 'no-result' }
  switchedAt.set(tab.id, Date.now())
  for (let t0 = Date.now(); Date.now() - t0 < 8000; await sleep(150)) {
    const m = /^https:\/\/grok\.com\/bot\/([0-9a-f-]{36})/.exec((await chrome.tabs.get(tab.id).catch(() => null))?.url || '')
    if (m && (m.input !== from || (Date.now() - t0 > 1500 && (await tryTab(tab.id, pageOp, ['grok', m[1], 'read', '', { allowEmpty: true }]))?.name === String(name)))) return { state: 'ok', uuid: m[1] }
  }
  return { state: 'no-uuid' }
}
async function showStatus() {
  const url = chrome.runtime.getURL('status.html'), [t] = await chrome.tabs.query({ url })
  const tab = t ? (await chrome.tabs.update(t.id, { active: true }), t) : await chrome.tabs.create({ windowId: (await chrome.windows.getLastFocused({ windowTypes: ['normal'] })).id, url, active: true })
  await chrome.windows.update(tab.windowId, { focused: true }); return { action: t ? 'shown' : 'opened', tabId: tab.id }
}
const tabs = async () => (await managedTabs()).map((t) => ({ tabId: t.id, site: t.site, url: t.pendingUrl || t.url, loading: t.status === 'loading', active: t.active, discarded: t.discarded, windowId: t.windowId, openedAt: switchedAt.get(t.id) ?? 0 }))
const reload = () => runExclusive(async () => { await startup; await sweepTemporary(); if (temporaryTabs.size) throw new Error('temp tabs left'); reloading = true; setTimeout(() => chrome.runtime.reload(), 100); return { action: 'reloading' } })
const OPS = { open, read, readFresh, close, tabs, peek, bots, goto, send, learn, showStatus, reload }
function connect() {
  if (ws && ws.readyState <= WebSocket.OPEN) return
  const sock = new WebSocket(BRIDGE); ws = sock
  sock.onopen = () => sock.send(JSON.stringify({ op: 'hello', version: chrome.runtime.getManifest().version }))
  sock.onmessage = async (e) => {
    let m; try { m = JSON.parse(e.data) } catch { return }
    if (m?.qid) { const q = queries.get(m.qid); queries.delete(m.qid); return q?.(m) }
    if (!m?.id || !Object.hasOwn(OPS, m.op)) return m?.id && sock.send(JSON.stringify({ id: m.id, ok: false, error: `unknown op ${m.op}` }))
    try { sock.send(JSON.stringify({ id: m.id, ok: true, result: await OPS[m.op](m.args || {}) })) }
    catch (err) { sock.send(JSON.stringify({ id: m.id, ok: false, error: String(err?.message || err).slice(0, 300) })) }
  }
  sock.onclose = () => { if (ws === sock) ws = null }; sock.onerror = () => {}
}
chrome.runtime.onMessage.addListener((msg, sender, respond) => {
  if (sender.id !== chrome.runtime.id || msg?.q !== 'status') return false
  if (ws?.readyState !== WebSocket.OPEN) { respond({ ok: false, error: 'bridge not connected' }); return false }
  const qid = nextQ++, timer = setTimeout(() => { queries.delete(qid); respond({ ok: false, error: 'bridge timeout' }) }, 5000)
  queries.set(qid, (m) => { clearTimeout(timer); respond(m) }); ws.send(JSON.stringify({ op: 'query', qid, what: 'status' })); return true
})
setInterval(() => ws?.readyState === WebSocket.OPEN && ws.send('{"op":"ping"}'), 20_000)
chrome.alarms.get('reconnect').then((a) => a || chrome.alarms.create('reconnect', { periodInMinutes: 0.5 }))
chrome.alarms.onAlarm.addListener((a) => a.name === 'reconnect' && connect())
chrome.runtime.onStartup.addListener(connect); chrome.runtime.onInstalled.addListener(connect); connect()
