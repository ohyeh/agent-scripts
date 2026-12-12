// The status page: asks the service worker, which asks the bridge over its one socket. Every value is page text
// from the sites or the bridge, so it goes in through textContent only, never as HTML.
const $ = (id) => document.getElementById(id)
const td = (text, cls = '') => { const c = document.createElement('td'); c.textContent = text ?? ''; if (cls) c.className = cls; return c }
const row = (...cells) => { const r = document.createElement('tr'); r.append(...cells); return r }
const ago = (ms) => (ms < 60_000 ? `${Math.round(ms / 1000)} 秒前` : ms < 3600_000 ? `${Math.round(ms / 60_000)} 分前` : `${Math.round(ms / 3600_000)} 小時前`)
const short = (t) => (t.startsWith('dot:') ? 'dot' : t.slice(5, 13))

function owners(o = {}) {
  const now = Date.now()
  return Object.entries(o).map(([k, exp]) => (exp ? `${k}（${Math.max(0, Math.round((exp - now) / 60_000))} 分）` : k)).join('、')
}

async function refresh() {
  const m = await chrome.runtime.sendMessage({ q: 'status' }).catch((e) => ({ ok: false, error: String(e) }))
  const h = $('health')
  if (!m?.ok) { h.textContent = `bridge 沒有回應：${m?.error || '未知'}`; h.className = 'warn'; return }
  const s = m.result
  h.className = s.health.ext === 'connected' && s.watches.every(w => w.status === 'ok') ? 'ok' : 'warn'
  h.textContent = `bridge pid ${s.health.pid} · extension ${s.health.ext} · 第 ${s.health.generation} 次連線${s.sending ? ` · 正在送訊息給 ${short(s.sending)}` : ''}`
  $('watches').replaceChildren(...(s.watches.length ? s.watches.map((w) => row(
    td(`${w.name || short(w.target)}${w.current ? '（分頁在這）' : ''}`),
    td((w.status === 'ok' ? w.awaiting ? '等回覆中' : '待命' : w.status || '未核對') + (w.lastOkAt ? ` · ${Math.floor((Date.now() - w.lastOkAt) / 1000)} 秒前讀取` : ''), w.status === 'ok' ? '' : 'warn'),
    td(owners(w.owners), 'mono'),
  )) : [row(td('沒有 bot 在聽：送訊息、側欄顯示工作中，或 bawctl watch 才會加進來'))]))
  const now = Date.now()
  $('events').replaceChildren(...[...s.events].reverse().map((e) => row(
    td(String(e.seq), 'mono'),
    td(ago(now - Date.parse(e.at)), 'mono'),
    td(e.kind === 'status' ? `status ${e.status}` : e.kind),
    td(e.name || short(e.target || '')),
    td((e.text || e.why || '').slice(0, 400), 'text'),
  )))
}

refresh()
setInterval(() => document.hidden || refresh(), 3000) // a hidden status page asks nothing
