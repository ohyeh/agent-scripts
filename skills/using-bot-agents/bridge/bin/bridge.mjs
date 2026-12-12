#!/usr/bin/env node
// bot-agent-watch bridge: WebSocket to Chrome extension + loopback HTTP API.
import { createHash, randomUUID } from 'node:crypto'
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { homedir } from 'node:os'
import { isThread, siteOfTarget, targetUrl } from '../extension/target.js'
import { anchorHash, gateSend, HEADER_RE, loadJson, nextReceipts, pageMessage, saveJson } from './poll-core.mjs'
import { startPoller } from './poller.mjs'

const PORT = Number(process.env.BOT_WATCH_BRIDGE_PORT || 39240), EXT_ID = process.env.BOT_WATCH_EXT_ID || 'ookgljfkcljjcingkggiidnkkmmpknfm'
const ORIGIN = `chrome-extension://${EXT_ID}`, STATE_DIR = process.env.BOT_WATCH_STATE_DIR || `${homedir()}/.claude/bot-agent-watch`
const CALL_MS = 15_000, MAX_FRAME = 8 << 20, WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11'
const LOOPBACK = new Set([`127.0.0.1:${PORT}`, `localhost:${PORT}`])
const audit = (ev) => appendFileSync(`${STATE_DIR}/bridge.jsonl`, `${JSON.stringify({ at: new Date().toISOString(), ...ev })}\n`)

export function encodeFrame(opcode, payload = Buffer.alloc(0)) {
  const n = payload.length
  const head = n < 126 ? Buffer.from([0x80 | opcode, n])
    : n < 65536 ? Buffer.from([0x80 | opcode, 126, n >> 8, n & 255])
    : (() => { const b = Buffer.alloc(10); b[0] = 0x80 | opcode; b[1] = 127; b.writeBigUInt64BE(BigInt(n), 2); return b })()
  return Buffer.concat([head, payload])
}
export function decodeFrames(buf) {
  const frames = []; let off = 0
  for (;;) {
    if (buf.length - off < 2) break
    const b0 = buf[off], b1 = buf[off + 1]; let len = b1 & 0x7f, p = off + 2
    if (len === 126) { if (buf.length - p < 2) break; len = buf.readUInt16BE(p); p += 2 }
    else if (len === 127) { if (buf.length - p < 8) break; len = Number(buf.readBigUInt64BE(p)); p += 8 }
    if (!(b1 & 0x80)) throw new Error('unmasked client frame')
    if (len > MAX_FRAME) throw new Error('frame too large')
    if (buf.length - p < 4 + len) break
    const mask = buf.subarray(p, p + 4), payload = Buffer.from(buf.subarray(p + 4, p + 4 + len))
    for (let i = 0; i < len; i++) payload[i] ^= mask[i & 3]
    frames.push({ fin: !!(b0 & 0x80), opcode: b0 & 0x0f, payload }); off = p + 4 + len
  }
  return { frames, rest: buf.subarray(off) }
}

let link = null, generation = 0, nextId = 1, poller = null, slot = null, freshReads = Promise.resolve()
const pending = new Map()
function dropLink(sock, why) {
  if (link?.sock !== sock) return
  audit({ ev: 'ext-disconnected', generation: link.generation, why }); link = null
  for (const [id, p] of pending) { clearTimeout(p.timer); p.reject(new Error('extension disconnected')); pending.delete(id) }
}
function onText(sock, text) {
  let m; try { m = JSON.parse(text) } catch { return }
  if (m.op === 'query' && m.qid) {
    const answer = (o) => sock.write(encodeFrame(1, Buffer.from(JSON.stringify({ qid: m.qid, ...o }))))
    return status().then((result) => answer({ ok: true, result }), (e) => answer({ ok: false, error: String(e?.message || e).slice(0, 200) }))
  }
  if (m.op === 'hello') { if (link?.sock === sock) link.version = String(m.version || '').slice(0, 20); return audit({ ev: 'ext-hello', generation: link?.generation, version: m.version }) }
  const p = m.id && pending.get(m.id); if (!p) return
  pending.delete(m.id); clearTimeout(p.timer); m.ok ? p.resolve(m.result) : p.reject(new Error(String(m.error || 'extension error')))
}
function attach(sock) {
  if (link) { const old = link.sock; dropLink(old, 'replaced by a new connection'); old.end(encodeFrame(8)) }
  link = { sock, generation: ++generation, version: '', since: Date.now() }; audit({ ev: 'ext-connected', generation })
  let buf = Buffer.alloc(0), parts = []
  sock.on('data', (chunk) => {
    buf = Buffer.concat([buf, chunk]); let out; try { out = decodeFrames(buf) } catch (e) { dropLink(sock, e.message); return sock.destroy() }
    buf = out.rest
    for (const f of out.frames) {
      if (f.opcode === 8) { sock.end(encodeFrame(8)); return dropLink(sock, 'close frame') }
      if (f.opcode === 9) { sock.write(encodeFrame(10, f.payload)); continue }
      if (f.opcode === 1 || f.opcode === 0) { parts.push(f.payload); if (f.fin) { const text = Buffer.concat(parts).toString('utf8'); parts = []; onText(sock, text) } }
    }
  })
  sock.on('close', () => dropLink(sock, 'socket closed')); sock.on('end', () => { dropLink(sock, 'socket ended'); sock.end() }); sock.on('error', () => {})
}
const call = (op, args = {}, ms = CALL_MS) => new Promise((resolve, reject) => {
  if (!link) return reject(Object.assign(new Error('extension disconnected'), { notSent: true }))
  const id = nextId++, timer = setTimeout(() => { pending.delete(id); reject(new Error(`${op} timeout`)) }, ms)
  pending.set(id, { resolve, reject, timer }); link.sock.write(encodeFrame(1, Buffer.from(JSON.stringify({ id, op, args }))))
})
const reply = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)) }
const runTabOp = async (op, args, fields, map = (r) => r) => { const r = await call(op, args); audit({ ev: `tab-${op}`, ...fields, ...map(r) }); return r }
const ownerOf = (u) => { const o = u.searchParams.get('owner') || 'cli'; return /^([0-9a-z]{8}|cli)$/.test(o) ? o : 'cli' }
const RECEIPTS = `${STATE_DIR}/sends.json`
let receipts = loadJson(RECEIPTS, {}, audit)
const keepReceipt = (rid, r) => { const next = nextReceipts(receipts, rid, r); saveJson(RECEIPTS, next); receipts = next }
const finishSend = (rid, { target, sid, attempt, digest, at }, out, text, sample) => {
  out.seq = poller.sent(target, { sid, requestId: rid, state: out.state, text, attempt, sample }); keepReceipt(rid, { ...out, digest, at }); return out
}
const loadRoles = () => {
  const f = process.env.BOT_WATCH_ROLES || `${homedir()}/.claude/bot-agent-watch/roles.json`
  try { return { roles: JSON.parse(readFileSync(f, 'utf8')) || {} } } catch (e) { return { roles: {}, rolesError: e?.code || e?.name } }
}
const ROUTES = {
  'GET /health': async () => ({ ext: link ? 'connected' : 'disconnected', generation: link?.generation ?? generation, version: link?.version || null, since: link?.since ?? null, pid: process.pid }),
  'GET /read': async (t, u) => {
    if (u.searchParams.get('fresh') !== '1') { const p = await call('read', { target: t }); if (p.state !== 'tab-missing') return p }
    const reading = freshReads.then(() => poller.exclusive(() => call('readFresh', { target: t }, isThread(t) ? 30_000 : 20_000)))
    freshReads = reading.catch(() => {}); return reading
  },
  'GET /tabs': () => call('tabs'), 'GET /bots': () => call('bots'), 'GET /watches': async () => poller.list(), 'GET /status': () => status(),
  'GET /events': async (_t, u) => ({ ext: link ? 'connected' : 'disconnected', ...poller.events(Number(u.searchParams.get('after') || 0), Math.min(Number(u.searchParams.get('limit') || 200), 1000)) }),
  'POST /goto': (t, u) => runTabOp('goto', { target: t, name: (u.searchParams.get('name') || '').slice(0, 80) }, { target: t }),
  'POST /open': (t) => runTabOp('open', { target: t }, { target: t }),
  'POST /close': (t, u) => { const tabId = Number(u.searchParams.get('tabId') || 0) || undefined; return runTabOp('close', { target: t, ...(tabId ? { tabId } : {}) }, { target: t || undefined, ...(tabId ? { tabId } : {}) }) },
  'POST /peek': (t, u) => runTabOp('peek', { target: t, reload: u.searchParams.get('reload') === '1', ms: Number(u.searchParams.get('ms') || 6000) }, { target: t }, ({ state, shownMs }) => ({ state, shownMs })),
  'POST /reload': async () => { audit({ ev: 'ext-reload' }); return call('reload') },
  'POST /watch': (t, u) => poller.watch(t, (u.searchParams.get('name') || '').slice(0, 80), ownerOf(u), Math.min(Number(u.searchParams.get('ttl')) || 0, 86400) * 1000),
  'POST /unwatch': (t, u) => poller.unwatch(t, u.searchParams.get('owner') ? ownerOf(u) : ''),
  'POST /show': () => call('showStatus'),
  'POST /send': async function send(_t, _u, body) {
    const { target = '', text = '', requestId = '' } = body || {}
    if (typeof requestId !== 'string' || (requestId && !/^[A-Za-z0-9._-]{1,80}$/.test(requestId))) return { state: 'bad-request-id' }
    const digest = createHash('sha256').update(`${target}\n${text}`).digest('hex').slice(0, 16), rid = requestId || `auto-${digest}`
    if (Object.hasOwn(receipts, rid)) { const r = receipts[rid]; return r.digest !== digest ? { state: 'request-id-reused' } : { ...(r.state === 'in-flight' ? { state: 'in-flight', target } : r), replay: true } }
    if (!targetUrl(target)) return { state: 'bad-target' }
    const refused = gateSend({ ...loadRoles(), target, text }), sid = HEADER_RE.exec(text)?.[1]
    if (refused) { audit({ ev: 'send-refused', target, sid, ...refused }); return refused }
    if (slot) { await slot.finished; return send(_t, _u, body) }
    if (!link) return { state: 'ext-disconnected', target }
    const receipt = { state: 'in-flight', target, digest, sid, attempt: randomUUID(), at: new Date().toISOString(), anchor: anchorHash(pageMessage(text, siteOfTarget(target)), siteOfTarget(target)) }
    let finish
    try {
      const finished = new Promise((r) => { finish = r }); slot = { target, finished }
      try { keepReceipt(rid, receipt) } catch (e) { return { state: 'error', target, error: String(e.message) } }
      return await poller.exclusive(async () => {
        poller.beforeSend(target)
        const r = await call('send', { target, text }, 90_000).catch((e) => ({ state: e.notSent ? 'ext-disconnected' : 'unconfirmed', error: String(e.message) }))
        const out = { target, ...r }, sample = Array.isArray(r.sample) ? r.sample : undefined; delete out.sample
        audit({ ev: 'send', target, sid, requestId: rid, len: text.length, ...out, ...(r.diag ? { diag: r.diag } : {}) })
        if (r.state === 'sent' || r.state === 'unconfirmed') return finishSend(rid, receipt, out, text, sample)
        keepReceipt(rid, null); return out
      })
    } catch (e) { return { state: 'unconfirmed', target, error: String(e.message).slice(0, 200) } } finally { slot = null; finish() }
  },
}
async function status() { const ev = poller.events(Math.max(0, poller.seq() - 40), 40); return { health: await ROUTES['GET /health'](), watches: poller.list(), seq: ev.seq, events: ev.events, sending: slot?.target ?? null } }
const NEEDS_TARGET = new Set(['GET /read', 'POST /open', 'POST /peek', 'POST /goto', 'POST /watch', 'POST /unwatch'])

export function startBridge() {
  mkdirSync(STATE_DIR, { recursive: true })
  const server = createServer(async (req, res) => {
    if (!LOOPBACK.has(req.headers.host) || req.headers['x-bot-watch'] !== '1') return reply(res, 403, { state: 'forbidden' })
    const u = new URL(req.url, 'http://x'), key = `${req.method} ${u.pathname}`, route = ROUTES[key]
    if (!route) return reply(res, 404, { state: 'not-found' })
    const target = u.searchParams.get('target') || ''
    if (NEEDS_TARGET.has(key) && !targetUrl(target)) return reply(res, 400, { state: 'bad-target' })
    if (key === 'POST /close' && !targetUrl(target) && !Number(u.searchParams.get('tabId'))) return reply(res, 400, { state: 'bad-target' })
    let body = null
    if (key === 'POST /send') {
      const parts = []; let size = 0
      for await (const chunk of req) { parts.push(chunk); size += chunk.length; if (size > 256_000) return reply(res, 413, { state: 'too-long' }) }
      try { body = JSON.parse(Buffer.concat(parts).toString('utf8')) } catch { return reply(res, 400, { state: 'bad-json' }) }
    }
    try { return reply(res, 200, await route(target, u, body)) }
    catch (e) { const error = String(e.message || e).slice(0, 300); audit({ ev: 'call-error', route: key, target, error }); return reply(res, 200, { state: error === 'extension disconnected' ? 'ext-disconnected' : 'error', error }) }
  })
  server.on('upgrade', (req, sock) => {
    const key = req.headers['sec-websocket-key']
    if (!LOOPBACK.has(req.headers.host) || req.url !== '/ext' || req.headers.origin !== ORIGIN || !key) {
      audit({ ev: 'ws-refused', origin: String(req.headers.origin || '').slice(0, 80), url: String(req.url).slice(0, 80) }); return sock.end('HTTP/1.1 403 Forbidden\r\n\r\n')
    }
    sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(key + WS_GUID).digest('base64')}\r\n\r\n`)
    attach(sock)
  })
  poller = startPoller({ dir: STATE_DIR, call, linked: () => link?.generation, audit })
  for (const [rid, r] of Object.entries(receipts)) {
    if (r.state !== 'in-flight') continue
    const ev = poller.sentEvent(r.attempt), seq = ev?.seq ?? poller.sent(r.target, { sid: r.sid, requestId: rid, state: 'unconfirmed', attempt: r.attempt, anchor: r.anchor })
    keepReceipt(rid, { state: ev?.state ?? 'unconfirmed', target: r.target, digest: r.digest, at: r.at, seq, ...(!ev && { why: 'bridge stopped during the send' }) })
  }
  server.listen(PORT, '127.0.0.1', () => audit({ ev: 'listen', port: PORT, pid: process.pid }))
  return server
}
if (import.meta.main) startBridge()
