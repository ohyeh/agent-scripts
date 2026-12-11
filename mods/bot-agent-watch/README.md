# bot-agent-watch

A Claude Code function-hook mod. When a bot on grok.com, the owner's ChatGPT dot, Muse or Duet answers a
message this session sent, the mod wakes the session: as a prompt when it is idle, or after the
main loop's next tool result while a turn runs (with `(ready HH:MM, delivered HH:MM: N min later)`
once a wake waited a minute). The session never polls.

The mod does not read any page itself. The bot-watch bridge does: a Chrome extension in the
owner's own Chrome plus a local LaunchAgent, both in the `using-bot-agents` skill
(`skills/using-bot-agents/bridge/`). The mod reads the bridge's event log through
`bin/bawctl.mjs` every 3 s and routes each settled reply by its `[w:<sid8>]` tag.

## Requirements

- `CLAUDE_CODE_ENABLE_FUNCTION_HOOKS=1`; without it the plugin does not load.
- The bot-watch bridge installed and running (`skills/using-bot-agents/bridge/install.sh`,
  then the extension loaded once in Chrome). The band shows `⚠ bridge bridge-down` when it is not.
- Node 24+ as the `node` on the login `PATH` (the mod runs `command -v node` through `/bin/sh -lc`).

## Install

```sh
claude plugin marketplace add ohyeh/agent-scripts
claude plugin install bot-agent-watch@agent-scripts
```

During development: `claude --plugin-dir mods/bot-agent-watch --settings '{"enabledPlugins":{"bot-agent-watch@agent-scripts":false}}'`
(the installed copy off, so the tools are not registered twice).

## Tool

| Tool | Input | Does |
|---|---|---|
| `mcp__bot-agent-watch__send` | `target` (`grok:<uuid>`, `dot:<id>`, `muse:<uuid>`, `duet:chan_<id>`, or a supported conversation URL), `text`, optional `task`, `kind` | Puts `[w:<sid8>] ⟨Claude⟩ #<task> <kind>｜` in front and sends through the bridge's gate (the front and sandbox bots, plus the one dot, Muse chat and Duet channel that roles.json names). Returns `sent`, `unconfirmed` (read before any resend) or why not. The same text to the same bot is one request |

There is no watch tool: a send watches its own reply, and on Grok the bridge also follows any bot its
sidebar shows working. `/bot-agent-watch` opens the bridge's status page in Chrome.

## Wakes

| Reply starts with | Wakes |
|---|---|
| this session's `[w:<sid8>]` | this session |
| `[w:*]` | every session that has already talked to that bot |
| another session's tag or no tag | nobody |

Grok and the dot: the bot echoes the tag at the start of its reply. Muse and Duet: the bridge gives each
reply the tag of the user row before it, so the bot need not echo it.

One tick's wakes go out as one prompt. The mod stores the prompt with its cursor and retries it
after a refusal or restart. A stop after Claude accepts the prompt and before the mod records
delivery can repeat it. A `history-gap` event (more than 8 new messages
between two bridge reads) is said in the next wake. A dot reply says the dot gives no done signal
per turn.

## Band

Above the prompt; one line per bot this session talks to, newest first.

```
▌bot agent watch v0.21.7 · ⟳ 0.21.11 · 4 bots · 1 replying · read 3s ago [ ▾ fold ][ ⧉ page ] [-]
  ◐ grok NOVA agent replying · on tab [ ✕ forget ] 「[w:2fee9e98] #kobo-simple…」
  ✦ dot  dot new reply 40s ago · woke 1× [ ✕ forget ] 「[w:2fee9e98] #q5 result」
  ● muse 7b023ead listening [ ✕ forget ]
  ▲ duet chan_013 stuck [ ✕ forget ]
```

Each row starts with its site (`grok`, `dot`, `muse`, `duet`). `on tab` marks the bot the site's READ tab shows now.
`⟳ <version>` in the header says a newer plugin version is installed than the one this session runs: restart the
session or run `/reload-plugins`. A warning always has a symbol with its colour: `⟳` version, `⚠` bridge down or
poll error, `!` no page read for 60 s while the bridge has watches.

| Glyph | Means |
|---|---|
| `◐` replying | the bridge sees the bot working or awaiting a reply (`awaiting` for the dot: it has no working signal, so this means a message was sent and no reply is seen yet) |
| `✦` new reply | a wake in the last 2 minutes |
| `●` listening / idle | the bridge still follows the bot / no longer does |
| `▲` | the bridge reported a problem for that bot (`challenge`, `auth-required`, `tab-missing`, `stuck`, `no-tab: …`) |

`[ ▾ fold ]`/`[ ▸ open ]` (o) folds the band to its header or opens it; `[ ⧉ page ]` (p) opens the status page; `[ ✕ forget ]` (u, with one row) drops the row and this
session's claim on the bot; `[ ✕ close ]` (x) hides an empty band until the next send.

## State

Per session in the mod store: `bot-agent-watch.cursor.<sid>` (the last event handled),
`bot-agent-watch.t.<sid>.<target>` (a bot the session talks to), `bot-agent-watch.hb.<sid>`.
Another session's records go 24 h after its last beat.

## Verified (2026-12-08, Claude Code 2.1.339, haiku session, real grok.com bot)

Send then idle wake (pong-e1); another session's tagged reply did not wake (pong-e2); wake carried
by a mid-turn tool result (pong-e4); bridge restart: band showed `bridge-down`, then send and wake
worked (pong-e5); `[ ⧉ page ]` opened the status page.
