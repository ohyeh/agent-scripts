// bot-agent-watch service worker: one WebSocket to the local bridge, a few ops on tabs it manages.
// Only tab IDs this extension recorded in storage.local are managed (it survives a reload or a Chrome restart).
// One managed READ tab per site. Sends use temporary background tabs.
import { clickBot, countDotMine, countMine, duetPage, listBots, musePage, readPage, submitDot, submitText } from './read.js'
import { SITES, isThread, showsTarget, siteOfTarget, siteOfUrl, targetUrl } from './target.js'
import { budgetDecision } from './budget.js'

const BRIDGE = 'ws://127.0.0.1:39240/ext'
const GROUP = 'bot-watch'
let ws = null
const switchedAt = new Map() // tabId -> ms of the last navigation or bot switch by this extension
const temporaryTabs = new Map() // tab id -> site, including through redirects
const TEMPORARY = 'temporaryTabIds'
let reloading = false
const RENDER_GRACE_MS = 10_000

const MINE = 'managedTabIds'
const mine = async () => (await chrome.storage.local.get(MINE))[MINE] || []
async function remember(slots) { await chrome.storage.local.set({ [MINE]: slots }) }

// Keep all writes to the owned-tab registry on the same queue as budget admission.
let tabChanges = Promise.resolve()
function changeTabs(fn) {
  const next = tabChanges.then(fn)
  tabChanges = next.catch(() => {}) // a failed request must not stop the next one
  return next
}

async function managedTabs() {
  return (await Promise.all((await mine()).map(async (slot) => {
    const tab = await chrome.tabs.get(slot.id).catch(() => null)
    if (!tab) return null
    // Never repurpose a tab that left its registered site.
    if (!Object.hasOwn(SITES, slot.site) || siteOfUrl(tab.pendingUrl || tab.url) !== slot.site) return null
    return { ...tab, site: slot.site }
  }))).filter(Boolean)
}

function siteOf(target) {
  const url = targetUrl(target)
  if (!url) throw new Error(`bad target ${String(target).slice(0, 80)}`)
  const site = siteOfTarget(target)
  return { url: url + (SITES[site].hash || ''), site }
}

// Per-site page functions (read.js). `readArgs` builds the read call; `thread` sites (SITES) take one function for
// read, count and submit. maxChars: the paste limit.
// peekInPlace: read without raising the tab.
const PAGE = {
  grok: { read: readPage, readArgs: (id, allowEmpty) => [allowEmpty], submit: submitText, count: countMine },
  // ChatGPT turns a long paste into a file chip: the paste fails as `edited` and the chip stays in the
  // composer, so every later send from every CLI answers `draft` (a 6239-character send did this on
  // 2026-12-10). Refuse before typing anything. shortcut: the exact cutoff is not known; 1995 went
  // through as text that day, raise this once a longer one is seen to stay text.
  dot: { read: readPage, readArgs: (id, allowEmpty) => [allowEmpty], submit: submitDot, count: countDotMine, maxChars: 4000 },
  muse: { read: musePage, readArgs: (id, allowEmpty) => [id, '', 'read', { allowEmpty }], submit: musePage, count: musePage },
  duet: { read: duetPage, readArgs: (id) => [id], submit: duetPage, count: duetPage, peekInPlace: true },
}

async function slotTab(site) {
  return (await managedTabs()).find((t) => t.site === site)
}

function open(args) { return changeTabs(() => openManaged(args)) }

const rememberTemporary = () => chrome.storage.session.set({ [TEMPORARY]: [...temporaryTabs] })

async function closeTemporary(id) {
  await chrome.tabs.remove(id).catch(() => {})
  if (await chrome.tabs.get(id).catch(() => null)) return false
  temporaryTabs.delete(id)
  await rememberTemporary()
  return true
}

async function sweepTemporary() {
  for (const id of temporaryTabs.keys()) await closeTemporary(id)
}

const startup = changeTabs(async () => {
  for (const entry of (await chrome.storage.session.get(TEMPORARY))[TEMPORARY] || []) {
    const [id, site] = Array.isArray(entry) ? entry : [entry, null]
    temporaryTabs.set(id, site)
  }
  await sweepTemporary()
})

async function withBackgroundTab(target, deadline, expired, use) {
  const tab = await changeTabs(async () => {
    await startup
    if (reloading || Date.now() >= deadline) return { error: 'extension reloading or send deadline reached' }
    const win = await chrome.windows.getLastFocused({ windowTypes: ['normal'] })
    if (Date.now() >= deadline) return { error: 'send deadline reached' }
    // A single-tab site kills the second tab of a thread: free the READ tab first, the poller reopens it after the send.
    const site = siteOfTarget(target)
    if (SITES[site].singleTab) {
      if (await sending(site)) throw new Error('send tab still open')
      await closeManaged({ target })
    }
    const made = await chrome.tabs.create({ windowId: win.id, url: siteOf(target).url, active: false })
    temporaryTabs.set(made.id, site)
    try { await rememberTemporary() } catch (err) { await closeTemporary(made.id); throw err }
    return made
  }).catch((e) => ({ error: String(e.message).slice(0, 120) }))
  if (!tab.id) return { state: 'no-tab: open-failed', reason: 'open-failed', error: tab.error }
  let result
  let tabClosed
  try {
    result = await Promise.race([expired, use(tab.id)])
  } finally {
    tabClosed = await changeTabs(() => closeTemporary(tab.id))
  }
  return { ...result, tabId: tab.id, tabClosed }
}

async function sending(site) {
  for (const [id, owner] of temporaryTabs) {
    if (owner && owner !== site) continue
    const tab = await chrome.tabs.get(id).catch(err => {
      if (!/No tab with id/i.test(err.message)) throw err
      return null
    })
    if (tab) return true
  }
  return false
}

async function openManaged({ target }) {
  const { url, site } = siteOf(target)
  const managed = await managedTabs()
  // A READ tab must not open next to a SEND tab of a single-tab site: the site would close one of them.
  const tab = managed.find((t) => t.site === site)
  const d = budgetDecision({ hasSiteTab: !!tab, sending: SITES[site].singleTab && await sending(site) })
  if (d.reason === 'already-open') {
    if (showsTarget(tab.pendingUrl || tab.url, target)) return { action: 'already-open', tabId: tab.id }
    if (tab.active) return { state: 'queued', action: 'none', reason: 'active' }
    await chrome.tabs.update(tab.id, { url })
    switchedAt.set(tab.id, Date.now())
    return { action: 'navigated', tabId: tab.id }
  }
  if (!d.open) return { state: 'queued', action: 'none', ...d }
  const win = await chrome.windows.getLastFocused({ windowTypes: ['normal'] })
  const made = await chrome.tabs.create({ windowId: win.id, url, active: false })
  try {
    await remember([...managed.map(({ id, site }) => ({ id, site })), { id: made.id, site }])
  } catch (err) {
    await chrome.tabs.remove(made.id)
    throw err
  }
  await chrome.tabs.update(made.id, { autoDiscardable: false })
  switchedAt.set(made.id, Date.now())
  const [group] = await chrome.tabGroups.query({ title: GROUP, windowId: win.id })
  const groupId = await chrome.tabs.group({ tabIds: [made.id], ...(group ? { groupId: group.id } : { createProperties: { windowId: win.id } }) })
  await chrome.tabGroups.update(groupId, { title: GROUP, color: 'grey', collapsed: true })
  return { action: 'opened', tabId: made.id }
}

async function read({ target }) {
  const { site } = siteOf(target)
  const tab = await slotTab(site)
  if (tab?.pendingUrl) return showsTarget(tab.pendingUrl, target)
    ? { tabId: tab.id, state: 'loading' }
    : { state: 'tab-missing' }
  if (!tab || !showsTarget(tab.url, target)) return { state: 'tab-missing' }
  const tabInfo = { tabId: tab.id, active: tab.active, discarded: tab.discarded, loading: tab.status === 'loading' }
  if (tab.discarded) return { ...tabInfo, state: 'discarded' }
  // A restarted worker has no record: treat the tab as just switched rather than as settled.
  if (!switchedAt.has(tab.id)) switchedAt.set(tab.id, Date.now())
  const allowEmpty = Date.now() - switchedAt.get(tab.id) > RENDER_GRACE_MS
  // A tab still being restored after a Chrome restart refuses scripts for a few seconds.
  const page = PAGE[site]
  const result = await tryTab(tab.id, page.read, page.readArgs(target.slice(site.length + 1), allowEmpty))
  return { ...tabInfo, ...(result || { state: 'no-result' }) }
}

async function readFresh({ target }) {
  const { tabId, reason } = await open({ target })
  if (!tabId) return { state: `no-tab: ${reason}`, reason }
  let page = { tabId, state: 'loading' }
  const timeout = isThread(target) ? 25_000 : 15_000
  for (let t0 = Date.now(); Date.now() - t0 < timeout; await sleep(300)) {
    const tab = await chrome.tabs.get(tabId).catch(() => null)
    if (!tab) return { state: 'not-open', reason: 'tab-closed' }
    if (tab.status !== 'complete') continue
    page = await read({ target })
    if (['ok', 'auth-required', 'challenge'].includes(page.state)) return page
  }
  return page
}

function close(args) { return changeTabs(() => closeManaged(args)) }

async function closeManaged({ target, tabId }) {
  // A poller-side release names the tab id: no target is involved, and only a managed tab is eligible.
  if (tabId) {
    const id = Number(tabId)
    if (!Number.isSafeInteger(id) || id <= 0) return { action: 'none', reason: 'not-managed', tabId }
    // Check registry membership even after a redirect.
    const tab = (await managedTabs()).find((item) => item.id === id)
    if (!tab) return { action: 'none', reason: 'not-managed', tabId }
    if (tab.active || tab.status === 'loading') return { action: 'none', reason: 'busy', tabId: id }
    await chrome.tabs.remove(id)
    await remember((await mine()).filter((saved) => saved.id !== id))
    return { action: 'closed', tabId: id }
  }
  const { site } = siteOf(target)
  const tab = await slotTab(site)
  if (!tab) return { action: 'none' }
  if (tab.active || tab.status === 'loading') throw new Error('READ tab busy')
  await chrome.tabs.remove(tab.id)
  await remember((await mine()).filter((saved) => saved.id !== tab.id))
  return { action: 'closed', tabId: tab.id }
}

// Diagnostic: show the managed tab for a few seconds (optionally reload it while visible), read it, then
// give the window back to the tab the owner had. It flashes the owner's screen, so the caller must ask for it.
async function peek({ target, reload = false, ms = 6000 }) {
  const { site } = siteOf(target)
  if (PAGE[site].peekInPlace) return read({ target })
  const tab = await slotTab(site)
  if (!tab || !showsTarget(tab.url, target)) return { state: 'tab-missing' } // never another bot's page (review: sol F05)
  const [prev] = await chrome.tabs.query({ active: true, windowId: tab.windowId })
  const wait = Math.min(Math.max(Number(ms) || 0, 1000), 15000)
  if (tab.groupId >= 0) await chrome.tabGroups.update(tab.groupId, { collapsed: false })
  await chrome.tabs.update(tab.id, { active: true })
  try {
    if (reload) await chrome.tabs.reload(tab.id)
    await sleep(wait)
    const result = await inTab(tab.id, PAGE[site].read, SITES[site].thread ? [target.slice(site.length + 1)] : undefined)
    return { tabId: tab.id, shownMs: wait, ...(result || { state: 'no-result' }) }
  } finally {
    const [now] = await chrome.tabs.query({ active: true, windowId: tab.windowId })
    if (prev && prev.id !== tab.id && now?.id === tab.id) await chrome.tabs.update(prev.id, { active: true })
    if (tab.groupId >= 0) await chrome.tabGroups.update(tab.groupId, { collapsed: true }).catch(() => {})
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const inTab = async (tabId, func, args) => (await chrome.scripting.executeScript({ target: { tabId }, func, ...(args === undefined ? {} : { args }) }))[0]?.result
const tryTab = (tabId, func, args = []) => inTab(tabId, func, args).catch((e) => ({ state: 'not-ready', error: String(e?.message || e).slice(0, 120) }))

async function clickRow(tabId, name) {
  const args = [String(name).slice(0, 80)]
  const row = await tryTab(tabId, clickBot, args)
  // The row may sit behind 顯示更多: expand the list once before trying again.
  if (row?.state !== 'no-row' || (await tryTab(tabId, listBots, [true]))?.state !== 'expanding') return row
  await sleep(1200)
  return tryTab(tabId, clickBot, args)
}

// All grok bots, read from the managed grok tab's sidebar; clicks 顯示更多 once when the list is folded.
async function bots() {
  const tab = await slotTab('grok')
  if (!tab) return { state: 'tab-missing' }
  let r = await tryTab(tab.id, listBots, [true])
  if (r?.state === 'expanding') { await sleep(1200); r = await tryTab(tab.id, listBots, [false]) }
  return r || { state: 'no-result' }
}

// Use the sidebar when possible, then fall back to the target URL.
async function goto({ target, name = '' }) {
  const { url, site } = siteOf(target)
  if (site !== 'grok') throw new Error('goto is grok only')
  const tab = await slotTab('grok')
  if (!tab) return open({ target })
  if (showsTarget(tab.pendingUrl || tab.url, target)) return { action: 'already-open', tabId: tab.id, ms: 0 }
  if (tab.active) return { action: 'none', reason: 'active' }
  const t0 = Date.now()
  let why = 'no-name'
  if (name) {
    const r = await clickRow(tab.id, name)
    why = r?.state || 'no-result'
    if (r?.state === 'clicked') {
      switchedAt.set(tab.id, Date.now())
      while (Date.now() - t0 < 8000) {
        if (showsTarget((await chrome.tabs.get(tab.id)).url, target)) return { action: 'clicked', tabId: tab.id, ms: Date.now() - t0 }
        await sleep(150)
      }
      why = 'click-wrong-target'
    }
  }
  await chrome.tabs.update(tab.id, { url })
  switchedAt.set(tab.id, Date.now())
  return { action: 'navigated', why, tabId: tab.id, ms: Date.now() - t0 }
}

const SEND_WORK_MS = 55_000
const SEND_TOTAL_MS = 60_000

async function send({ target, text }) {
  const { site } = siteOf(target)
  const page = PAGE[site]
  if (page.maxChars && text.length > page.maxChars) return { state: 'too-long', max: page.maxChars }
  const args = [target.slice(site.length + 1), text]
  const thread = !!SITES[site].thread
  const duet = site === 'duet' // the only site that gives a message a server id to confirm
  const loadMs = thread ? 40_000 : 15_000
  const extraMs = loadMs - 15_000
  const count = (tabId, options = {}) => inTab(tabId, page.count, thread ? [...args, 'count', options] : [...args, options]).catch(() => null)
  const t0 = Date.now()
  const deadline = t0 + SEND_WORK_MS + extraMs
  let attempted = false
  const timeout = () => ({ state: attempted ? 'unconfirmed' : 'not-open', reason: 'send-deadline', ms: Date.now() - t0 })
  let workTimer, totalTimer
  const expired = new Promise((resolve) => { workTimer = setTimeout(() => resolve(timeout()), SEND_WORK_MS + extraMs) })
  const total = new Promise((resolve) => { totalTimer = setTimeout(() => resolve(timeout()), SEND_TOTAL_MS + extraMs) })
  const sending = withBackgroundTab(target, deadline, expired, async (tabId) => {
    const r = await submitWhenReady(tabId, target, args,
      Math.min(deadline, t0 + loadMs), (value) => { attempted = value })
    if (r.state !== 'submitted') return { ...r, ms: Date.now() - t0 }
    const result = (state, extra) => ({ state, via: r.via, ms: Date.now() - t0, sample: r.sample, ...extra })
    let id
    if (duet) {
      // Leave time to reload and verify this exact server ID, even when acceptance is slow.
      for (; Date.now() < deadline - 10_000; await sleep(500)) {
        id = (await count(tabId, { before: r.before }))?.id
        if (id) break
      }
    }
    const accepted = duet ? id && 'server-row-id' : await waitForAcceptance(tabId, count, r.before, deadline)
    if (!accepted) return result('unconfirmed', { reason: 'acceptance-unseen' })
    const since = Date.now()
    if (since >= deadline) return timeout()
    if (!await chrome.tabs.reload(tabId).then(() => true, () => false)) {
      return result('unconfirmed', { reason: 'reload-failed', accepted })
    }
    const verifyUntil = Math.min(deadline, Date.now() + loadMs)
    for (; Date.now() < verifyUntil; await sleep(300)) {
      const seen = await count(tabId, { since, ...(duet ? { before: r.before, id } : {}) })
      if (duet ? seen?.id === id : seen?.count > r.before) return result('sent', { accepted, confirmed: 'reload', ...(duet ? { messageId: id } : {}) })
    }
    return result('unconfirmed', { reason: 'reload-unverified', accepted })
  })
  try {
    return await Promise.race([sending, total])
  } finally {
    clearTimeout(workTimer)
    clearTimeout(totalTimer)
  }
}

async function waitForAcceptance(tabId, count, before, deadline) {
  let seen
  const until = Math.min(deadline, Date.now() + 30_000)
  for (; Date.now() < until; await sleep(500)) {
    seen = await count(tabId)
    if (seen?.count > before && seen.reply) return 'reply-started'
  }
  // A no-reply turn can still be stored. Only the subsequent reload proves it.
  if (seen?.count > before) return seen.timestamped ? 'timestamped-user' : 'user-visible'
}

async function submitWhenReady(tabId, target, args, until, setAttempted) {
  const page = PAGE[siteOfTarget(target)]
  const thread = !!SITES[siteOfTarget(target)].thread
  let completeAt
  let detail
  for (; Date.now() < until; await sleep(500)) {
    const tab = await chrome.tabs.get(tabId).catch(() => null)
    if (!tab) return { state: 'not-open', reason: SITES[siteOfTarget(target)].singleTab ? 'site-closed-tab' : 'tab-closed' }
    if (tab.status !== 'complete' || tab.pendingUrl || !showsTarget(tab.url, target)) continue
    completeAt ??= Date.now()
    // A Chrome error page can report the requested URL. Probe it before attempting to paste.
    const ready = await inTab(tabId, () => true).catch(() => false)
    if (!ready) continue
    if (Date.now() >= until) break
    // Only an explicit pre-click refusal can retry. A lost submit result may follow a click.
    setAttempted(true)
    const sendArgs = thread ? [...args, 'submit', { until }] : [...args, Date.now() - completeAt < 6000, until]
    const r = await inTab(tabId, page.submit, sendArgs).catch(() => null)
    if (!r) return { state: 'unconfirmed' }
    if (r.state !== 'submitted') setAttempted(false)
    if (r.state !== 'not-open') return r
    detail = r.detail
  }
  return { state: 'not-open', reason: 'load-timeout', ...(detail ? { detail } : {}) }
}

// Click a grok sidebar row by name and report the bot UUID the tab lands on (the poller learns names this way).
async function learn({ name }) {
  const tab = await slotTab('grok')
  if (!tab) return { state: 'tab-missing' }
  if (tab.active) return { state: 'owner-viewing' }
  const from = tab.url
  const r = await clickRow(tab.id, name)
  if (r?.state !== 'clicked') return { state: r?.state || 'no-result' }
  switchedAt.set(tab.id, Date.now())
  const t0 = Date.now()
  while (Date.now() - t0 < 8000) {
    const url = (await chrome.tabs.get(tab.id)).url || ''
    const m = /^https:\/\/grok\.com\/bot\/([0-9a-f-]{36})/.exec(url)
    if (m && url !== from) return { state: 'ok', uuid: m[1] }
    // The row was already the open bot: the URL does not change, the open row's label says so.
    if (m && Date.now() - t0 > 1500 && (await tryTab(tab.id, readPage, [true]))?.name === String(name)) return { state: 'ok', uuid: m[1] }
    await sleep(150)
  }
  return { state: 'no-uuid' }
}

// The extension's own status page, shown to the owner (the mod's [ page ] button).
async function showStatus() {
  const url = chrome.runtime.getURL('status.html')
  const [t] = await chrome.tabs.query({ url })
  if (t) {
    await chrome.tabs.update(t.id, { active: true })
    await chrome.windows.update(t.windowId, { focused: true })
    return { action: 'shown', tabId: t.id }
  }
  const win = await chrome.windows.getLastFocused({ windowTypes: ['normal'] })
  const made = await chrome.tabs.create({ windowId: win.id, url, active: true })
  await chrome.windows.update(win.id, { focused: true })
  return { action: 'opened', tabId: made.id }
}

async function tabs() {
  return (await managedTabs()).map((t) => ({ tabId: t.id, site: t.site, url: t.pendingUrl || t.url, loading: t.status === 'loading', active: t.active, discarded: t.discarded, windowId: t.windowId, openedAt: switchedAt.get(t.id) ?? 0 }))
}

function reload() {
  return changeTabs(async () => {
    await startup
    // Chrome clears session storage on an extension reload. Close its tabs first.
    await sweepTemporary()
    if (temporaryTabs.size) throw new Error('temporary send tabs could not be closed')
    reloading = true
    setTimeout(() => chrome.runtime.reload(), 100)
    return { action: 'reloading' }
  })
}

const OPS = { open, read, readFresh, close, tabs, peek, bots, goto, send, learn, showStatus, reload }

function connect() {
  if (ws && ws.readyState <= WebSocket.OPEN) return
  const sock = new WebSocket(BRIDGE)
  ws = sock
  sock.onopen = () => sock.send(JSON.stringify({ op: 'hello', version: chrome.runtime.getManifest().version }))
  sock.onmessage = async (e) => {
    let m
    try { m = JSON.parse(e.data) } catch { return }
    if (m?.qid) { const q = queries.get(m.qid); queries.delete(m.qid); return q?.(m) }
    if (!m?.id || !Object.hasOwn(OPS, m.op)) return m?.id && sock.send(JSON.stringify({ id: m.id, ok: false, error: `unknown op ${m.op}` }))
    try {
      sock.send(JSON.stringify({ id: m.id, ok: true, result: await OPS[m.op](m.args || {}) }))
    } catch (err) {
      sock.send(JSON.stringify({ id: m.id, ok: false, error: String(err?.message || err).slice(0, 300) }))
    }
  }
  sock.onclose = () => { if (ws === sock) ws = null }
  sock.onerror = () => {}
}

// The status page asks the bridge through this worker's one socket (no extra permission, no CORS).
const queries = new Map()
let nextQ = 1
chrome.runtime.onMessage.addListener((msg, sender, respond) => {
  if (sender.id !== chrome.runtime.id || msg?.q !== 'status') return false
  if (ws?.readyState !== WebSocket.OPEN) { respond({ ok: false, error: 'bridge not connected' }); return false }
  const qid = nextQ++
  const timer = setTimeout(() => { queries.delete(qid); respond({ ok: false, error: 'bridge timeout' }) }, 5000)
  queries.set(qid, (m) => { clearTimeout(timer); respond(m) })
  ws.send(JSON.stringify({ op: 'query', qid, what: 'status' }))
  return true
})

// A message every 20 s keeps the worker alive (Chrome 116+); the alarm reconnects after a bridge restart.
setInterval(() => ws?.readyState === WebSocket.OPEN && ws.send('{"op":"ping"}'), 20_000)
chrome.alarms.get('reconnect').then((a) => a || chrome.alarms.create('reconnect', { periodInMinutes: 0.5 }))
chrome.alarms.onAlarm.addListener((a) => a.name === 'reconnect' && connect())
chrome.runtime.onStartup.addListener(connect)
chrome.runtime.onInstalled.addListener(connect)
connect()
