// The executable open/reuse/close entry codex-cu's Quickstart step 3 calls (dot, 2026-12-10).
//
// Rules live in tab-claim.mjs; this file makes them run against the REAL CUA surface. The shapes
// are the ones the engine documents, not a convenient fiction (dot, 2026-12-10 r2):
//
//   cua.getState()                      → { apps, browsers: [{ id, name, metadata }] }
//   cua.listTabs({ browser })           → [{ id, url }] for that browser
//   cua.createBrowserTab(browserId, url, { sessionName }) → tab handle (.id, async .url(), .close())
//   tab.close()                          → closes that tab (never close by id through the browser)
//
// A tab handle is held by the caller for the life of the run; it is the only thing `closeManaged`
// will close. `registry` is NOT reconstructed from device state — it is the handles this run
// created, passed in memory.
//
// Shapes:
//   openManaged  → { state: 'reused'|'opened'|'unknown'|'refused', tab?, tabId?, browserId?,
//                    url? (seen, never assumed), urlVerified?, reason?, lateClose? (timeoutMs hit) }
//   closeManaged → { state: 'closed'|'already-gone'|'unknown'|'refused', proof?, intact?, reason? }
import { pickOwn, closeProof, userTabsIntact } from './tab-claim.mjs'

/** Default matcher: does `tabUrl` show `url`? The query is part of the target; only the hash is
 *  not, and a trailing slash is normalised. (dot, 2026-12-10: a different query is a different
 *  page, so a tab on `?q=1` must not be reused for `?q=2` — the real run proved the hash-only
 *  strip reused it.) */
const shows = (tabUrl, url) => {
  if (!tabUrl || !url) return false
  // Only the pathname's trailing slash is normalised; the query string is compared whole
  // (dot r22 v2: `?q=1/` is not `?q=1`).
  const norm = (u) => {
    try {
      const p = new URL(String(u))
      return `${p.origin}${p.pathname.replace(/\/$/, '')}${p.search}`
    } catch {
      return String(u).split('#')[0]
    }
  }
  return norm(tabUrl) === norm(url)
}

/** A handle's url is an async METHOD on the real engine (`async url()`), never a field. */
const urlOf = async (tab) => (typeof tab?.url === 'function' ? tab.url().catch(() => undefined) : undefined)

/** Arrival is separate from the receipt: `url` is only what the tab was SEEN showing (absent when
 *  unreadable — never the requested target), and `urlVerified` says whether it shows `target`. */
const arrival = async (tab, target) => {
  const url = await urlOf(tab)
  if (url === undefined) return { urlVerified: false, reason: 'tab url could not be read; arrival not verified' }
  const urlVerified = shows(url, target)
  return { url, urlVerified, ...(urlVerified ? {} : { reason: 'tab shows a different url; arrival not verified' }) }
}

const idsFor = (registry, browserId) => registry.filter((r) => r.browserId === browserId).map((r) => r.tab.id)

/**
 * Open (or reuse) the tab for `target` in `browserId`.
 * `registry` is the list of tab handles this run created, for this browser: [{ browserId, tab }].
 */
export async function openManaged({ cua, browserId, target, registry = [], sessionName, timeoutMs }) {
  if (!browserId) return { state: 'refused', reason: 'no browserId: Quickstart step 1 decides it for this run' }

  const before = await cua.listTabs({ browser: browserId })
  const mine = pickOwn({
    tabs: before,
    registry: idsFor(registry, browserId),
    shows: (tabUrl) => shows(tabUrl, target),
  })
  if (mine) {
    // Reuse: hold the live handle for that id, never assume the earlier open landed.
    const tab = await cua.getTab(mine.id, { browser: browserId }).catch((error) => ({ error: String(error) }))
    if (tab?.error) return { state: 'unknown', tabId: mine.id, browserId, reason: `reuse read-back failed: ${tab.error}` }
    return { state: 'reused', tab, tabId: tab.id ?? mine.id, browserId, ...(await arrival(tab, target)) }
  }

  // The only creation receipt is the returned HANDLE from createBrowserTab.
  let tab
  try {
    const pending = cua.createBrowserTab(browserId, target, { sessionName })
    if (timeoutMs) {
      const late = Symbol('late')
      let timer
      tab = await Promise.race([pending, new Promise((r) => { timer = setTimeout(() => r(late), timeoutMs) })])
      clearTimeout(timer)
      if (tab === late) {
        // The handle that arrives later is this call's own receipt, so closing it is safe; without this
        // the late tab leaked with nobody holding it (dot #22, 2026-12-11).
        const lateClose = pending.then((t) => (t?.close ? t.close().then(() => 'closed', (e) => `close failed: ${e}`) : 'no handle'), (e) => `open threw: ${e}`)
        return { state: 'unknown', browserId, lateClose, reason: `open did not return within ${timeoutMs} ms; a tab that arrives later is closed through its own handle (await lateClose)` }
      }
    } else tab = await pending
  } catch (error) {
    // A throw is not a receipt: a tab may exist, and it may even be the person's own. unknown.
    return { state: 'unknown', browserId, reason: `open threw and no creation receipt came back: ${String(error)}` }
  }
  if (!tab || tab.id === undefined || tab.id === null) {
    return { state: 'unknown', browserId, reason: 'open returned no handle; nothing proves a tab was created' }
  }
  // The handle is the closable receipt even when arrival is not verified; keep it for cleanup.
  return { state: 'opened', tab, tabId: tab.id, browserId, ...(await arrival(tab, target)) }
}

/** The tab list can lag a close that landed: on 2026-12-11 two closes read "unknown" from one
 *  immediate list, and both ids were gone from later lists. Re-read the list until the id is gone
 *  or `waitMs` ends. This only re-reads; it never sends close again. */
const readBack = async ({ cua, browserId, before, tabId, waitMs = 5000, stepMs = 250 }) => {
  const end = Date.now() + waitMs
  for (;;) {
    const after = await cua.listTabs({ browser: browserId })
    const proof = closeProof({ before, after, tabId })
    if (proof.closed || Date.now() >= end) return { after, proof }
    await new Promise((r) => setTimeout(r, stepMs))
  }
}

/**
 * Close a tab THIS RUN opened: `registry` must hold a handle for `{browserId, tabId}`, and that
 * handle is what is closed. Any other id is refused before the browser is touched.
 */
export async function closeManaged({ cua, browserId, tabId, registry = [], readBackMs }) {
  const entry = registry.find((r) => r.browserId === browserId && r.tab.id === tabId)
  if (!entry) return { state: 'refused', tabId, browserId, reason: 'no handle for this tab in this run\'s registry; refusing to close' }
  const tab = entry.tab

  const before = await cua.listTabs({ browser: browserId })
  if (!before.some((t) => t.id === tabId)) {
    return { state: 'already-gone', tabId, browserId, proof: closeProof({ before, after: before, tabId }) }
  }
  try {
    await tab.close()
  } catch (error) {
    // A close that threw may still have landed: the fresh list decides, never the throw.
    const { proof } = await readBack({ cua, browserId, before, tabId, waitMs: readBackMs })
    return proof.closed
      ? { state: 'closed', tabId, browserId, proof }
      : { state: 'unknown', tabId, browserId, reason: `close threw and the tab is still listed: ${String(error)}`, proof }
  }
  const { after, proof } = await readBack({ cua, browserId, before, tabId, waitMs: readBackMs })
  const intact = userTabsIntact({ before, after, registry: idsFor(registry, browserId) })
  if (!proof.closed) return { state: 'unknown', tabId, browserId, reason: 'close returned but the tab is still listed after the read-back window', proof, intact }
  return { state: 'closed', tabId, browserId, proof, intact }
}
