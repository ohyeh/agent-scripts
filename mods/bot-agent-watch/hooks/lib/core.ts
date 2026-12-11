// Shared by the bot-agent-watch mod. Source of truth: this file. The mod imports a byte-identical copy from
// mods/bot-agent-watch/hooks/lib/ (scripts/sync-mod-core). Pure: no engine, no I/O, erasable TypeScript only.

/** One line of the bridge's event log (`bawctl events`). */
export type Event = {
  seq: number; at: string
  kind: 'watch' | 'unwatch' | 'status' | 'history-gap' | 'reply' | 'user' | 'sent'
  target?: string; name?: string; text?: string; status?: string; sid?: string; state?: string; completion?: string; cut?: boolean
}

export const FULL_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
/**
 * A primary bot serves many sessions, so one reply must not wake them all. A session's messages start with its tag and
 * the bot echoes the tag at the start of its reply: a reply tagged for a session wakes only that one, `[w:*]` wakes every
 * session that talked to the bot. An untagged message is the owner's and wakes nobody.
 */
export const TAG_RE = /^\s*\[w:([0-9a-z]{8}|\*)\]/
export const HEADER_RE = /^\s*\[w:([0-9a-z]{8}|\*)\] ⟨[A-Za-z]+⟩/

export function fnv36(text: string): string {
  let h = 0x811c9dc5
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0)!, 0x01000193) >>> 0
  return h.toString(36)
}

/** 8 chars that tell sessions apart: a UUID's first 8 (the sid8 the session title shows), else a hash of the id. */
export function tokenOf(sid: string): string {
  if (FULL_UUID_RE.test(sid)) return sid.slice(0, 8)
  return fnv36(sid).padStart(8, '0').slice(-8)
}

/** Normalize a supported target or site URL. A bare UUID identifies a Grok bot. */
export function targetOf(raw: string): string | null {
  const s = raw.trim()
  const grok = /^(?:grok:|https:\/\/grok\.com\/bot\/)?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/i.exec(s)
  if (grok) return `grok:${grok[1]!.toLowerCase()}`
  const dot = /^(?:dot:|https:\/\/chatgpt\.com\/dots\/)([A-Za-z0-9~_-]{8,200})\/?$/.exec(s)
  if (dot) return `dot:${dot[1]}`
  const duet = /^(?:duet:|https:\/\/claude\.ai\/duet\/)(chan_[A-Za-z0-9]{24})\/?$/.exec(s)
  if (duet) return `duet:${duet[1]}`
  if (/^(?:muse:main|https:\/\/muse\.ai\/?)$/i.test(s)) return 'muse:main'
  const muse = /^(?:muse:|https:\/\/muse\.ai\/thread\/)([^/]+)\/?$/i.exec(s)?.[1]?.toLowerCase()
  return muse && FULL_UUID_RE.test(muse) ? `muse:${muse}` : null
}

/** Who a reply wakes, from its text and this session: 'mine' (its tag), 'all' ([w:*]), or null (untagged or another tag). */
export function audienceOf(text: string, token: string): 'mine' | 'all' | null {
  const m = TAG_RE.exec(text)
  return !m ? null : m[1] === '*' ? 'all' : m[1] === token ? 'mine' : null
}

// eslint-disable-next-line no-control-regex
const CTRL_RE = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g
/** Site text made safe for one line: control characters out, code fences broken, cut to max. */
export const clean = (s: string, max: number) => s.replace(CTRL_RE, ' ').replaceAll('```', "'''").slice(0, max)

/** Terminal cells: CJK and other fullwidth text takes 2. */
export const cells = (t: string) => [...t].reduce((n, ch) => n + (/[ᄀ-ᅟ⺀-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦]/.test(ch) ? 2 : 1), 0)
/** The longest prefix of t that fits in max cells, with … when cut. */
export function fit(t: string, max: number): string {
  if (cells(t) <= max) return t
  let out = ''
  for (const ch of t) {
    if (cells(out + ch) + 1 > max) break
    out += ch
  }
  return max > 0 ? `${out}…` : ''
}

export const ago = (ms: number) => (ms < 60_000 ? `${Math.max(0, Math.round(ms / 1000))}s` : ms < 3600_000 ? `${Math.round(ms / 60_000)}m` : `${Math.round(ms / 3600_000)}h`)
