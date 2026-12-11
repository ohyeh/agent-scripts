// Runs inside the page through chrome.scripting.executeScript, so it must stay self-contained:
// no imports, no outer variables. DOM reads only (FINDINGS.md); no site API, no React props.
// allowEmpty: the tab switched long enough ago that an empty message is real (an image-only reply),
// not a page still filling in.
export function readPage(allowEmpty = false) {
  const page = { visibility: document.visibilityState, focused: document.hasFocus(), path: location.pathname, ready: document.readyState }
  const chat = document.querySelector('[data-testid=bot-transcript-scroller], article[data-dot-message]')
  if (!chat) {
    const head = `${document.title} ${(document.querySelector('main')?.innerText || document.body?.innerText || '').slice(0, 300)}`
    if (/請稍候|Just a moment|Verify you are human|正在執行安全驗證/.test(head)) return { ...page, state: 'challenge' }
  }
  const squash = (s) => (s || '').trim().replace(/\s+/g, ' ')
  const hash = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0; return h.toString(36) }
  if (location.host === 'grok.com') {
    if (/^\/(sign-in|login)/.test(location.pathname) || document.querySelector('a[href^="/sign-in"]')) return { ...page, state: 'auth-required' }
    const log = document.querySelector('[data-testid=bot-transcript-scroller]')
    if (!log) return { ...page, state: 'loading', hint: squash(document.body?.innerText).slice(0, 600), nodes: document.querySelectorAll('*').length }
    // 運作中 can vanish seconds before the reply text appears, so the bridge settles on a NEW bot message.
    const working = !!log.querySelector('[role=status][aria-label=運作中]')
    const msgs = [...log.querySelectorAll('[data-testid=user-message], [data-bot-message-text=true]')].slice(-8)
      .map((n) => { const t = squash(n.innerText); return { who: n.matches('[data-testid=user-message]') ? 'user' : 'bot', text: t.slice(0, 2000), ...(t.length > 2000 ? { cut: true, h: hash(t) } : {}) } })
    // Right after a bot switch the message nodes exist but are still empty for a moment.
    if (!allowEmpty && msgs.some((m) => !m.text)) return { ...page, state: 'rendering', site: 'grok', working, empty: msgs.filter((m) => !m.text).length }
    // The open bot's sidebar label: the poller learns name -> UUID from it, so later switches can click.
    const row = document.querySelector('aside button[draggable=true][aria-current=page], aside button[draggable=true][aria-current=true]')
    const name = (row?.querySelector('[data-sidebar-item-label]')?.innerText || '').trim()
    return { ...page, state: 'ok', site: 'grok', working, name, msgs }
  }
  if (location.host === 'chatgpt.com') {
    if (/\/auth\//.test(location.pathname)) return { ...page, state: 'auth-required' }
    const arts = [...document.querySelectorAll('article')].filter((a) => !a.parentElement?.closest('article'))
    if (!arts.length) return { ...page, state: 'loading' }
    // The bubble check looks at the eight messages read below, not every article on the page (ledger NF4).
    const window8 = arts.slice(-8)
    const bubbles = window8.filter((a) => a.hasAttribute('data-dot-message') && !a.hasAttribute('data-message-render-skipped') && !a.querySelector('.message-bubble-content'))
    // A bot article whose bubble class is gone reads as an empty body: report it so the 60 s stuck rule speaks (ledger B3).
    if (bubbles.length) return { ...page, state: 'rendering', site: 'dot', working: null, empty: bubbles.length }
    const msgs = window8.map((a) => {
      const bot = a.hasAttribute('data-dot-message')
      const t = squash(bot ? a.querySelector('.message-bubble-content')?.innerText : a.innerText)
      return {
        who: bot ? 'bot' : 'user',
        at: a.querySelector('time')?.getAttribute('datetime') || '',
        skipped: a.hasAttribute('data-message-render-skipped'),
        text: t.slice(0, 2000),
        ...(t.length > 2000 ? { cut: true, h: hash(t) } : {}),
      }
    })
    const last = arts.at(-1)
    const status = [...(last.parentElement?.querySelectorAll('.sr-only') || [])].map((e) => squash(e.textContent)).filter(Boolean).slice(-4)
    return { ...page, state: 'ok', site: 'dot', working: null, status, msgs }
  }
  return { ...page, state: 'other-site' }
}

// Runs in Muse's page for reads and both send phases, with the same selectors and text normalization.
export async function musePage(thread, text = '', mode = 'read', options = {}) {
  const path = thread === 'main' ? '' : `/thread/${thread}`
  const open = () => location.host === 'muse.ai' && location.pathname.replace(/\/$/, '') === path
  const page = { site: 'muse', path: location.pathname, visibility: document.visibilityState, focused: document.hasFocus() }
  const log = document.querySelector('div[role=log][aria-label=聊天訊息]')
  const loading = document.querySelector('[aria-busy=true][aria-label="正在載入副聊天室"], [aria-busy=true][aria-label="正在載入聊天室"]')
  if (!open() || !log || loading) return mode === 'read' ? { ...page, state: 'loading' }
    : { state: 'not-open', detail: !open() ? 'route' : 'transcript-loading' }
  if (mode === 'count' && performance.timeOrigin < (options.since ?? 0)) return null
  const squash = (s) => (s || '').trim().replace(/\s+/g, ' ')
  const cutText = (t) => { if (t.length <= 2000) return { text: t }; let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193) >>> 0; return { text: t.slice(0, 2000), cut: true, h: h.toString(36) } }
  const working = !!log.querySelector('[data-testid=hatch-chat-typing-indicator]')
  const rows = []
  let sid
  for (const row of log.querySelectorAll(':scope > [data-message-item][data-message-id]')) {
    const role = row.getAttribute('data-message-role')
    const id = row.getAttribute('data-message-id')
    if (role !== 'user' && role !== 'assistant') continue
    const body = row.querySelector(role === 'user' ? 'p.whitespace-pre-wrap' : '.hatch-chat-groupable-bubble')
    const content = squash(body?.innerText)
    if (role === 'user') sid = /^\[w:([0-9a-z]{8}|\*)\] ⟨[A-Za-z]+⟩/.exec(content)?.[1]
    rows.push({ id, who: role === 'user' ? 'user' : 'bot', content, ...(role === 'assistant' && sid ? { sid } : {}) })
  }
  const msgs = rows.slice(-8).map(({ content, ...row }) => ({ ...row, ...cutText(content) }))
  if (mode === 'read') {
    if (!options.allowEmpty && msgs.some(m => !m.text)) return { ...page, state: 'rendering', working }
    return { ...page, state: 'ok', working, msgs }
  }
  const want = squash(text)
  const mine = rows.filter(m => m.who === 'user' && m.content === want)
  if (mode === 'count') {
    const after = rows.slice(rows.indexOf(mine.at(-1)) + 1)
    const end = after.findIndex(m => m.who === 'user')
    return { count: mine.length, reply: mine.length > 0 && (end < 0 ? after : after.slice(0, end)).some(m => !!m.content) }
  }
  const box = document.querySelector('textarea[aria-label=傳送訊息]')
  if (!box || thread === 'main') return { state: 'not-open', detail: 'composer-missing' }
  if (working || Date.now() >= options.until) return { state: 'not-open', detail: working ? 'working' : 'deadline' }
  if (box.value) return { state: 'draft' }
  const write = (value) => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(box, value)
    box.dispatchEvent(new Event('input', { bubbles: true }))
  }
  write(text)
  await new Promise(resolve => setTimeout(resolve, 50))
  if (!open() || !box.isConnected) return { state: 'moved' }
  const button = box.closest('[data-hatch-composer-input-row]')?.querySelector('button[aria-label=傳送]')
  const failure = box.value !== text ? 'edited' : !button || button.disabled ? 'no-submit'
    : Date.now() >= options.until ? 'not-open' : null
  if (failure) { write(''); return { state: failure } }
  button.click()
  return { state: 'submitted', before: mine.length, sample: msgs, via: 'textarea' }
}

// The Duet feed is virtualised. Pending rows are never part of the transcript cursor.
export async function duetPage(channel, text = '', mode = 'read', options = {}) {
  const open = () => location.host === 'claude.ai' && location.pathname.replace(/\/$/, '') === `/duet/${channel}`
  const page = { site: 'duet', path: location.pathname, visibility: document.visibilityState, focused: document.hasFocus() }
  const log = document.querySelector('[data-testid=messages-thread]')
  const feed = log?.querySelector('[role=feed]')
  const box = document.querySelector('textarea[data-cds=ChatComposerEditor][aria-label^="Message #"]')
  if (!open() || (!feed && !box)) return mode === 'read' ? { ...page, state: 'loading' }
    : { state: 'not-open', detail: !open() ? 'route' : 'transcript-loading' }
  if (mode === 'count' && performance.timeOrigin < (options.since ?? 0)) return null
  const squash = (s) => (s || '').trim().replace(/\s+/g, ' ')
  const cutText = (t) => { if (t.length <= 2000) return { text: t }; let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193) >>> 0; return { text: t.slice(0, 2000), cut: true, h: h.toString(36) } }
  const working = !!squash(document.querySelector('[data-part=wait-bubble]')?.innerText)
  const rows = []
  let sid
  for (const row of feed?.querySelectorAll(':scope > [role=article]') || []) {
    const author = row.getAttribute('aria-label')
    if (author !== 'You' && author !== 'Claude') continue
    const who = author === 'You' ? 'user' : 'bot'
    const body = row.querySelector(`[data-side=${who === 'user' ? 'user' : 'agent'}]`)
    const item = body?.closest('[data-row-id]') || row.querySelector('[data-row-id]')
    const id = item?.getAttribute('data-row-id')
    if (!id?.startsWith('cmsg_') && !id?.startsWith('pending:')) continue
    const copy = (body?.querySelector('[data-part=short-words]') || body || row).cloneNode(true)
    copy.querySelectorAll('[aria-label^="Replying to:"], [data-testid=messages-thread-quote-words]').forEach(n => n.remove())
    const content = squash(copy.textContent).replace(/^(?:(?:(?:Today|Yesterday|[A-Z][a-z]{2},? [A-Z][a-z]{2} \d{1,2}(?:, \d{4})?(?: at)?)\s+)?\d{1,2}:\d{2}\s*[AP]M\s*)+|\s+\d{1,2}:\d{2}\s*[AP]M$/g, '')
    if (who === 'user') sid = id.startsWith('cmsg_') ? /^\[w:([0-9a-z]{8}|\*)\] ⟨[A-Za-z]+⟩/.exec(content)?.[1] : undefined
    rows.push({ id, who, content, ...(who === 'bot' && sid ? { sid } : {}) })
  }
  const want = squash(text)
  if (mode === 'count') {
    const mine = rows.filter(m => m.who === 'user' && m.content === want)
    return { id: mine.findLast(m => m.id.startsWith('cmsg_') && !options.before.includes(m.id) && (!options.id || m.id === options.id))?.id }
  }
  const msgs = rows.filter(m => m.id.startsWith('cmsg_')).slice(-8).map(({ content, ...row }) => ({ ...row, ...cutText(content) }))
  if (mode === 'read') return { ...page, state: 'ok', working, msgs }
  if (!box || working || Date.now() >= options.until) return { state: 'not-open', detail: 'composer-not-ready' }
  if (box.value) return { state: 'draft' }
  const write = (value) => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(box, value)
    box.dispatchEvent(new Event('input', { bubbles: true }))
  }
  write(text)
  await new Promise(resolve => setTimeout(resolve, 50))
  if (!open() || !box.isConnected) return { state: 'moved' }
  if (box.value !== text) return { state: 'edited' }
  if (Date.now() >= options.until) { write(''); return { state: 'not-open', detail: 'deadline' } }
  box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }))
  return { state: 'submitted', before: rows.map(m => m.id), sample: msgs, via: 'textarea-enter' }
}

// The dot send, in the page. Same contract as submitText: checks and paste in one synchronous run,
// re-checks and submit in another, and the caller confirms one more user message afterwards.
// `dotId` is the target's id after "dot:"; the page is chatgpt.com/dots/<dotId>.
export async function submitDot(dotId, text, strict, until) {
  // The dot renders Markdown: `code`, **bold**, # headings lose their marks on the page, so both sides drop them.
  const norm = (s) => (s || '').replace(/[`*_~#>]/g, '').replace(/\s+/g, ' ').trim()
  const want = norm(text)
  const open = () => location.host === 'chatgpt.com' && location.pathname.replace(/\/$/, '').endsWith(`/dots/${dotId}`)
  // The dot composer is ChatGPT's chat box: a contenteditable with role=textbox, or the placeholder form.
  const box = () => document.querySelector('#prompt-textarea, div[contenteditable=true][data-virtualkeyboard=true], div[contenteditable=true][role=textbox], div[contenteditable=true]')
  // A dot user message is an article that is not the bot's, inside the dot's own transcript.
  // The bubble reads like "你 <text> 已讀 13:47"; match on the body, not the whole bubble.
  const mine = () => [...document.querySelectorAll('article')]
    .filter((a) => !a.parentElement?.closest('article') && !a.hasAttribute('data-dot-message') && !a.hasAttribute('data-message-render-skipped'))
    .filter((a) => norm(a.innerText).includes(want)).length
  // A pasted URL becomes an autolink whose globe icon is contenteditable=false; that icon is text, not a chip.
  const attachment = (c) => c.querySelector('img, [contenteditable=false]:not([data-inline-url-icon]):not([data-inline-url-icon] *)')
  // Empty the composer: a leftover draft or a failed paste of ours must not block this or the next send.
  const clear = (el) => { if (!el) return; el.focus(); document.execCommand('selectAll'); document.execCommand('delete') }
  let c = box()
  if (!c || !open() || Date.now() >= until) return { state: 'not-open' }
  // After a goto the transcript is still loading; `strict` waits for the article list to exist so the
  // pre-click baseline is real. Later, a loading page is no usable sample, not a refusal.
  if (strict && !document.querySelector('article')) return { state: 'not-open' }
  if (c.textContent || norm(c.innerText) || attachment(c)) clear(c)
  if (c.textContent || norm(c.innerText) || attachment(c)) return { state: 'draft' }
  c.focus()
  const dt = new DataTransfer()
  dt.setData('text/plain', text)
  c.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }))
  let via = 'paste'
  if (!norm(c.innerText)) { via = 'insertText'; c.focus(); document.execCommand('insertText', false, text) }
  if (norm(c.innerText) !== want) { clear(c); return { state: 'not-pasted', via } }
  const pasted = c
  const pastedText = c.innerText
  await new Promise((r) => setTimeout(r, 50))
  c = box()
  if (!open()) return { state: 'moved' }
  // The page reflows a pasted URL into a link a moment later; compare the text, not its line breaks.
  if (c !== pasted || norm(c.innerText) !== norm(pastedText) || attachment(c)) { clear(box()); return { state: 'edited' } }
  const before = mine()
  const form = c.closest('form')
  const btn = form?.querySelector('button[type=submit]') || document.querySelector('button[data-testid=send-button], button[aria-label=傳送], button[aria-label=Send]')
  if (!btn || btn.disabled) { clear(c); return { state: 'no-submit', via } }
  if (Date.now() >= until) { clear(c); return { state: 'not-open' } }
  btn.click()
  // One click only: a second one after a lost result would double-send.
  return { state: 'submitted', via, before }
}

// Count user messages with this exact text on the dot page; the caller compares it to `before`.
export function countDotMine(dotId, text, { since = 0 } = {}) {
  // The dot renders Markdown: `code`, **bold**, # headings lose their marks on the page, so both sides drop them.
  const norm = (s) => (s || '').replace(/[`*_~#>]/g, '').replace(/\s+/g, ' ').trim()
  const want = norm(text)
  if (location.host !== 'chatgpt.com' || !location.pathname.replace(/\/$/, '').endsWith(`/dots/${dotId}`)) return null
  if (performance.timeOrigin < since) return null
  const articles = [...document.querySelectorAll('article')].filter((a) => !a.parentElement?.closest('article'))
  const matches = articles.filter((a) => !a.hasAttribute('data-dot-message') && !a.hasAttribute('data-message-render-skipped') && norm(a.innerText).includes(want))
  const last = matches.at(-1)
  return {
    count: matches.length,
    timestamped: !!last?.querySelector('time[datetime]')?.getAttribute('datetime'),
    reply: !!last && articles.slice(articles.indexOf(last) + 1).some((a) => a.hasAttribute('data-dot-message') && !a.hasAttribute('data-message-render-skipped')),
  }
}

// grok sidebar: the bot list is the container three levels above the 主機器人 row (chats sit in another
// container, and some bots have no avatar icon, so the container is the only reliable split).
// With expand=true it clicks the first 顯示更多 after the bot list, like the owner would.
export function listBots(expand) {
  const aside = document.querySelector('aside')
  const anchor = aside?.querySelector('[aria-label=主機器人]')?.closest('button[draggable=true]')
  if (!anchor) return { state: 'no-bot-list' }
  const box = anchor.parentElement.parentElement.parentElement
  const after = (a, b) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)
  const more = [...aside.querySelectorAll('button')].find((b) => b.innerText.trim() === '顯示更多' && after(anchor, b))
  const firstChat = [...aside.querySelectorAll('button[draggable=true]')].find((b) => !box.contains(b) && after(anchor, b))
  // The bots' 顯示更多 comes before the first chat row; once the bots are expanded it is gone.
  const moreIsBots = !!more && (!firstChat || after(more, firstChat))
  if (expand && moreIsBots) { more.click(); return { state: 'expanding' } }
  const rows = [...box.querySelectorAll('button[draggable=true]')].map((b) => ({
    name: (b.querySelector('[data-sidebar-item-label]')?.innerText || '').trim(),
    main: !!b.querySelector('[aria-label=主機器人]'),
    pinned: !!b.querySelector('[aria-label=已釘選]'),
    working: !!b.querySelector('[aria-label=工作中]'),
    current: b.getAttribute('aria-current') === 'true' || b.getAttribute('aria-current') === 'page',
  }))
  return { state: 'ok', rows, more: moreIsBots }
}

// Click the bot row whose label is exactly `name` (a normal click on the row, as the owner would).
export function clickBot(name) {
  const aside = document.querySelector('aside')
  const anchor = aside?.querySelector('[aria-label=主機器人]')?.closest('button[draggable=true]')
  if (!anchor) return { state: 'no-bot-list' }
  const box = anchor.parentElement.parentElement.parentElement
  const row = [...box.querySelectorAll('button[draggable=true]')].find((b) => (b.querySelector('[data-sidebar-item-label]')?.innerText || '').trim() === name)
  if (!row) return { state: 'no-row' }
  row.click()
  return { state: 'clicked' }
}

// The send, in the page. Checks and paste are one synchronous run,
// re-checks and submit another. `uuid` names the bot that
// must be open; `before` counts user messages with this exact text, so the caller can confirm one more.
export async function submitText(uuid, text, strict, until) {
  const norm = (s) => (s || '').replace(/\s+/g, ' ').trim()
  const want = norm(text)
  const open = () => location.host === 'grok.com' && location.pathname.replace(/\/$/, '') === `/bot/${uuid}`
  const box = () => document.querySelector('div[contenteditable=true]')
  const mine = () => [...document.querySelectorAll('[data-testid=user-message]')].filter((n) => norm(n.innerText) === want).length
  const attachment = (c) => c.querySelector('img, [contenteditable=false]')
  // Empty the composer: a leftover draft or a failed paste of ours must not block this or the next send.
  const clear = (el) => { if (!el) return; el.focus(); document.execCommand('selectAll'); document.execCommand('delete') }
  let c = box()
  if (!c || !open() || Date.now() >= until) return { state: 'not-open' }
  // Right after a goto the transcript is still loading, so the pre-click sample would be null. For the first
  // 6 s (strict) wait for the readiness readPage uses (scroller present, no message of the last 8 still
  // empty); sw.js retries 'not-open' with nothing pasted. After that a loading page is no usable sample, not
  // a refusal: the send goes ahead and the sample below is null (L2-R5-01).
  if (strict) {
    const transcript = document.querySelector('[data-testid=bot-transcript-scroller]')
    if (!transcript) return { state: 'not-open' }
    if ([...transcript.querySelectorAll('[data-testid=user-message], [data-bot-message-text=true]')].slice(-8).some((n) => !(n.innerText || '').trim())) return { state: 'not-open' }
  }
  if (c.textContent || norm(c.innerText) || attachment(c)) clear(c)
  if (c.textContent || norm(c.innerText) || attachment(c)) return { state: 'draft' }
  c.focus()
  const dt = new DataTransfer()
  dt.setData('text/plain', text)
  c.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }))
  let via = 'paste'
  if (!norm(c.innerText)) { via = 'insertText'; c.focus(); document.execCommand('insertText', false, text) }
  if (norm(c.innerText) !== want) { clear(c); return { state: 'not-pasted', via } }
  const pasted = c
  const pastedText = c.innerText
  await new Promise((r) => setTimeout(r, 50))
  c = box()
  if (!open()) return { state: 'moved' }
  if (c !== pasted || c.innerText !== pastedText || attachment(c)) { clear(box()); return { state: 'edited' } }
  const before = mine()
  const form = c.closest('form')
  const btn = form?.querySelector('button[type=submit]') || document.querySelector('button[aria-label=傳送], button[aria-label=Send]')
  if (!btn || btn.disabled) { clear(c); return { state: 'no-submit', via } }
  // The transcript as it stands before the click is the baseline the poller starts from, so a send that
  // follows it cannot hide a reply that is already on the page (L2-R5-01). Same shape as readPage; the
  // readiness check above means this normally is a real sample (empty bot: []). If the page changed since,
  // send without one rather than stopping after the paste.
  const sample = (() => {
    const log = document.querySelector('[data-testid=bot-transcript-scroller]')
    if (!log) return null
    const sq = (s) => (s || '').trim().replace(/\s+/g, ' ')
    const hs = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0; return h.toString(36) }
    const msgs = [...log.querySelectorAll('[data-testid=user-message], [data-bot-message-text=true]')].slice(-8)
      .map((n) => { const t = sq(n.innerText); return { who: n.matches('[data-testid=user-message]') ? 'user' : 'bot', text: t.slice(0, 2000), ...(t.length > 2000 ? { cut: true, h: hs(t) } : {}) } })
    return msgs.some((m) => !m.text) ? null : msgs
  })()
  if (Date.now() >= until) { clear(c); return { state: 'not-open' } }
  btn.click()
  return { state: 'submitted', before, via, ...(sample ? { sample } : {}) }
}

/** How many user messages hold exactly this text while `uuid` is open; null when another page is open. */
export function countMine(uuid, text, { since = 0 } = {}) {
  const norm = (s) => (s || '').replace(/\s+/g, ' ').trim()
  if (location.pathname.replace(/\/$/, '') !== `/bot/${uuid}`) return null
  if (performance.timeOrigin < since || location.host !== 'grok.com') return null
  const log = document.querySelector('[data-testid=bot-transcript-scroller]')
  const turns = [...(log?.querySelectorAll('[data-testid=user-message], [data-bot-message-text=true]') || [])]
  const matches = turns.filter((n) => n.matches('[data-testid=user-message]') && norm(n.innerText) === norm(text))
  const last = matches.at(-1)
  return {
    count: matches.length,
    reply: !!last && (!!log.querySelector('[role=status][aria-label=運作中]') || turns.slice(turns.indexOf(last) + 1).some((n) => n.matches('[data-bot-message-text=true]'))),
  }
}
