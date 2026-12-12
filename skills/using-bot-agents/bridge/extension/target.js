// Shared by extension and bridge: the ONLY way a target id becomes a URL.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
export const SITES = {
  grok: { host: 'grok.com', idRe: UUID, path: (id) => `/bot/${id}`, singleTab: true },
  dot: { host: 'chatgpt.com', idRe: /^[A-Za-z0-9~_-]{8,200}$/, path: (id) => `/dots/${id}`, everyMs: 15_000, maxChars: 4000 },
  muse: { host: 'muse.ai', idRe: UUID, path: (id) => `/thread/${id}`, thread: true, singleTab: true, main: true, hash: '#bot-watch-background' },
  duet: { host: 'claude.ai', idRe: /^chan_[A-Za-z0-9]{24}$/, path: (id) => `/duet/${id}`, thread: true, singleTab: true, prefix: '/duet' },
}

export const siteOfTarget = (t) => { const s = String(t || '').split(':')[0]; return Object.hasOwn(SITES, s) ? s : undefined }
export const isThread = (t) => !!SITES[siteOfTarget(t)]?.thread

export function siteOfUrl(url) {
  try {
    const { host, pathname } = new URL(url)
    return Object.keys(SITES).find((s) => SITES[s].host === host && (!SITES[s].prefix || pathname === SITES[s].prefix || pathname.startsWith(`${SITES[s].prefix}/`)))
  } catch { return undefined }
}

export function targetUrl(target) {
  const [name, id, extra] = String(target || '').split(':')
  const site = SITES[siteOfTarget(name)]
  if (!site || extra !== undefined || !id) return null
  if (id === 'main' && site.main) return `https://${site.host}/`
  return site.idRe.test(id) ? `https://${site.host}${site.path(id)}` : null
}

export function showsTarget(tabUrl, target) {
  const want = targetUrl(target)
  return !!(want && tabUrl && tabUrl.split(/[?#]/)[0].replace(/\/$/, '') === want.replace(/\/$/, ''))
}
