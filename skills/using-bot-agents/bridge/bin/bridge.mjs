#!/usr/bin/env node
// bot-agent-watch bridge: the local end of the bot-agent-watch Chrome extension. The extension (installed
// once in the owner's shared Chrome) dials ws://127.0.0.1:39240/ext; local callers (mod, skill, CLI) use
// HTTP. No CDP, so Chrome never asks to Allow anything. The extension reads pages through the DOM only.
//
// HTTP on 127.0.0.1:$BOT_WATCH_BRIDGE_PORT (default 39240). Every request needs header `X-Bot-Watch: 1`
// and a loopback Host (web pages cannot set the header without a CORS preflight, which is never granted).
//   GET  /health                  {ext: connected|disconnected, generation, version, since}
//   GET  /read?target=grok:<uuid>|dot:<id>
//   GET  /tabs                    the extension's managed tabs
//   GET  /bots                    grok bot names from the sidebar (clicks 顯示更多 once)
//   POST /goto?target=grok:<uuid>&name=<bot name>  move the grok tab: sidebar click, else URL
//   POST /open?target=...         open or move that site's one managed tab (background, grouped)
//   POST /close?target=...        close that site's managed tab
//   POST /peek?target=...&reload=1&ms=6000  diagnostic: show the managed tab briefly, read, give it back
//   POST /watch?target=...&name=<bot name>&owner=<sid8|cli>&ttl=<s>   watch; POST /unwatch?target=...&owner=...
//   GET  /watches                 the watch list; GET /events?after=<seq>  replies and status, in order
//   POST /send  JSON {target, text, requestId?}  gated send (header, roles.json front/sandbox, one at a time)
//   GET  /status                  health + watches + recent events + recent sends (the status page shows it)
//   POST /show                    open the extension's status page in Chrome, in front
//   POST /reload                  reload the extension (after a deploy)
// Every link change, tab action and failed call is appended to ~/.claude/bot-agent-watch/bridge.jsonl.
import { createHash, randomUUID } from 'node:crypto'
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { homedir } from 'node:os'
import { isThread, targetUrl } from '../extension/target.js'
import { anchorHash, gateSend, HEADER_RE, nextReceipts, pageMessage } from './poll-core.mjs'
import { loadJson, saveJson } from './json-store.mjs'
import { startPoller } from './poller.mjs'

const PORT = Number(process.env.BOT_WATCH_BRIDGE_PORT || 39240)
const EXT_ID = process.env.BOT_WATCH_EXT_ID || 'ookgljfkcljjcingkggiidnkkmmpknfm' // from manifest.json "key"
const ORIGIN = `chrome-extension://${EXT_ID}`
const STATE_DIR = process.env.BOT_WATCH_STATE_DIR || `${homedir()}/.claude/bot-agent-watch`
const CALL_MS = 15_000
const MAX_FRAME = 8 << 20
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11'

const audit = (ev) => appendFileSync(`${STATE_DIR}/bridge.jsonl`, `${JSON.stringify({ at: new Date().toISOString(), ...ev })}\n`)

// ---- minimal RFC 6455 server side: text frames, ping/pong, close; client frames must be masked ----

/** Encode one unmasked server frame. */
export function encodeFrame(opcode, payload = Buffer.alloc(0)) {
  const n = payload.length
  const head = n < 126 ? Buffer.from([0x80 | opcode, n])
    : n < 65536 ? Buffer.from([0x80 | opcode, 126, n >> 8, n & 255])
    : Buffer.concat([Buffer.from([0x80 | opcode, 127]), (() => { const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(n)); return b })()])
  return Buffer.concat([head, payload])
}

/** Parse complete frames from buf. Returns {frames:[{fin,opcode,payload}], rest} or throws on a protocol error. */
export function decodeFrames(buf) {
  const frames = []
  let off = 0
  for (;;) {
    if (buf.length - off < 2) break
    const b0 = buf[off]
    const b1 = buf[off + 1]
    let len = b1 & 0x7f
    let p = off + 2
    if (len === 126) { if (buf.length - p < 2) break; len = buf.readUInt16BE(p); p += 2 }
    else if (len === 127) { if (buf.length - p < 8) break; len = Number(buf.readBigUInt64BE(p)); p += 8 }
    if (!(b1 & 0x80)) throw new Error('unmasked client frame')
    if (len > MAX_FRAME) throw new Error('frame too large')
    if (buf.length - p < 4 + len) break
    const mask = buf.subarray(p, p + 4)
    const payload = Buffer.from(buf.subarray(p + 4, p + 4 + len))
    for (let i = 0; i < len; i++) payload[i] ^= mask[i & 3]
    frames.push({ fin: !!(b0 & 0x80), opcode: b0 & 0x0f, payload })
    off = p + 4 + len
  }
  return { frames, rest: buf.subarray(off) }
}

// ---- the one extension link ----

let link = null // {sock, generation, version, since}
let generation = 0
let nextId = 1
const pending = new Map()

function dropLink(sock, why) {
  if (link?.sock !== sock) return
  audit({ ev: 'ext-disconnected', generation: link.generation, why })
  link = null
  for (const [id, p] of pending) { clearTimeout(p.timer); p.reject(new Error('extension disconnected')); pending.delete(id) }
}

function onText(sock, text) {
  let m
  try { m = JSON.parse(text) } catch { return }
  if (m.op === 'query' && m.qid) {
    const answer = (o) => sock.write(encodeFrame(1, Buffer.from(JSON.stringify({ qid: m.qid, ...o }))))
    status().then((result) => answer({ ok: true, result }), (e) => answer({ ok: false, error: String(e?.message || e).slice(0, 200) }))
    return
  }
  if (m.op === 'hello') { if (link?.sock === sock) link.version = String(m.version || '').slice(0, 20); audit({ ev: 'ext-hello', generation: link?.generation, version: m.version }); return }
  const p = m.id && pending.get(m.id)
  if (!p) return
  pending.delete(m.id)
  clearTimeout(p.timer)
  m.ok ? p.resolve(m.result) : p.reject(new Error(String(m.error || 'extension error')))
}

function attach(sock) {
  if (link) { const old = link.sock; dropLink(old, 'replaced by a new connection'); old.end(encodeFrame(8)) }
  link = { sock, generation: ++generation, version: '', since: Date.now() }
  audit({ ev: 'ext-connected', generation })
  let buf = Buffer.alloc(0)
  let parts = []
  sock.on('data', (chunk) => {
    buf = Buffer.concat([buf, chunk])
    let out
    try { out = decodeFrames(buf) } catch (e) { dropLink(sock, e.message); return sock.destroy() }
    buf = out.rest
    for (const f of out.frames) {
      if (f.opcode === 8) { sock.end(encodeFrame(8)); return dropLink(sock, 'close frame') }
      if (f.opcode === 9) { sock.write(encodeFrame(10, f.payload)); continue }
      if (f.opcode === 1 || f.opcode === 0) {
        parts.push(f.payload)
        if (f.fin) { const text = Buffer.concat(parts).toString('utf8'); parts = []; onText(sock, text) }
      }
    }
  })
  sock.on('close', () => dropLink(sock, 'socket closed'))
  sock.on('end', () => { dropLink(sock, 'socket ended'); sock.end() })
  sock.on('error', () => {})
}

function call(op, args = {}, ms = CALL_MS) {
  return new Promise((resolve, reject) => {
    if (!link) return reject(Object.assign(new Error('extension disconnected'), { notSent: true }))
    const id = nextId++
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`${op} timeout`)) }, ms)
    pending.set(id, { resolve, reject, timer })
    link.sock.write(encodeFrame(1, Buffer.from(JSON.stringify({ id, op, args }))))
  })
}

// ---- HTTP surface ----

const LOOPBACK_HOST = new Set([`127.0.0.1:${PORT}`, `localhost:${PORT}`])
const reply = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)) }

// Keep each route's audit fields separate from its extension arguments and returned ACK.
async function runTabOp(op, args, auditFields, auditResult = r => r) {
  const result = await call(op, args)
  audit({ ev: `tab-${op}`, ...auditFields, ...auditResult(result) })
  return result
}

let freshReads = Promise.resolve()
const ROUTES = {
  'GET /health': async () => ({ ext: link ? 'connected' : 'disconnected', generation: link?.generation ?? generation, version: link?.version || null, since: link?.since ?? null, pid: process.pid }),
  'GET /read': async (t, u) => {
    if (u.searchParams.get('fresh') !== '1') {
      const page = await call('read', { target: t })
      if (page.state !== 'tab-missing') return page
    }
    const reading = freshReads.then(() => poller.exclusive(() => call('readFresh', { target: t }, isThread(t) ? 30_000 : 20_000)))
    freshReads = reading.catch(() => {}) // keep later reads queued after a failed request
    return reading
  },
  'GET /tabs': async () => call('tabs'),
  'GET /bots': async () => call('bots'),
  'POST /goto': (t, u) => runTabOp('goto', { target: t, name: (u.searchParams.get('name') || '').slice(0, 80) }, { target: t }),
  'POST /open': (t) => runTabOp('open', { target: t }, { target: t }),
  'POST /close': (t, u) => {
    const tabId = Number(u.searchParams.get('tabId') || 0) || undefined
    const tab = tabId ? { tabId } : {}
    return runTabOp('close', { target: t, ...tab }, { target: t || undefined, ...tab })
  },
  'POST /peek': (t, u) => runTabOp('peek',
    { target: t, reload: u.searchParams.get('reload') === '1', ms: Number(u.searchParams.get('ms') || 6000) },
    { target: t }, ({ state, shownMs }) => ({ state, shownMs })),
  'POST /reload': async () => { audit({ ev: 'ext-reload' }); return call('reload') },
}
let poller = null
const ownerOf = (u) => { const o = u.searchParams.get('owner') || 'cli'; return /^([0-9a-z]{8}|cli)$/.test(o) ? o : 'cli' }
ROUTES['POST /watch'] = async (t, u) => poller.watch(t, (u.searchParams.get('name') || '').slice(0, 80), ownerOf(u), Math.min(Number(u.searchParams.get('ttl')) || 0, 86400) * 1000)
ROUTES['POST /unwatch'] = async (t, u) => poller.unwatch(t, u.searchParams.get('owner') ? ownerOf(u) : '')
ROUTES['GET /status'] = async () => status()
ROUTES['POST /show'] = async () => call('showStatus')

// ---- gated send ----
const RECEIPTS = `${STATE_DIR}/sends.json`
// A corrupt file must not crash-loop the LaunchAgent: keep it aside and start empty (the audit says so).
let receipts = loadJson(RECEIPTS, {}, audit)
function keepReceipt(rid, receipt) {
  const next = nextReceipts(receipts, rid, receipt)
  saveJson(RECEIPTS, next)
  receipts = next
}
function finishSend(rid, { target, sid, attempt, digest, at }, out, text, sample) {
  out.seq = poller.sent(target, { sid, requestId: rid, state: out.state, text, attempt, sample })
  keepReceipt(rid, { ...out, digest, at })
  return out
}
let slot = null
function loadRoles() {
  const file = process.env.BOT_WATCH_ROLES || `${homedir()}/.claude/bot-agent-watch/roles.json`
  try { return { roles: JSON.parse(readFileSync(file, 'utf8')) || {} } } catch (e) { return { roles: {}, rolesError: e?.code || e?.name } }
}
ROUTES['POST /send'] = async function send(_t, _u, body) {
  const { target = '', text = '', requestId = '' } = body || {}
  if (typeof requestId !== 'string' || (requestId && !/^[A-Za-z0-9._-]{1,80}$/.test(requestId))) return { state: 'bad-request-id' }
  const digest = createHash('sha256').update(`${target}\n${text}`).digest('hex').slice(0, 16)
  const rid = requestId || `auto-${digest}`
  if (Object.hasOwn(receipts, rid)) {
    const r = receipts[rid]
    if (r.digest !== digest) return { state: 'request-id-reused' }
    return { ...(r.state === 'in-flight' ? { state: 'in-flight', target } : r), replay: true }
  }
  if (!targetUrl(target)) return { state: 'bad-target' }
  const refused = gateSend({ ...loadRoles(), target, text })
  const sid = HEADER_RE.exec(text)?.[1]
  if (refused) { audit({ ev: 'send-refused', target, sid, ...refused }); return refused }
  if (slot) {
    await slot.finished
    // Check the receipt and role again when the preceding send releases the slot.
    return send(_t, _u, body)
  }
  if (!link) return { state: 'ext-disconnected', target } // nothing typed: no receipt (review: L1 r2 F1)
  const receipt = { state: 'in-flight', target, digest, sid, attempt: randomUUID(), at: new Date().toISOString(),
    anchor: anchorHash(pageMessage(text)) }
  let finish
  try {
    const finished = new Promise(resolve => { finish = resolve })
    slot = { target, finished }
    try { keepReceipt(rid, receipt) } catch (e) { return { state: 'error', target, error: String(e.message) } }
    // Hold reply events until the sent cursor is recorded. Muse allows more time for the page to load.
    return await poller.exclusive(async () => {
      poller.beforeSend(target)
      const r = await call('send', { target, text }, isThread(target) ? 90_000 : 65_000)
        .catch(e => ({ state: e.notSent ? 'ext-disconnected' : 'unconfirmed', error: String(e.message) }))
      const out = { target, ...r }
      const sample = Array.isArray(r.sample) ? r.sample : undefined
      delete out.sample
      audit({ ev: 'send', target, sid, requestId: rid, len: text.length, ...out, ...(r.diag ? { diag: r.diag } : {}) })
      if (r.state === 'sent' || r.state === 'unconfirmed') return finishSend(rid, receipt, out, text, sample)
      keepReceipt(rid, null)
      return out
    })
  } catch (e) {
    return { state: 'unconfirmed', target, error: String(e.message).slice(0, 200) }
  } finally {
    slot = null
    finish()
  }
}

async function status() {
  const ev = poller.events(Math.max(0, poller.seq() - 40), 40)
  return { health: await ROUTES['GET /health'](), watches: poller.list(), seq: ev.seq, events: ev.events, sending: slot?.target ?? null }
}
ROUTES['GET /watches'] = async () => poller.list()
ROUTES['GET /events'] = async (_t, u) => ({ ext: link ? 'connected' : 'disconnected', ...poller.events(Number(u.searchParams.get('after') || 0), Math.min(Number(u.searchParams.get('limit') || 200), 1000)) })
const NEEDS_TARGET = new Set(['GET /read', 'POST /open', 'POST /peek', 'POST /goto', 'POST /watch', 'POST /unwatch'])
// POST /close also takes a bare tabId (a poller-side release), so it is checked below instead.

export function startBridge() {
  mkdirSync(STATE_DIR, { recursive: true })
  const server = createServer(async (req, res) => {
    if (!LOOPBACK_HOST.has(req.headers.host) || req.headers['x-bot-watch'] !== '1') return reply(res, 403, { state: 'forbidden' })
    const u = new URL(req.url, 'http://x')
    const key = `${req.method} ${u.pathname}`
    const route = ROUTES[key]
    if (!route) return reply(res, 404, { state: 'not-found' })
    const target = u.searchParams.get('target') || ''
    if (NEEDS_TARGET.has(key) && !targetUrl(target)) return reply(res, 400, { state: 'bad-target' })
    if (key === 'POST /close' && !targetUrl(target) && !Number(u.searchParams.get('tabId'))) return reply(res, 400, { state: 'bad-target' })
    let body = null
    if (req.method === 'POST' && u.pathname === '/send') {
      const parts = []
      let size = 0
      for await (const chunk of req) { parts.push(chunk); size += chunk.length; if (size > 256_000) return reply(res, 413, { state: 'too-long' }) }
      // Decode once: a UTF-8 character split across two chunks must not break (review: sol F06).
      try { body = JSON.parse(Buffer.concat(parts).toString('utf8')) } catch { return reply(res, 400, { state: 'bad-json' }) }
    }
    try {
      return reply(res, 200, await route(target, u, body))
    } catch (e) {
      const error = String(e.message || e).slice(0, 300)
      audit({ ev: 'call-error', route: key, target, error })
      return reply(res, 200, { state: error === 'extension disconnected' ? 'ext-disconnected' : 'error', error })
    }
  })
  server.on('upgrade', (req, sock) => {
    const key = req.headers['sec-websocket-key']
    if (!LOOPBACK_HOST.has(req.headers.host) || req.url !== '/ext' || req.headers.origin !== ORIGIN || !key) {
      audit({ ev: 'ws-refused', origin: String(req.headers.origin || '').slice(0, 80), url: String(req.url).slice(0, 80) })
      return sock.end('HTTP/1.1 403 Forbidden\r\n\r\n')
    }
    const accept = createHash('sha1').update(key + WS_GUID).digest('base64')
    sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`)
    attach(sock)
  })
  poller = startPoller({ dir: STATE_DIR, call, linked: () => link?.generation, audit })
  for (const [rid, r] of Object.entries(receipts)) {
    if (r.state !== 'in-flight') continue
    const event = poller.sentEvent(r.attempt)
    // The click may have happened. Restore the watch without sending again.
    const seq = event?.seq ?? poller.sent(r.target, {
      sid: r.sid, requestId: rid, state: 'unconfirmed', attempt: r.attempt, anchor: r.anchor,
    })
    keepReceipt(rid, {
      state: event?.state ?? 'unconfirmed',
      target: r.target,
      digest: r.digest,
      at: r.at,
      seq,
      ...(!event && { why: 'bridge stopped during the send' }),
    })
  }
  server.listen(PORT, '127.0.0.1', () => audit({ ev: 'listen', port: PORT, pid: process.pid }))
  return server
}

if (import.meta.main) startBridge()
