import { ago, cells, clean, fit } from './lib/core.ts'

// The band's text, as pure functions of plain data: register.ts draws what these return, and
// tests/band.test.ts renders rows to text (mods/README.md "How to check a surface").

export const FRESH_MS = 120_000

/** Which bot site a target id names (`muse:<id>` -> `muse`). */
export const siteOf = (t: string) => t.split(':')[0] ?? ''
export const short = (t: string) => (t.startsWith('dot:') ? 'dot' : t.slice(5, 13))

export type RowIn = {
  target: string; name?: string
  /** A problem this session heard from the bridge, or the bridge's status for the watch. */
  problem?: string
  /** The bridge watches the bot: listening, else idle. */
  watched: boolean; awaiting: boolean
  /** The site's READ tab is on this bot now. */
  onTab: boolean
  lastWake?: number; wakes?: number; last?: string
}

/** One bot row: glyph, colour and the three text pieces, each cut to fit `width` display cells. */
export function rowParts(r: RowIn, now: number, width: number, forgetCells: number) {
  const site = siteOf(r.target)
  const fresh = r.lastWake !== undefined && now - r.lastWake < FRESH_MS
  const [glyph, color, state] =
    r.problem ? ['▲', 'yellow', r.problem]
    // The dot gives no working signal: its awaiting only means "sent, no reply seen yet".
    : r.awaiting ? ['◐', 'cyan', site === 'dot' ? 'awaiting' : 'replying']
    : fresh ? ['✦', 'magenta', `new reply ${ago(now - r.lastWake!)} ago`]
    : ['●', 'green', r.watched ? 'listening' : 'idle']
  const more = `${r.onTab ? ' · on tab' : ''}${r.wakes ? ` · woke ${r.wakes}×` : ''}`
  let room = width - 4 - forgetCells - 5 // 5: the site tag and its gap
  const st = fit(`${state}${more} `, Math.max(0, room - 9))
  room -= cells(st)
  return { glyph, color, site: `${site.padEnd(4)} `, name: `${fit(r.name || short(r.target), Math.min(24, room - 1))} `, st, last: r.last ? ` 「${r.last}」` : '' }
}

/** A row as one line of text (what the tests assert on): the forget button sits after the state. */
export function rowText(p: ReturnType<typeof rowParts>, forgetLabel: string) {
  return `  ${p.glyph} ${p.site}${p.name}${p.st}${forgetLabel}${p.last}`
}

export type TailIn = {
  /** Rows this session shows, and how many of them the bridge says are awaiting. */
  bots: number; waiting: number
  refusals?: number
  bridge: string; pollError?: string
  /** `readAt` of the bridge: the last ok read of ANY site. */
  lastRead?: number; stale: boolean; now: number
  /** The plugin version the process runs and the one installed on disk (undefined: unknown or a dev load). */
  running: string; installed?: string
}

/**
 * The header text after the title. A warning always carries a symbol next to its colour (rule 5): `⟳` a newer
 * version is installed, `⚠` the bridge is down, `!` the reads are stale or a wake is pending. The version note comes first,
 * so `fit` cuts the read age before it.
 */
export function headerTail(h: TailIn) {
  const parts = [
    ...(h.installed && h.installed !== h.running ? [`⟳ ${h.installed}`] : []),
    `${h.bots} bot${h.bots === 1 ? '' : 's'}`,
    ...(h.waiting ? [`${h.waiting} replying`] : []),
    ...((h.refusals ?? 0) > 0 ? ['! wake pending'] : []),
    h.bridge !== 'ok' ? `⚠ bridge ${h.bridge}`
      : h.pollError ? `⚠ poll error: ${clean(h.pollError, 60)}`
      : `${h.stale ? '! ' : ''}${h.lastRead !== undefined ? `read ${ago(h.now - h.lastRead)} ago` : 'no page read yet'}`,
  ]
  return `· ${parts.join(' · ')} `
}
