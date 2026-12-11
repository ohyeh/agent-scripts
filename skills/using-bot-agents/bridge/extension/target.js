// Shared by the extension and the bridge: the ONLY way a target id becomes a URL. The socket carries
// target ids, never URLs or code, so a bad local caller cannot point the extension at another site.
// SITES is the one table of per-site facts: a new site is one row here plus one page function in read.js.
//   thread: id-keyed chat page, slow to load, read by rotation, an empty first read is a legal baseline.
//   everyMs: read cadence (default: every poller tick). prefix: a route that tells the site from the rest of its host.
//   singleTab: the site closes a second tab of the same thread within ~0.5 s, so a send first closes the READ tab.
//   main: `<site>:main` is the site's home page. hash: marks a tab opened in the background.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
export const SITES = {
  grok: { host: 'grok.com', idRe: UUID, path: (id) => `/bot/${id}`, singleTab: true },
  dot: { host: 'chatgpt.com', idRe: /^[A-Za-z0-9~_-]{8,200}$/, path: (id) => `/dots/${id}`, everyMs: 15_000 },
  muse: { host: 'muse.ai', idRe: UUID, path: (id) => `/thread/${id}`, thread: true, singleTab: true, main: true, hash: '#bot-watch-background' },
  duet: { host: 'claude.ai', idRe: /^chan_[A-Za-z0-9]{24}$/, path: (id) => `/duet/${id}`, thread: true, singleTab: true, prefix: '/duet' },
}

/** The site name of a target id (`muse:<id>` -> `muse`), or undefined. */
export const siteOfTarget = (target) => {
  const site = String(target || '').split(':')[0]
  return Object.hasOwn(SITES, site) ? site : undefined
}

export const isThread = (target) => !!SITES[siteOfTarget(target)]?.thread

/** The site a tab URL belongs to, or undefined. */
export function siteOfUrl(url) {
  try {
    const { host, pathname } = new URL(url)
    return Object.keys(SITES).find((s) => SITES[s].host === host &&
      (!SITES[s].prefix || pathname === SITES[s].prefix || pathname.startsWith(`${SITES[s].prefix}/`)))
  } catch { return undefined }
}

/** Map supported target IDs to their fixed site and route. */
export function targetUrl(target) {
  const [name, id, extra] = String(target || '').split(':')
  const site = SITES[siteOfTarget(name)]
  if (!site || extra !== undefined || !id) return null
  if (id === 'main' && site.main) return `https://${site.host}/`
  return site.idRe.test(id) ? `https://${site.host}${site.path(id)}` : null
}

/** True when a tab URL shows that target page (query and hash ignored). */
export function showsTarget(tabUrl, target) {
  const want = targetUrl(target)
  if (!want || !tabUrl) return false
  const u = tabUrl.split(/[?#]/)[0]
  return u.replace(/\/$/, '') === want.replace(/\/$/, '')
}
