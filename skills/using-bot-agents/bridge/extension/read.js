// Self-contained DOM functions run via chrome.scripting.executeScript (no outer scope).

export async function pageOp(site, id, mode = 'read', text = '', opts = {}) {
  const page = { site, path: location.pathname, visibility: document.visibilityState, focused: document.hasFocus(), ready: document.readyState }
  const sq = (s) => (s || '').trim().replace(/\s+/g, ' ')
  const hash = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0; return h.toString(36) }
  const cut = (t) => t.length <= 2000 ? { text: t } : { text: t.slice(0, 2000), cut: true, h: hash(t) }
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
  const clearCe = (el) => { if (!el) return; el.focus(); document.execCommand('selectAll'); document.execCommand('delete') }
  const setTa = (el, v) => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })) }
  const pasteSubmit = async (boxFn, normFn, attFn, onRouteFn, btnFn, beforeFn, sampleFn) => {
    let c = boxFn()
    if (!c || Date.now() >= opts.until) return { state: 'not-open' }
    if (c.textContent || normFn(c.innerText) || attFn(c)) clearCe(c)
    if (c.textContent || normFn(c.innerText) || attFn(c)) return { state: 'draft' }
    c.focus()
    const dt = new DataTransfer(); dt.setData('text/plain', text)
    c.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }))
    let via = 'paste'
    if (!normFn(c.innerText)) { via = 'insertText'; c.focus(); document.execCommand('insertText', false, text) }
    if (normFn(c.innerText) !== normFn(text)) { clearCe(c); return { state: 'not-pasted', via } }
    const pasted = c, pastedText = c.innerText
    await sleep(50)
    c = boxFn()
    if (!onRouteFn()) return { state: 'moved' }
    if (c !== pasted || normFn(c.innerText) !== normFn(pastedText) || attFn(c)) { clearCe(boxFn()); return { state: 'edited' } }
    const before = beforeFn(), btn = btnFn(c)
    if (!btn || btn.disabled) { clearCe(c); return { state: 'no-submit', via } }
    const sample = sampleFn?.()
    if (Date.now() >= opts.until) { clearCe(c); return { state: 'not-open' } }
    btn.click()
    return { state: 'submitted', before, via, ...(sample ? { sample } : {}) }
  }

  if (site === 'grok' || site === 'dot') {
    if (!document.querySelector(site === 'grok' ? '[data-testid=bot-transcript-scroller]' : 'article[data-dot-message], article')) {
      const head = `${document.title} ${(document.querySelector('main')?.innerText || document.body?.innerText || '').slice(0, 300)}`
      if (/請稍候|Just a moment|Verify you are human|正在執行安全驗證/.test(head)) return { ...page, state: 'challenge' }
    }
    if (site === 'grok' && (/^\/(sign-in|login)/.test(location.pathname) || document.querySelector('a[href^="/sign-in"]'))) return { ...page, state: 'auth-required' }
    if (site === 'dot' && /\/auth\//.test(location.pathname)) return { ...page, state: 'auth-required' }
  }
  if (mode === 'count' && performance.timeOrigin < (opts.since ?? 0)) return null
  const onRoute = () => site === 'grok' ? location.host === 'grok.com' && location.pathname.replace(/\/$/, '') === `/bot/${id}`
    : site === 'dot' ? location.host === 'chatgpt.com' && location.pathname.replace(/\/$/, '').endsWith(`/dots/${id}`)
    : site === 'muse' ? location.host === 'muse.ai' && location.pathname.replace(/\/$/, '') === (id === 'main' ? '' : `/thread/${id}`)
    : location.host === 'claude.ai' && location.pathname.replace(/\/$/, '') === `/duet/${id}`

  if (site === 'grok') {
    const log = document.querySelector('[data-testid=bot-transcript-scroller]')
    const readMsgs = () => [...(log?.querySelectorAll('[data-testid=user-message], [data-bot-message-text=true]') || [])].slice(-8)
      .map((n) => ({ who: n.matches('[data-testid=user-message]') ? 'user' : 'bot', ...cut(sq(n.innerText)) }))
    if (mode === 'read') {
      if (!log) return { ...page, state: 'loading', hint: sq(document.body?.innerText).slice(0, 600), nodes: document.querySelectorAll('*').length }
      const working = !!log.querySelector('[role=status][aria-label=運作中]'), msgs = readMsgs()
      if ((!opts.allowEmpty && msgs.some((m) => !m.text)) || (msgs.length > 0 && msgs.every((m) => !m.text)) || msgs.some((m) => m.who === 'user' && !m.text)) {
        return { ...page, state: 'rendering', working, empty: msgs.filter((m) => !m.text).length }
      }
      const row = document.querySelector('aside button[draggable=true][aria-current=page], aside button[draggable=true][aria-current=true]')
      return { ...page, state: 'ok', working, name: (row?.querySelector('[data-sidebar-item-label]')?.innerText || '').trim(), msgs }
    }
    if (!onRoute()) return mode === 'count' ? null : { state: 'not-open' }
    const want = sq(text)
    const mineNodes = () => [...document.querySelectorAll('[data-testid=user-message]')].filter((n) => sq(n.innerText) === want)
    if (mode === 'count') {
      const turns = [...(log?.querySelectorAll('[data-testid=user-message], [data-bot-message-text=true]') || [])]
      const matches = turns.filter((n) => n.matches('[data-testid=user-message]') && sq(n.innerText) === want), last = matches.at(-1)
      return { count: matches.length, reply: !!last && (!!log?.querySelector('[role=status][aria-label=運作中]') || turns.slice(turns.indexOf(last) + 1).some((n) => n.matches('[data-bot-message-text=true]'))) }
    }
    if (opts.strict && (!log || readMsgs().some((m) => !m.text))) return { state: 'not-open' }
    return pasteSubmit(() => document.querySelector('div[contenteditable=true]'), sq, (c) => c.querySelector('img, [contenteditable=false]'), onRoute,
      (c) => c.closest('form')?.querySelector('button[type=submit]') || document.querySelector('button[aria-label=傳送], button[aria-label=Send]'),
      () => mineNodes().length, () => { const m = log && readMsgs(); return m && !m.some((x) => !x.text) ? m : null })
  }

  if (site === 'dot') {
    const normDot = (s) => sq((s || '').replace(/[`*_~#>]/g, ''))
    const arts = [...document.querySelectorAll('article')].filter((a) => !a.parentElement?.closest('article'))
    const stripUser = (s) => sq(s).replace(/^你\s+/, '').replace(/(?:\s*(?:\d+\s*則回覆|查看回覆|已讀(?:\s*\d{1,2}:\d{2})?))+$/g, '').trim()
    if (mode === 'read') {
      if (!arts.length) return { ...page, state: 'loading' }
      const w8 = arts.slice(-8)
      if (w8.some((a) => a.hasAttribute('data-message-render-skipped') || (a.hasAttribute('data-dot-message') && !a.querySelector('.message-bubble-content')))) {
        return { ...page, state: 'rendering', working: null }
      }
      const msgs = w8.map((a) => {
        const bot = a.hasAttribute('data-dot-message'), who = bot ? 'bot' : 'user', at = a.querySelector('time')?.getAttribute('datetime') || ''
        return { ...(at ? { id: `${who}:${at}` } : {}), who, at, ...cut(bot ? sq(a.querySelector('.message-bubble-content')?.innerText) : stripUser(a.innerText)) }
      })
      if (msgs.some((m) => m.who === 'user' && !m.text) || (msgs.length > 0 && msgs.every((m) => !m.text))) return { ...page, state: 'rendering', working: null }
      const status = [...(arts.at(-1).parentElement?.querySelectorAll('.sr-only') || [])].map((e) => sq(e.textContent)).filter(Boolean).slice(-4)
      return { ...page, state: 'ok', working: null, status, msgs }
    }
    if (!onRoute()) return mode === 'count' ? null : { state: 'not-open' }
    const want = normDot(text)
    const userMatches = () => arts.filter((a) => !a.hasAttribute('data-dot-message') && !a.hasAttribute('data-message-render-skipped') && normDot(a.innerText).includes(want))
    if (mode === 'count') {
      const matches = userMatches(), last = matches.at(-1)
      return { count: matches.length, timestamped: !!last?.querySelector('time[datetime]')?.getAttribute('datetime'),
        reply: !!last && arts.slice(arts.indexOf(last) + 1).some((a) => a.hasAttribute('data-dot-message') && !a.hasAttribute('data-message-render-skipped')) }
    }
    if (opts.strict && !arts.length) return { state: 'not-open' }
    return pasteSubmit(() => document.querySelector('#prompt-textarea, div[contenteditable=true][data-virtualkeyboard=true], div[contenteditable=true][role=textbox], div[contenteditable=true]'),
      normDot, (c) => c.querySelector('img, [contenteditable=false]:not([data-inline-url-icon]):not([data-inline-url-icon] *)'), onRoute,
      (c) => c.closest('form')?.querySelector('button[type=submit]') || document.querySelector('button[data-testid=send-button], button[aria-label=傳送], button[aria-label=Send]'),
      () => userMatches().length)
  }

  if (site === 'muse') {
    const log = document.querySelector('div[role=log][aria-label=聊天訊息]')
    const loading = document.querySelector('[aria-busy=true][aria-label="正在載入副聊天室"], [aria-busy=true][aria-label="正在載入聊天室"]')
    if (!onRoute() || !log || loading) return mode === 'read' ? { ...page, state: 'loading' } : { state: 'not-open', detail: !onRoute() ? 'route' : 'transcript-loading' }
    const working = !!log.querySelector('[data-testid=hatch-chat-typing-indicator]'), rows = []
    let sid
    for (const row of log.querySelectorAll(':scope > [data-message-item][data-message-id]')) {
      const role = row.getAttribute('data-message-role'), rid = row.getAttribute('data-message-id')
      if (role !== 'user' && role !== 'assistant') continue
      const content = sq(row.querySelector(role === 'user' ? 'p.whitespace-pre-wrap' : '.hatch-chat-groupable-bubble')?.innerText)
      if (role === 'user') sid = /^\[w:([0-9a-z]{8}|\*)\] ⟨[A-Za-z]+⟩/.exec(content)?.[1]
      rows.push({ id: rid, who: role === 'user' ? 'user' : 'bot', content, ...(role === 'assistant' && sid ? { sid } : {}) })
    }
    const msgs = rows.slice(-8).map(({ content, ...r }) => ({ ...r, ...cut(content) }))
    if (mode === 'read') {
      if ((!opts.allowEmpty && msgs.some((m) => !m.text)) || (msgs.length > 0 && msgs.every((m) => !m.text)) || msgs.some((m) => m.who === 'user' && !m.text)) return { ...page, state: 'rendering', working }
      return { ...page, state: 'ok', working, msgs }
    }
    const mine = rows.filter((m) => m.who === 'user' && m.content === sq(text))
    if (mode === 'count') {
      const after = rows.slice(rows.indexOf(mine.at(-1)) + 1), end = after.findIndex((m) => m.who === 'user')
      return { count: mine.length, reply: mine.length > 0 && (end < 0 ? after : after.slice(0, end)).some((m) => !!m.content) }
    }
    const box = document.querySelector('textarea[aria-label=傳送訊息]')
    if (!box || id === 'main' || working || Date.now() >= opts.until) return { state: 'not-open', detail: !box || id === 'main' ? 'composer-missing' : working ? 'working' : 'deadline' }
    if (box.value) return { state: 'draft' }
    setTa(box, text); await sleep(50)
    if (!onRoute() || !box.isConnected) return { state: 'moved' }
    const button = box.closest('[data-hatch-composer-input-row]')?.querySelector('button[aria-label=傳送]')
    const fail = box.value !== text ? 'edited' : !button || button.disabled ? 'no-submit' : Date.now() >= opts.until ? 'not-open' : null
    if (fail) { setTa(box, ''); return { state: fail } }
    button.click()
    return { state: 'submitted', before: mine.length, sample: msgs, via: 'textarea' }
  }

  const feed = document.querySelector('[data-testid=messages-thread] [role=feed]'), box = document.querySelector('textarea[data-cds=ChatComposerEditor][aria-label^="Message #"]')
  if (!onRoute() || (!feed && !box)) return mode === 'read' ? { ...page, state: 'loading' } : { state: 'not-open', detail: !onRoute() ? 'route' : 'transcript-loading' }
  const working = !!sq(document.querySelector('[data-part=wait-bubble]')?.innerText), rows = []
  let sid
  for (const row of feed?.querySelectorAll(':scope > [role=article]') || []) {
    const author = row.getAttribute('aria-label')
    if (author !== 'You' && author !== 'Claude') continue
    const who = author === 'You' ? 'user' : 'bot', body = row.querySelector(`[data-side=${who === 'user' ? 'user' : 'agent'}]`)
    const rid = (body?.closest('[data-row-id]') || row.querySelector('[data-row-id]'))?.getAttribute('data-row-id')
    if (!rid?.startsWith('cmsg_') && !rid?.startsWith('pending:')) continue
    const copy = (body?.querySelector('[data-part=short-words]') || body || row).cloneNode(true)
    copy.querySelectorAll('[aria-label^="Replying to:"], [data-testid=messages-thread-quote-words]').forEach((n) => n.remove())
    const content = sq(copy.textContent).replace(/^(?:(?:(?:Today|Yesterday|[A-Z][a-z]{2},? [A-Z][a-z]{2} \d{1,2}(?:, \d{4})?(?: at)?)\s+)?\d{1,2}:\d{2}\s*[AP]M\s*)+|\s+\d{1,2}:\d{2}\s*[AP]M$/g, '')
    if (who === 'user') sid = rid.startsWith('cmsg_') ? /^\[w:([0-9a-z]{8}|\*)\] ⟨[A-Za-z]+⟩/.exec(content)?.[1] : undefined
    rows.push({ id: rid, who, content, ...(who === 'bot' && sid ? { sid } : {}) })
  }
  if (mode === 'count') {
    const mine = rows.filter((m) => m.who === 'user' && m.content === sq(text))
    return { id: mine.findLast((m) => m.id.startsWith('cmsg_') && !opts.before.includes(m.id) && (!opts.id || m.id === opts.id))?.id }
  }
  const msgs = rows.filter((m) => m.id.startsWith('cmsg_')).slice(-8).map(({ content, ...r }) => ({ ...r, ...cut(content) }))
  if (mode === 'read') return { ...page, state: 'ok', working, msgs }
  if (!box || working || Date.now() >= opts.until) return { state: 'not-open', detail: 'composer-not-ready' }
  if (box.value) return { state: 'draft' }
  setTa(box, text); await sleep(50)
  if (!onRoute() || !box.isConnected) return { state: 'moved' }
  if (box.value !== text) return { state: 'edited' }
  if (Date.now() >= opts.until) { setTa(box, ''); return { state: 'not-open', detail: 'deadline' } }
  box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }))
  return { state: 'submitted', before: rows.map((m) => m.id), sample: msgs, via: 'textarea-enter' }
}

export function sidebarOp(mode, arg) {
  const aside = document.querySelector('aside'), anchor = aside?.querySelector('[aria-label=主機器人]')?.closest('button[draggable=true]')
  if (!anchor) return { state: 'no-bot-list' }
  const box = anchor.parentElement.parentElement.parentElement
  if (mode === 'click') {
    const row = [...box.querySelectorAll('button[draggable=true]')].find((b) => (b.querySelector('[data-sidebar-item-label]')?.innerText || '').trim() === arg)
    return row ? (row.click(), { state: 'clicked' }) : { state: 'no-row' }
  }
  const after = (a, b) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)
  const more = [...aside.querySelectorAll('button')].find((b) => b.innerText.trim() === '顯示更多' && after(anchor, b))
  const firstChat = [...aside.querySelectorAll('button[draggable=true]')].find((b) => !box.contains(b) && after(anchor, b))
  const moreIsBots = !!more && (!firstChat || after(more, firstChat))
  if (arg && moreIsBots) { more.click(); return { state: 'expanding' } }
  const rows = [...box.querySelectorAll('button[draggable=true]')].map((b) => ({
    name: (b.querySelector('[data-sidebar-item-label]')?.innerText || '').trim(), main: !!b.querySelector('[aria-label=主機器人]'),
    pinned: !!b.querySelector('[aria-label=已釘選]'), working: !!b.querySelector('[aria-label=工作中]'),
    current: b.getAttribute('aria-current') === 'true' || b.getAttribute('aria-current') === 'page',
  }))
  return { state: 'ok', rows, more: moreIsBots }
}
