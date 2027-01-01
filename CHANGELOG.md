# Changelog

## A standing team, one worker model, and long output kept out: denied, not advised

- Owner 2026-12-31 and 2027-01-01: 「固定隊友都比你濫開好」, 「Opus low 1h 有啥障礙」, 「Cobtext mode 假的？ 為啥不照˙規範」, 「我要的啥強制力 必定遵守」.
- What had changed (one host, `~/.claude/projects`): Agent calls went from 2-5 a day (12-27 to 12-29) to 72 on 12-31. The text was not missing:
  the context-mode block was in the brief of 45 Opus helpers that day, and they made 2,516 Bash calls and 25 `ctx_*` calls.
- `subagent-concurrency-gate.sh`: a session has three worker seats (opus low) and one reviewer seat (sonnet high). A seat stays taken, because
  `SendMessage` wakes a finished or stopped teammate with its history. Another model or effort needs a quote of the owner that is in the transcript.
  A refused call holds the count for 20 s, not 120 s. `subagent-ledger.sh` keeps the seat; a teammate that wakes up no longer takes the pending of another call.
- `bash-read-audit.sh` also runs on `Read` and denies a raw read of a saved `tool-results/` file; the text gives the `ctx_execute` call.
- `deploy.sh` sets `bashOutputMaxChars` 10000 (longer output goes to a file, in subagents too) and `subagentPromptCacheTtl` 1h.
- `worker-followup-gate.sh` is deleted, with the `model-dispatch` §3 lines that asked for a new Agent each round.
- Evidence: 39 fixed cases; a replay of 63 Agent and 3,960 Bash/Read calls of two 12-31 sessions; two live runs on 2.1.358.
- Not forced: `Read` of a source file, up to 10,000 characters per Bash call, how much a `ctx_execute` prints, a hand-started `hc` worker, Workflow agents.
- Rollback: revert this batch, deploy, then delete `bashOutputMaxChars` from `~/.claude/settings.json`.

## model-dispatch §1: Claude 5.6 floors, Fable 5.2, Helium for the agy exec seat

- Owner 2026-12-29: 「codex | claude | agy model 都更新了 很多設定沒更新」.
- Live check on Claude Code 2.1.358: the aliases resolve to `claude-opus-5-6`, `claude-sonnet-5-6`, `claude-haiku-5-5`, `claude-fable-5-2`.
- `agy models` (1.6.4) lists Opus and Sonnet 5.5 only, so the agy floor stays 5.5. The Cursor IDs were not checked: no Cursor CLI here.
- `gemini-helium-high` answered a live call and becomes the agy exec model; Hydrogen is the fallback. The Antigravity docs use the same order.
- Codex catalog (0.180.0): `gpt-6.2-sol`, `gpt-6-luna` and `gpt-6.3-astra` are still the newest of their lines.
- Codex commander and plan move from Sol medium to Astra low or medium. Owner 2026-12-29: 「目前 gpt-6.3-astra low or medium 就夠了」.
  This replaces the 2026-11-19 ruling for the commander only: Sol stays the L2 seat, Luna the exec seat, and an Astra worker still needs the owner to name it.
- Opus workers start at low; high when the task needs it (owner 2026-12-29: 「看需求才 opus 5.6 high」, 「Opus 5.6 派工預設 low」).
  The built-in default of 5.6 is medium. The owner rates Opus 5.6 low about equal to Sonnet 5.6 high.
  Reviews, verdicts, architecture and hard debugging stay at high. Same change in `loops.md` and the implementer of `spec-implement-dual-review-verify`.
- Not measured: Opus 5.6 low against medium or high, and Helium against Hydrogen, on our own work. The `agy-flash` profile on each host must change with this.
- Rollback: revert this commit, then deploy.

## agent-browser, pdf and prep-for-meetings leave the lock; using-grok-bot-app is deleted

- Owner 2026-12-29: `agent-browser`, `pdf` and `prep-for-meetings` are not needed; 「codex-cu 可以 平替 agent-browser」;
  「using-grok-bot-app 也應該拿掉 有 agent-chat」.
- `using-decision-tree`: `codex-cu` comes first for the browser, then `claude-in-chrome` in Claude. With neither, report it.
  PDF work goes to `anthropic-skills:pdf` in Claude and to local PDF tools elsewhere.
- The skill-router row for `pdf` is gone. `check-dead-refs.sh` lists the three retired names and no longer skips `using-grok-bot-app`.
- `skills/prep-for-meetings/` stays in the repo; deploy does not install it. The `agent-browser` CLI is not touched.
- Rollback: revert this batch, then deploy.

## Kernel 5.0.6: a question gets an answer, "do X" gets all of X

- Owner 2026-12-25: 「搞好我先確認 了解你們才動手啊」, then 「先改啊 agent script」 on the list that Claude, Duet, dot and Grok Bot agreed.
- Kernel lines 22, 45 and 46 (and the same lines of the lean edition): answer a question and stop; take a question about running work as a
  correction; finish an approved X without asking again; show the list once when X is several changes that the owner has not seen.
  "Unrecorded preference" is no longer a reason to ask. Fails today: 「先執行 kernel」 started work whose content the owner had not seen.
- `maintenance` §2 and `retro-agenda` step 3: no new rule, hook or skill until 2027-01-25 unless the owner asks for it.
- `simplified-english`: a decision also says what waits until the owner decides.
- `bash-read-audit.sh` and `rm-home-gate.sh` lose the `truncated-search` and `cd` warnings: 15,963 and 3,673 times in 30 days on one host.
  Every deny stays.
- Not measured: whether the owner has to stop or push agents less often.
- Rollback: revert this batch, then deploy.

## The Chrome gate knows openManaged, and an upgrade no longer brings an old codex-cu back

- `codex-cu-chrome-gate.sh` also checks `openManaged` and a literal `browserId:`. Before, the way that the skill teaches went past it.
- `~/.agents/.skill-lock.json` no longer lists the skills that agent-chat put on this host: `npx skills upgrade -g` read it and would
  have put the old copy back.
- Deploy finds those skills by the folder itself (`AGENT_CHAT_STATE`, `XDG_STATE_HOME`, a link, a `/` at the end of `HOME`), and
  one whose folder is gone is no longer protected.
- Rollback: revert this batch, then deploy.

## Deploy leaves the skills of agent-chat alone

- A skill that `agent-chat skill get` put on a host belongs to agent-chat: deploy does not install, check or remove it, nor the
  `agent-chat` skill itself. Before, the next deploy brought the old `codex-cu` back and deleted `mobihover` and `agent-chat`.
- `codex-cu` stays in this repo until every host has moved.
- Rollback: revert this batch, then deploy.

## agent-device retired

- Owner 2026-12-24: 「是不是可以棄用 agent-device 了？ 我實在受夠 ＷＤＡ」; on the project that still uses it: 「不用等」.
- `agent-device` leaves `skills-lock.json`, so deploy removes the skill. `agent-device-target-gate.sh` is deleted; deploy and the
  Cursor installer also remove the copies and entries that are already installed, and deploy fails if one is left.
- `map.md`: a phone app goes to the project's own device skill, a macOS app to `codex-cu`; a TV app has no fleet tool.
- Kept: the `idevicesyslog` guard and its `~/.config/agent-device/fragile-devices` list. They protect fragile phones and do not
  need the tool. The `agent-device` binary on a host is not touched.
- Rollback: revert this batch, then deploy.

## Kernel 5.0.5: the decision tree follows the golden workflow v2.3

- Owner 2026-12-22: 「using-decision-tree  整體鏈路 搭配 dot 那個工作流」, 「你們有共識就套用 部署啊 問啥笨問題」. Agreed by Claude, Neon and Codex on
  `16cad544471ccd56`; this entry is outside that hash.
- `using-decision-tree`: steps follow the problem. The four stages are now four switchable roles with the same decision rights and
  "Do not" list; independent steps run in parallel. The seven checkpoints and 16 frameworks stay, as questions and not as steps.
  Kernel line 57 says the same.
- `judgment-rubrics` §8: two rounds in a row without new evidence stop an approach, inside the three-round ceiling; a new worker,
  session or context keeps the count.
- `judgment-rubrics` §2b, `model-dispatch` §6: the author checks a small isolated edit; other required checks are grouped at the next
  checkpoint. Production, permissions, money and batch scale-up always need an independent check, also when reversible.
- New `references/engineering-contracts.md`: pass conditions for a speed target, a large deletion, property tests from past bugs
  and hidden invariants.
- Duet retro #4 and #34 (`design.md`): compare the build with the chosen design element by element; accept mobile web by native
  feel on a phone. Fail today: MBA claude 12-14 「我需要比稿啊」; main Mac claude 12-21 00:36 「不是這種半吊子」. Rollback: delete the two bullets.
  「比稿」 now means only this comparison; the older line on several styles says "design variant" (found by Duet).
- Not measured yet: old against new on six real tasks. The change adds 36 lines.

## Duet retro items in the routed rules; quick-say 0.8.13

- Owner 2026-12-22: 「ＤＵＥＴ上那些 ＲＥＴＲＯ片段的吸收呢？」, 「都搞定收工就幫我部署到各台啊」. Source: the Duet weekly of 12-22 07:25 (`4c722dba`
  in agent_automation). Base `763225f`. The rule text is Codex's replacement text, word for word (`b4619a334ec7c9e0`); advisor
  confirmed. This entry and quick-say are outside that hash. Approval path: `maintenance` §1, semantic rule row. Rollback for
  each item: delete its bullet.
- #6 (`judgment-rubrics` §2): prior sessions, reports and Git history come before "not done". Fails today: MBA claude 12-15.
- #37 (`judgment-rubrics` §2): an issue closes on its body's acceptance plus changes the owner approved. Fails today: 12-22 01:12,
  12 issues stayed open on conditions added later.
- #21 (`operator-defaults`): one combined report after every bot's full reply. Fails today: main Mac agy 12-16 21:50.
- #31 (`operator-defaults`): a carried design assumption names its source. Fails today: main Mac claude 12-19 20:59, a day/night rule
  an agent had added.
- #38 (`operator-defaults`): list the outgoing files before a product push. Fails today: MBA claude 12-21 17:45, 312 spec files.
- #22 + #35 (`operator-defaults`, Test cost): requested scope, named device, real hardware before a simulator. Fails today:
  12-14 18:08 and 12-21 15:03.
- Not added: #20, #24 and #25 already have a rule. #4 and #34 change a skill and wait for the owner's approval of the exact text.
- quick-say 0.8.13: the 收工 phrase no longer tells the agent to copy the old methods; `create_handoff.py` carries them. The owner
  saw the exact sentence on 2026-12-22.

## Kernel 5.0.4, faster handoffs, caps that reach the model, and a skill cut that stays cut

- Owner 2026-12-22: 「session-handoff 優化、加速 這需要改 最嚴重」, 「ＳＴＥＥＲ 處理 欠佳 明明同件事 已讀亂回」, 「常犯的反而是 小改動就無意義的跑 而不是大段落一次跑」,
  「你們共識就好啊」. Base `758980b`. Agreed by Claude, Neon and Codex.
- `session-handoff`: 79% of the newest real handoff (110 KB) was a copy of the one before. `create_handoff.py` now keeps the chain's
  method rows in immutable ledger snapshots shared when unchanged (a scaffold from that handoff: 110 KB before, 30 KB now, 278 of 278 rows kept), copies the Standing Authorizations, and fills the Timeline `user` rows and COUNT from the
  session's own log (Claude Code, Codex). The validator still refuses a lost row. No agent-written handoff has been timed yet.
- Mid-work messages (kernel, `operator-defaults`): find the open item the message is about and change that item. The old rule
  sent every new ask to a separate scope.
- Reviews (`model-dispatch`, `maintenance`): one review per checkpoint on every route, `hc send` included. Only signers who
  authorized the verbatim edit keep their sign-offs.
- Subagent caps (soft 3, workflow 25): the messages move to `additionalContext`. A probe on Claude Code 2.1.354 showed that the
  model saw neither the exit-0 stderr nor the `SubagentStart` exit 2. In a live two-agent workflow with the cap at 1, the second
  agent now stops and replies `CAPPED`. The numbers do not change. The message asks; it does not force.
- `sync-skills-lock.sh`: a skill the repo does not have counts as local only when it was installed since the last deploy.
  `archify`, `wizard` and `improve-codebase-architecture` leave the lock again (owner cut, 2026-12-19).
- `findings-triage`: a dead or blank brief writer and a skipped or repeated finding now surface. Before, both were lost silently.
- `deny-replay-gate.sh` leaves Claude Code: it matched 0 real denials and 9 other outputs in one session. Codex and Cursor keep it.
- Texts: the `cd` warning, the owner-asks label after compaction, the ladder stop message, no L3 offer, and the MCP route to `agent-chat`.

## Kernel 5.0.3: wording fixes from Neon's review of 5.0.2

- Owner 2026-12-22: 「agy 有幫看用字了嗎」. Neon had not reviewed 5.0.2; it found three gaps.
- Bulk output is filtered before it enters context, not after.
- The stall limit (else 10m) also covers an in-session wait.
- The lean edition gets back "investigate doubt" and "within scope".

## Kernel 5.0.2: fit for Codex, by Claude and Codex consensus

- Owner 2026-12-22: 「因為同時會和 codex 共用 kernel 所以也看他適配性」. Reviewed by GPT-6.3 Astra in a live
  Codex CLI 0.179.0 session, against the OpenAI guide `developers.openai.com/api/docs/guides/latest-model`.
- "After a correction, state the fix in one line and execute it directly" and "Recheck challenges" pulled in
  two directions. They are now one line. A correction that holds is still executed directly.
- Codex can wait in-session when no monitor is available and report progress about every 60 seconds during
  ongoing work. Required runtime formats and tools take precedence when applicable.
- `operator-defaults` Test cost: report any skip, stub or mock added to make a check pass.
- Kept as it was: the `advisor` gate before an ecosystem `main` push. A missing tool is not a seat of `none`.
- Checked, no change: Codex loads the kernel outside `project_doc_max_bytes`, so a 29 KB project
  `AGENTS.md` is still read in full.

## Kernel 5.0.1: prompt audit for Opus 5.6, by Claude and Neon consensus

- Owner 2026-12-22: 「跟他共識 然後就好」, after `/claude-api prompt-audit` on this repo. Base `6a0782f`.
- Delegation (kernel, `model-dispatch` §2, `harness-diagnosis`, `round-cost-gate.sh`): "more than three
  file reads" no longer means delegate. Delegate large, independent work; do small work directly. The §6
  independent verification stays, now as its own bullet. Anthropic measured about 55% more cost per ticket
  when delegation was mandatory (support-desk benchmark, Opus 5.5); it was not measured on this repo.
- Facts: the build recipe header and README match the code (`effort` defaults to `high`; `reviewEffort`
  takes `high|xhigh|max`; L2 is optional); six dangling references; the lock restore pins `skills@1.7.2`;
  Agent tool defaults; quick-say is 0.8.12 in `marketplace.json`.
- Retired names: `defuddle` and `diagnosing-bugs` leave the live guidance and join `check-dead-refs.sh`.
- Scope: ASD-STE100 covers procedural English only. `delegation-templates` and `session-handoff` have
  shorter triggers, and the proactive handoff suggestion is gone.
- Incident details leave `loops.md` and `delegation-templates`; their rules stay.
- `using-decision-tree`: the 16 frameworks move below the handoff rules, text unchanged.
- Not taken: an edit to the vendored `attention-kind.md`, which would need a merge at each upstream update.

## using-bot-agents 2.7.0: read first, short setup messages, wait after every send

- Owner 2026-12-17, three corrections in one session: a reply went unseen because no wait ran after
  a send; a proposal ignored what the owner and the bot had already settled in the channel (second
  time); a long credential explanation made the bot refuse its token and broke the doorbell.
- The Send section gains "Before and after a send", which covers codex-cu and agent-chat paths too.

## duet-mirrors-pointer: SessionStart points Claude Code at the Duet A-zone mirror

- Owner 2026-12-17: 「能弄一個 hook 是提醒 session start 去找 agent_automation/duet-mirrors/INDEX.md 就好？」
  Local sessions never read the Duet preferences: no kernel line or rule named the mirror.
- `.agents/hooks/duet-mirrors-pointer.sh` prints the INDEX.md path and the precedence line when the
  clone exists, and nothing otherwise. deploy.sh installs it, registers it under SessionStart in
  `~/.claude/settings.json`, and fails if it is missing.

## context-mode-dir: the CLI name the gemini/agy/cursor MCP entries launch

- Gemini, agy and Cursor launch the wrapper with `args: ["context-mode"]`, so that name must resolve
  on PATH. It came from a global npm install whose symlink pointed at a plugin cache version that no
  longer exists, and whose node version left the login PATH on 11-27. All three hosts failed at
  `initialize` with `exec: context-mode: not found`; Codex was fine because its entry names an
  absolute node and start.mjs.
- `install-context-mode-dir.sh` now links `~/.local/bin/context-mode` to the marketplace bundle.
  `check-context-mode-dir.sh` gains the missing gate: `command -v context-mode`, which the file-only
  checks could not see.
- Checked on the real host: installer idempotent (exit 0 twice); the gate passes live and exits 1
  under `PATH=/usr/bin:/bin`; all four hosts answer `initialize` with version 1.0.169 and 11 `ctx_*`
  tools.

## bot-agent-watch 0.21.14, bot-watch extension 0.3.59: site-based READ admission, per-conversation coverage

- `nextTarget`: an overdue target is served before another awaiting one once the minimum dwell has
  passed, so one busy bot no longer holds its site's READ tab for the full 120 s.
- `coverage` is a pure function again (extension generation, read age, loading, page state), and the
  poller records per-target `lastOkAt` so the CLI can report `stale` per conversation, not per site.
- `missingTab` reopens once per pending target instead of once per site, and a `no-tab: sending`
  state retries on the next tick rather than waiting out `REOPEN_MS`.
- The poller caches the parsed event file by dev/inode/size/mtime/ctime and skips re-parsing it when
  nothing changed; the last parsed sequence guards the same-file case.

## bot-agent-watch 0.21.14, bot-watch extension 0.3.58, using-bot-agents 2.5.3: dead and compat code removed

- Owner, 2026-12-11: 「只有我在用 需要相容啥」. Review findings F6, F11, F12, F13 applied; about 62 lines net removed.
- F6: the legacy slot format is gone (`slot.id ?? slot`, host-derived site for ID-only storage, `saved.id ?? saved`, poller `tab.site ??`). A slot is `{id, site}` only.
- F11: `probe` (sw.js op, `probeSidebar`, bridge route) and `park` (sw.js op, bridge route, bawctl usage and method table) deleted. `peek` stays.
- F12: both Muse reload fallbacks deleted (READ-tab reload in `read`, SEND-tab reload retry in `submitWhenReady`) with `reloadStalled`, `retried`; muse-start.js covers the cold open.
- F13: `bawctl wait` takes the tag from `e.sid ?? regex(e.text)`.
- Checked on the real system after install: cold-open Muse read `ok`; one send each to Muse and Duet `sent`, `bawctl wait` got `ok`; fresh Grok and dot reads `ok`; one READ tab per site, no SEND tab, one window.

## bot-agent-watch 0.21.13, bot-watch extension 0.3.57, using-bot-agents 2.5.2: Muse and Duet sends no longer fail while the READ tab is open

- Cause, seen live 2026-12-11 13:25: muse.ai closes a second tab of the same thread within ~0.5 s, so every `bawctl send muse:…` with the Muse READ tab open answered `not-open / tab-closed` (523 ms). Duet (claude.ai/duet) does the same (`tab-closed`, 535 ms, checked live).
- Fix: `SITES` flag `singleTab` (Muse, Duet). `withBackgroundTab` closes that site's READ tab first, sends in its own background tab, closes it; the poller reopens the READ tab (about 30 s). `openManaged` refuses (`queued / sending`) to open a READ tab while a SEND tab of that site exists, so a `read fresh=1` cannot recreate the pair. The error says `site-closed-tab` for these sites.
- Checked on the real system with the READ tab open: Muse `sent` (reply `ok`, READ tab back, no SEND tab, one window); Duet `sent` (reply `ok`, same). Dot: not sent to; no evidence it closes a second tab, so no flag.

## bot-agent-watch 0.21.12, using-bot-agents 2.5.1: wording fixes from Neon's review

- Text only, plus two strings built from wrong data: the `not-front` refusal named only front/sandbox and printed `(front undefined…)` for dot, Muse and Duet; the `sent` hint asked Muse/Duet bots for a `[w:<sid8>]` prefix they do not need; the `draft` text claimed a clear that Muse and Duet never do; `kind` no longer lists `ack` (SKILL bans ACK); the band header marks `! wake pending` and is no longer dim while a warning is active. Skill and README: tag inheritance is from the user row just before the reply (an untagged owner message clears it, `read.js:77,137`); `draft` and `other` rows match the SEND-tab design; one term per meaning (READ tab, SEND tab, target, `roles.json`, caller); README mockup shows `[ ▾ fold ]` and `chan_013`.
- Not changed: Neon items 7 (header `replying` counts dot `awaiting` too; the README glyph row says so) and 13 (adding `bawctl watch dot:<id>` to the new-Mac step is unverified).

## bot-agent-watch 0.21.11, bot-watch extension 0.3.55, using-bot-agents 2.5.0: one site table, band shows site and version

- Owner, 2026-12-11: 「剩下是 ▌bot agent watch … 改版＋ chrome extension + skill 優化？」. Cleanup after two reviews; no change to what the bridge does.
- Extension and bridge: the per-site facts live in one `SITES` table (`extension/target.js`); `gateSend` has one role check for dot, Muse and Duet; `sw.js` reads one per-site adapter table; the dot read is the same tick as Muse and Duet (cadence 15 s); one `tabs` call per tick; the status page asks nothing while hidden. Checked on the real system: one send and one reply on Grok, Muse and Duet, one fresh read of the dot.
- Band: each row names its site and marks the bot the READ tab shows (`on tab`); `⟳ <version>` in the header when a newer plugin version is installed than the one running; stale and bridge warnings carry a symbol (`!`, `⚠`); the forget button read `forget undefined`, now `✕ forget`. New render test `mods/bot-agent-watch/tests/band.test.mjs`.
- Skill: one four-site table replaces the scattered per-site text; the send gate, tag echo, error tables, auth row and first-use section now say what the code does for all four sites.
- Not changed (asked of the owner): legacy slot compat, the 30 s acceptance wait, `probe`/`park`, the Muse reload fallbacks, `bawctl wait` tag source, per-site read age in the band.

## W51 round 3: open W50-retro rows, by flash and Neon consensus

- Owner, 2026-12-11: 「剩下你們都能搞定不是嗎？」, 「是文字判定題嗎」. agy flash judged 54 rows; Gemini
  Neon AGREE on the final diff after one round of fixes.
- `operator-defaults` (W51-15): after a worker's main artifact passes, set a wrap-up deadline.
- `maintenance` §1 (W51-42): sign-offs must be newer than the last edit to the diff.
- `judgment-rubrics` §2 (W51-44): check read-only-verifiable gaps before marking UNCONFIRMED.
- `retro-agenda` §5 and §7 (W51-62, W51-37): pick the answer seat by `model-dispatch`, pair each bad
  case with a good one; closeout needs two different models on one hash, Opus does not stand in.
- `artifacts-rules` (W51-66): redact names, IDs and local paths in exported HTML or PDF.
- `session-handoff` (W51-49): send the first summary within 120 s.
- `using-decision-tree` map and chain (W51-61, W51-65, W51-15): a route to read another
  session's transcript by sid; no headless Chrome for Testing when the owner's open page is needed;
  design-taste-frontend leads to impeccable.

## W51 wording round: kernel-audit sentence, Sol model id, quick-say planning phrase

- Owner, 2026-12-11: 「看起來都是用字問題 給 neon or flash 解決就好啊」. agy flash drafted and
  agreed; each diff passed `git apply --check`.
- `maintenance` §1 (SW-36): a full kernel review lists the three kernel files and maps each rule
  to its lines and evidence.
- `model-dispatch` (L34): `gpt-6.1-sol` becomes `gpt-6.2-sol`, the model the Codex config runs.
- quick-say 0.8.12 (R41): the planning phrase says that an as-is review does no new design.
- Closed without text: L52 (brief checks keep GOAL, ACCEPTANCE, REPORT), D06 (no new router
  spelling), L8 (combos already on keys 3–0).

## subagent-concurrency-gate: drop markers of interrupted subagents

- W51 L53. An interrupted subagent sends no SubagentStop, so its live marker stayed and counted
  toward the cap. Real state on 2026-12-11: 2 markers from subagents stopped the day before, with
  no subagent running. The gate now drops a live marker whose transcript has not been written for
  60 minutes; a run on that state took the live count from 2 to 0.

## Kernel 4.60.2: secrets in tool output, overlapping writes, branch rewrites

- Owner, 2026-12-11: 「你們同意共識 審過就好 advisor 最終確認」. Gemini Neon AGREE on diff sha
  6329572f0326 (after one BLOCK for the missing lean hunk); advisor confirmed. Only the version line
  was added after that sha.
- Redact secrets in logs, tool output, and reports (L3).
- Before overlapping writes, notify the other active session and agree who will edit (NEW-3).
- Ask first before rewriting a branch unless it is your own unmerged, unprotected, unshared branch;
  the solid and lean editions now say the same (L56).
- Withdrawn by review: the global-audit procedure (SW-36, belongs in `maintenance`), the UI focus
  rule (L50, NEW-2, now in `codex-cu`) and the named-path line (R33).

## codex-cu: a visible notice before taking the screen

- Owner, 2026-12-11: 「當然要告知啊 跳卡之類的」. Rung 3 now asks for a notice outside the chat
  (a desktop notification or the client's push notification); a chat line alone is not a notice.

## W51 backlog pass, round 2: five text edits by Sol and Neon consensus

- Owner, 2026-12-11: 「和ＳＯＬ＋ＮＥＯＮ共識」. Neon's triage review found text gaps the first pass
  missed; Sol drafted, Gemini Neon AGREE on each diff with its fail-today case.
- `codex-cu` (L63): no full AX read on OAuth pages or pages that can show secrets.
- `delegation-templates` (R54, R44, SW-5, L51): business risk in the pre-dispatch check; a
  background worker hands interactive-confirm deletions to the parent; research builds nothing;
  a reviewer runs a runnable check, or names it, before blocking.
- `model-dispatch` (L51): the review ladder matches that reviewer rule.
- `operator-defaults` (L57, NEW-1): drop the dead "kernel Loop cadence" references; a stage that is
  hard to review in place gets its own run dir.
- `session-handoff` (R49): check in-scope hosts for a newer handoff before choosing one.

## W51 backlog pass: three edits by Sol and Neon consensus

- Owner, 2026-12-11: 「要做事也 不是又拖到下週」, 「和ＳＯＬ＋ＮＥＯＮ共識」. Sol drafted, Gemini Neon AGREE on
  each diff with the row's fail-today case.
- `maintenance` (L32): the monthly review lists project-level standing `allow` grants and records
  keep or remove with the owner.
- `session-handoff` (L21): a second full catch-up in the same run dir writes its own subfolder, so it
  does not overwrite the first `catchup.md`.
- `using-decision-tree` design reference (SW-3): a practice clip starts from one playable sample,
  with one review round unless the user asks for more.

## bot-watch extension 0.3.26: revert the per-send tab of 0.3.25

- 0.3.25 answered `sent` for three dot messages that never reached the dot: the send tab was closed as soon as the message showed on the page, before it went out. 0.3.26 restores the 0.3.23 send path (the managed tab). The per-send tab comes back only with a check that the message reached the server before the tab closes.

## bot-watch extension 0.3.25: each send uses its own background tab

- Owner, 2026-12-11: one tab to read, separate tabs to send, closed after, all in the background. A send now opens a background tab in the `bot-watch` group, waits for the page to load, sends, confirms and closes it. The reading tab is never typed into, a fresh composer is always empty, and two sends never share a composer. A second sender waits up to 20 s for the first instead of answering `busy`.
- Checked: two concurrent sends to the dot both returned `sent` (3.0 s and 3.4 s, seq 1892 and 1893); Chrome's tab list after equals the list before; the front app stayed Herdr in all 80 samples. Not checked: a grok send on this path.

## bot-watch extension 0.3.23: a dot message with a URL is sent

- ChatGPT turns a pasted URL into a link a moment after the paste: the line breaks change and a globe icon (contenteditable=false) appears. The dot send read both as an edit and answered `edited`, so every message with a URL failed. It now compares the text without line breaks and does not count the link icon as an attachment. Checked: a real send with a URL returned `sent` (seq 1881); the same text failed before.

## bot-agent-watch 0.21.5, bot-watch extension 0.3.21, using-bot-agents 2.2.2: sends no longer wait for the owner or a draft

- Owner, 2026-12-11: several sessions send at once, and a refusal while the owner looks at the tab only made agents fall back to codex-cu, which sends anyway. The grok and dot sends no longer answer `owner-viewing`; only learning a bot name still waits.
- A leftover draft or file chip is cleared before every send instead of answering `draft`. A paste that fails (`not-pasted`, `edited`, `no-submit`) is cleared at once, so it cannot block the next send.

## bot-agent-watch 0.21.4: the mod's bawctl copy has the probe subcommand

- a205d42 added `probe` to `skills/using-bot-agents/bridge/bin/bawctl.mjs` but did not run `scripts/sync-mod-core`, so the copy in `mods/bot-agent-watch/bin/` lacked it and the byte-identity check failed. Synced; version bumped so the marketplace ships it.

## kernel 4.60.1: stage 3 acceptance follows the risk rule; delivery separates readable from received

- Second-seat review (Sol, BLOCK K1, K2) of 4.60.0. K1: "a non-author seat accepts the work" put an
  independent seat on every non-trivial change, against `judgment-rubrics` §2b (the author's executed
  check is the whole bar for a reversible edit). K2: stage 4 required a receipt from the recipient,
  with no exit for a channel that has none.
- Kernel (solid and lean): "`judgment-rubrics` §2b sets who accepts the work". Wording review by Gemini Neon: BLOCK 1, NIT 4, all applied.
- `using-decision-tree` §Four stages: §2b picks the accept seat; delivery output is "readable at the
  named destination", plus a receipt where the brief or channel provides one; a missing receipt is
  recorded as missing and the wait stops within the `operator-defaults` §Long loop budget; a dial is
  named only when it changes seats, check depth, delivery, or budget, and never lowers the
  acceptance bar; the persona finding is limited to factual questions.
## delegation-templates: dispatch brief protocol v1.3 is the default brief

- Owner, 2026-12-10 and 2026-12-11: 「他寫的好我可是想取代目前 內建的 breif」, 「版本套用、升級 換掉目前的預設版本」.
- `delegation-templates`: six dispatch states (sent, started on task, delivered, commander receipt,
  worker confirmed, accepted), a pre-dispatch check, one copyable v1.3 brief (DELIVER and FIRST
  lines first, ACCEPTANCE A/B/C with ORDER, PRECHECK), the five task types as `TYPE` lines (§1–§5
  kept; §5 still names both verdicts), worker delivery and commander receipt formats, two real
  acceptance examples. Frontmatter unchanged. 28 trade-offs and 6 removed clauses are listed in
  `.workflow/202612111930-brief-v13-default/notes.md`.
- `bol-prompt-gate.sh`: the reject skeleton is the v1.3 brief (W50 M7, M7-hook).
- Draft: Sol. Semantic seat: Gemini Neon, DISAGREE (5 BLOCK) then AGREE after fixes. Real run on
  this host: a brief without ACCEPTANCE and REPORT was rejected with the v1.3 skeleton; a v1.3
  brief passed the gate and a haiku worker returned the checked sha256.

## W50 retro rule changes: full owner-message sweep, route outcomes before a blocker, two router rows

- Owner, 2026-12-11: 「你們共識就好啊」 for the W50 exact diffs. Consensus: advisor and Gemini Neon
  (semantic seat named by the owner: 「語意找 neon or flash high 吧」), AGREE 4/4; Sol signed the
  retro report that carries them.
- `retro-agenda` §3: every candidate from `resume_pack.py` USER_FILTERS goes to `agy-flash` for a
  per-message author and signal judgment; machine classes are hints only; each host and CLI is
  reported as read, proven empty, or UNCONFIRMED, and a missing source never counts as 0.
- `operator-defaults` wait rule and `wakeup-idle-gate.sh`: before reporting a blocker, name each
  installed tool or skill route that could advance the task with its result or the reason it
  cannot be used; the first idle wakeup in a streak injects that prompt.
- `skill-router-table.tsv`: two rows route "dashboard 太陽春/很爛" and multi-seat discussion asks to
  `using-decision-tree`.
- Real-system check on haiku: the dashboard line logged a router hit (old table: none), the W50 D04
  line logged none; a `/loop` session's first `noop:true` wakeup logged streak 1 allowed and the
  route prompt reached its transcript.
- Held: M7 and M7-hook ride with the v1.3 default brief.

## kernel 4.60.0: four stages with one decider each; using-decision-tree §Four stages

- Owner, 2026-12-11: build the session opener into the kernel, and make the 黃金四步流水線
  generic: 「我把很多事情用 mbti 去簡化過 我想更有效率、泛用」, 「用字要精準、確實」.
- Kernel (solid and lean): non-trivial work runs in four stages (diverge, decide, build and verify,
  deliver); one decider per stage; a non-author seat accepts the work; a handoff passes the right
  to decide and the receiver restates goal and scope first. Also: keep "attempted, unverified" when
  the tool for the check fails; move every open in-scope item forward each round; a complete
  solution in the least new code; four lenses (100x faster, half the code with no regression,
  fixed bugs as property tests, implicit invariants proved or given a counterexample) are viewed
  and reported, never built unasked.
- `using-decision-tree` trunk §Four stages: stage table, a blind-spot check before each handoff
  (MBTI function names as a memory aid only), four task dials from the MBTI scales read as
  continuous task demands, handoff rules, no personas for models; `references/map.md` §Stations
  by stage. `artifacts-rules` Quality names the Awwwards, Webby Awards, or FWA bar.
- Basis: 30 ideas from five isolated frames, four research tracks (MBTI scales are continuous, not
  types; function stacks lack primary support; persona prompts do not raise accuracy; self-review
  fails without external feedback; closed-loop handoffs cut errors and delay). Wording review by
  Gemini Neon: BLOCK 11 items, then PASS.

## session-title-sentinel applies the title itself

- Owner, 2026-12-11: 「但我真的很需要他提醒ＣＬＩ 更新標題」. The reminder fired (3 times in one session)
  but the rename never happened: the local path needed `claude-agent-sdk`, never installed on this host, and
  the cloud path needed the model to call an undocumented API with the OAuth token.
- `session-title-sentinel.sh`: a title written to `~/.local/state/agent-hooks/<session>/title-next` is applied
  on the next prompt as `hookSpecificOutput.sessionTitle`; the reminder now gives that exact command.
- `session-titles.md` §Runtime control: one path for Claude Code, the `title-next` file. The SDK and cloud
  `PUT /v1/code/sessions` steps are removed.
- Verified 2026-12-11 on Claude Code 2.1.341 with haiku sessions: a queued title, a model-written title, and a
  title the model wrote on its own after the 12th-prompt reminder were each applied (`custom-title` rows), and
  the owner saw each one in the claude.ai Claude Code widget through Remote Control.
## bot-agent-watch 0.21.3, bot-watch extension 0.3.20, using-bot-agents 2.2.1: ship the 12-10 fixes

- These fixes reached main after 0.21.2 without a version change, so `claude plugin update` kept the old mod
  and the extension reported 0.3.19 for both old and new code: afe5be9 (dot sends no longer report
  unconfirmed or leave a chip), 6952ac6 (simpler watcher and statusline paths), 7241a5a (wait for a busy
  send slot), c112ce0 (serialize tab admission, check ownership), dfaaeba (return idle Grok tabs without a
  watch). No code change in this entry; no tag.
- Not verified: a live send and an idle-tab return on the redeployed bridge.

## claim-evidence-gate removed

- Owner, 2026-12-11: 「你寫的完全垃圾 他有夠會誤判很多事 影響到其他 hook 運作 所以刪除」. The Stop hook
  `claim-evidence-gate.sh` (completion and absence claims, owner hand-back, reload ask, page-live, resume
  recap) is deleted.
- `scripts/deploy.sh` no longer installs or registers it; it removes the file and every Claude `settings.json`
  and Codex `hooks.json` entry that runs it, drops the agy plugin's Stop entry, and fails when the file or a
  Claude entry is still present. `scripts/install-cursor-hooks.sh` removes the Cursor entries and wrapper;
  `cursor-adapt.sh` loses its branch.
- `context-ledger.sh` and `evidence-tokens.sh` stay; their evidence tokens now have no reader.

## bot-agent-watch 0.21.2: `open` folds the band; the status page gets its own button

- Owner, 2026-12-09: 「[ ▸ open ][ ✕ close ] open <fold> 應該是這樣吧？ 你目前這樣很讓人誤觸」. Every band's
  `[ ▸ open ]` is its own fold (`mods/README.md` rule 14); this band had no fold and used the word for
  "open the status page in Chrome", so pressing it took the owner's screen.
- `open`/`fold` (`o`) now toggles the band to its title bar, and the choice is stored
  (`bot-agent-watch.fold`, read at `session.start`) as in `quick-say` and `agent-should-know`.
- The status page moved to its own `[ ⧉ page ]` button (`p`); `/bot-agent-watch` still opens it.
  The empty-band hint names the new key.

## bot-agent-watch 0.21.1: close the band; a first read sets the read age

- Owner, 2026-12-09: 「[ ✕ close ] 按了沒反應啊」. `x` set `hidden` and the redraw guard (`register.ts:424`) threw the flag away: it wanted `bridge === 'ok'`, no stale read and no poll error. A band with no bot row has nothing to be stale about, so `close` was undone by state that could not be news.
- The guard is now `s.hidden && !rows.length`; a session with no bot cannot be interrupted by its own header, and `send` / the command still show the band again. `watched` is the bridge's watch count (it was 2 here while this session talked to none), which the old guard read as "something is watched, so a read age matters".
- `poller.digest` sets `readAt` on every ok read, before the `no-messages` early return. A tab that answers with no message used to leave `readAt: null` forever, so `--check`-like reads and the band's "no page read yet" never moved. Live: `readAt: null` with `ext: connected` and no tabs, before the fix.


## session-recall removed

- Owner, 2026-12-09: 「session-recall 刪掉吧 稍早有提過想改做 activity 為概念 這個就先不用了」. The mod (last 0.14.4) is deleted from `mods/` and the marketplace; its replacement is a separate design built on an activity concept, not started here.
- Reason found the same day: a new chat session with all mods loaded idled at 138% and 141% of one core (two 120 s windows). Turning off only session-recall gave 84%, only tmux-agent 38%, only bot-agent-watch 131%, and all three off 0% (one 30 s sample each). Its 500 ms poll (`register.ts:683`) lists and sorts the ask dir even with nothing pending.
- Releases that already contain session-recall keep it; the removal reaches a consumer only when it moves to a release after this one. Installed copies stay until the owner uninstalls them (`/plugin uninstall session-recall@agent-scripts`).
- `agent-should-know` carries its own copy of the cell-width helpers; only a comment named session-recall as their source.

## bot-agent-watch 0.21.0 + using-bot-agents 2.2.0 (extension 0.3.0): review fixes

- Owner, 2026-12-08: 「有給 sol + neon + advisor review 過 ＋ 給建議嗎？」「L0 - L2 有跑嗎？」. The push of a25253d skipped L1; four reviews then ran on f9badb7^..a25253d (sol, agy-neon, L1 code-reviewer, L1 silent-failure-hunter), all BLOCK. Triage by root cause: `.workflow/202612081200-bot-agent-watch/TRIAGE.md`.
- Send: the receipt is written before the click (`in-flight`, read back as `unconfirmed` after a stop); refusals are not kept, so the same request can go once the reason is gone; no requestId means target+text; a bad requestId is refused. The owner's view is checked again before every paste, and the page refuses while visible; unsend never clears a visible tab. Managed tabs are the ids the extension made (storage.session), not any tab in a group titled bot-watch.
- Poller: an old and a new read overlap only at the head of the new one (the same text again is a new turn); an empty first read no longer deafens a watch; settle needs every message unchanged (and 20 s for a window with an empty message: a page still filling in after a load repeated a reply live at seq 60–63); a last user message counts as waiting for 5 min only; the send anchor is normalized as the page reads it; a reply over 2000 characters is marked `cut`. Events and the cursor they move are one commit, recovered at start (no lost, repeated or reused seq); a bad log line is skipped. Dots rotate and a closed dot tab is reopened; goto falls back to the URL whenever a click misses; duplicate names follow every matching bot; every visit ends with a read; a page stuck loading for 60 s is reported; `/events` carries `readAt` and `pollError`.
- Mod: one tick's wakes go out as one prompt, kept in the store until delivered and replayed after a restart; the cursor stands before the first send; a header always ends with `｜`; a pre-tagged text must carry this session's tag or `[w:*]`; the band's read age is the bridge's last page read, it shows poll errors and the bridge's per-bot status, and reopens when the bridge fails; bot names are cleaned; one bad event no longer drops its batch; a restarted bridge log resets the cursor.
- CLI and install: `bawctl wait` follows the bot of the send's seq and exits 4 after 60 s of bridge or extension failure; error states exit 1; a client timeout reads `client-timeout`, not `bridge-down`. `install.sh` dies when the extension does not come back on the new version, removes stale files, retries bootstrap, finds a missing node; `--check` exits 1 on drift, an unloaded LaunchAgent, a missing LaunchAgent node, or no answer.
- L1 round 2 (both BLOCK on one residual, plus FIX items): a page that had messages and now parses to none reports `stuck` / `no-messages` after 60 s and stops counting as a fresh read; a sidebar that does not parse shows as `pollError: sidebar: …`; a send with no extension linked answers `ext-disconnected` and keeps no receipt (a receipt write failure answers `error`, and frees the send lock); a working bot first seen with no user message in its window baselines the whole window; the band warns about read age only while something is watched (`/events` returns `watched`); `in-flight` reads as outcome unknown. The claim that a lost `watches.json` restarts seq at 1 was checked and is false (start-up takes the log's last seq).
- L2 round 1 (sol BLOCK, neon PASS, advisor): restart replay moves the cursor past the stored wakes first and sends them as one prompt; an `unconfirmed` send (cut off, or restarted mid-send) still watches its reply; clearing the composer after a click answers `unconfirmed`, not `not-sent`; one dot is watched at a time (`one-dot-only`); a pending batch left by a failed append is flushed before the next commit; `bawctl wait <sid8> <seq>` from a reply's seq waits for the next reply; the challenge words count only on a page with no conversation; a failing sidebar read is reported after 60 s in a row (live: it fails for a moment 5 times in 6 min); `install.sh --check` exits 1 when the extension is not on the deployed version.
- L2 round 2 (sol BLOCK): a send cut off by a stop or a timeout watches and anchors in one run (the in-flight receipt holds sid and text until recovered, once); a state with two dots keeps the first; a failed append is flushed on the next tick; a cut message (over 2000 characters) carries a hash of its whole text for identity and settle; only the composer node it pasted into is cleared; `bawctl watch` exits 1 on `one-dot-only` / `open-failed`; `bawctl wait` reports unreadable log lines at timeout; `install.sh` fails when an earlier deployment's extension does not reconnect, and a reload must show a new link generation; a refused restart replay keeps the other stored wakes.
- L2 round 3 (neon PASS, sol BLOCK; the gate stops at its cap and goes to the owner): a cursor saved before the hash still matches the same long reply; install.sh takes version, generation and pid from one health answer and the pid must be the LaunchAgent's; a recovered send keeps its seq on the receipt; a batch left by a failed append is written while Chrome is away. These last fixes were not reviewed.
- L1 round 1 fixes (ledger `.workflow/202612081200-bot-agent-watch/LEDGER.md`, B1–B3 and F1–F9): `/events` reports the log's last complete seq while a batch waits to be appended, never one its log has not reached; two messages compare equal when `who`, `at` and `text` match and either side has no `h`, so a 0.20.0 cursor no longer re-emits a >2000-character reply; a dot bot article with no `.message-bubble-content` reads as `rendering`, so the 60 s `stuck` rule speaks. The mod writes `lastWake` and `sentAt` again (band `✦ new reply`, newest first) and a type check over `register.ts` ran by hand with tsc 5.9 in review (no repo script runs it); a handler error stops the batch at the failed event instead of advancing the cursor past it; an accepted wake is kept in memory before the store write, the third refusal in a row toasts (a rejected submit counts as one), the band shows `wake pending`, and a stored cursor that is neither a number nor `{end}` is replaced once with its `seq` and one toast, so the mod reads again. Managed tab ids moved to `chrome.storage.local` and a closed tab's id is pruned (no adoption, no close by group name). A first read of a never-baselined target that finds no message reports `stuck`/`no-messages` instead of baselining `[]`; a sent text not found on the page reports `status: send-not-seen` before the baseline. Wording: a `draft` is not called the owner's, the paste left in the composer is named, and a `[w:*]` send says a broadcast reply wakes only sessions that already talk to the bot. `install.sh` no longer exits silently when `health` or `launchctl print` fails under `set -euo pipefail`.
- L2 round 4 (sol BLOCK, one row; owner design): the first read no longer guesses the baseline from the page after a send. The extension waits up to 6 s after the goto for the transcript to be ready, then reads the transcript in the same synchronous step before the click and returns it with `sent` (and with `unconfirmed` when the click ran but the page did not confirm within 8 s); a page still loading after the 6 s is no usable sample, not a refusal — the send still goes out with no sample and the poller falls back to its anchor guess. The bridge hands it to the poller in the same commit as the sent event, and only a target with no cursor takes it. Two sends before the first read, identical text or not, no longer hide the earlier reply. No sample, or a cursor already set, keeps the previous anchor guess and its `send-not-seen` report.
- Verified on the real system (stand-in evidence, not real-system proof): install.sh and `--check` exit 0 with extension 0.3.0; goto by a wrong name fell back to the URL; a closed dot tab came back at the next tick; `kill -9` of the bridge mid-send, then the same requestId: `unconfirmed` replay, one message on the page, one reply; haiku with the 0.21.0 mod: idle wakes 1 and 2, a spoofed `[w:deadbeef]` text denied, a task-only header `#bw-021｜` sent with seq 72 and its reply woke the session. Recovery of a pending batch and a torn log line checked against the real poller in a scratch dir.

## Rename: grok-bot-watch → bot-agent-watch 0.20.0, using-grok-bot-app → using-bot-agents 2.1.0

- Owner, 2026-12-08: 「mod | skill 也要改名也 我們同時支援多個 bot 也」 (names proposed by the owner earlier: 「bot-agent-watch? using-bot-agents ?」).
- Tool `mcp__bot-agent-watch__send`, command `/bot-agent-watch`, band `bot agent watch`. The role file moves to `~/.claude/bot-agent-watch/roles.json` (env `BOT_WATCH_ROLES`), beside the bridge state.
- Hosts with `grok-bot-watch@agent-scripts` installed: `claude plugin uninstall grok-bot-watch@agent-scripts && claude plugin install bot-agent-watch@agent-scripts`.

## grok-bot-watch 0.19.1 + using-grok-bot-app 2.0.0: grok.com and the dot through the owner's Chrome

- Owner, 2026-12-08: 「是不是可以改監聽 後過網頁 https://grok.com/ 機制差不多 不用綁定 app」, 「我還想支援 gpt dot」, 「不要直接動人家ＡＰＩ」, 「共用 chrome」, 「我說用舊的改就好了」, 「上述的今天都要做完 做完整 驗過」; mid-turn 「我也想簡化 open 就開 extension local page 就好？」「watch 好象不需要吧？」.
- Run dir `.workflow/202612081200-bot-agent-watch/` (DESIGN-v1.md, FINDINGS.md; designs and reviews by sol and agy-neon).
- `skills/using-grok-bot-app/bridge/`: MV3 extension (pinned key, tabs in a collapsed `bot-watch` group, DOM reads only, sidebar-click switching, hidden-tab send) and a zero-dependency Node bridge (loopback WebSocket + HTTP, Host/Origin/`X-Bot-Watch` checks) run as LaunchAgent `com.ohyeh.bot-watch-bridge` by `install.sh`; `bawctl` CLI incl. `send` and `wait`; status page.
- The whole send gate is in the bridge: header, roles.json front/sandbox, one send at a time, requestId receipts bound to target+text, audit line.
- Listening is automatic: a send watches its own reply for the sending session; the poller follows any bot the sidebar shows working; the dot stays watched.
- Mod: CDP sidebar reads, app restarts and the watch/unwatch tools are gone; it reads the bridge's event log, wakes by `[w:<sid8>]` (ack-first, mid-turn parking kept) and adds a `send` tool; `[ ▸ open ]` opens the status page. Removed: `scripts/{ensure,send,sidebar,transcript}.mjs`, `grok-bot-tui`, `ops/grok-bot/send-nogate.mjs` (the app-only override).
- 0.19.1: the wake keeps the bot's name inside the untrusted fence (push security review); outside it only the validated target id. The review's other finding (no bridge token) stays as ruled in DESIGN-v1: a same-user process reads any token file, web pages are stopped by the Host check and the `X-Bot-Watch` header, and the send gate lives in the bridge.
- Verified on the real system (haiku session, grok.com bot ＡＳＫ via a test roles file): idle wake, no wake for another session's tag, mid-turn wake in a tool result (two replies in one turn), bridge restart, status page; the sidebar scan picked up an unwatched working bot and reported its reply; agy-flash skill-only send + `bawctl wait`; gate under the real roles (not-front, bad-header, 403 without the header); 31-minute rotation soak (128 switches, 125 by click) with one Chrome restart.

## Kernel 4.59.0: the trust clause

- Owner, 2026-12-04: 「反正我需要 [the passage] 在 kernel 裡 你們討論怎寫」, then 「討論好共識就ＰＵＳＨ＋部署」.
- Source: an X post (`Sukiea1008`, 2026-12-03) that proposes a five-sentence trust passage for AGENTS.md; run dir `.workflow/202612040310-ai-trust-clause/`.
- `global/CLAUDE.md` = `global/AGENTS.md` §Execution, and `global/kernel-lean.md`: a new bullet renders all five sentences (trust, earn it, no careless work, no effort-saving skips of required reads, checks or steps, excellent beyond a pass) with a scope guard (improve within the requested scope). It is an addition on owner instruction and retires no line; the finish-and-verify and minimum-complete-solution bullets stay as they were.
- Review: advisor, then gpt-6.2-sol medium over two rounds (round 1 rewrote neighbouring rules and dropped two sentences; round 2 agreed with edits inside the new bullet only).

## DIR-WEB: overlay tracking wins; previews keep project history clean

- Owner, 2026-11-30: 「處理乾淨啊」 for backlog row `20261130T123911Z-overlay-tracking-vs-taste`.
- `design.md` §Web craft overlay: under DIR-WEB, zero the printed `--display-tracking` (and `--display-tracking-xl` when printed), keep the rest of `:root`, override other negative heading or body tracking in page CSS (an exception to the member's page-CSS limit, never a kit edit), and the direction stage writes this into DESIGN.md.
- `design.md` style pick: preview `start.mjs css` runs use a scratchpad `--history`; live check kept the project history sha unchanged (a955c9dd6d8c).
- Builder probes (haiku dry runs): without the rule in DESIGN.md the builder kept the printed tracking and added no page CSS; with it, it ships 0 and a page-CSS override.
- Review: agy-flash and sol over four rounds, then advisor, on patch 7297bce132c6.

## W49 concept cards: four strengthenings

- Owner, 2026-11-30: 「這些看需不需要加強吧」, then 「改，和 flash + sol + advisor 共識 審完直接 commit」 and 「改到好才 PUSH 部署更新」.
- Source: 203 cards (收錄 2026-11-27..29, `agent_automation` origin/main `c490d97`); run dir `.workflow/202611301930-w49-cards/`.
- `maintenance.md` §4 (`pretest-kill-conditions-placebo`): a rule A/B writes its pass condition before the run and adds a same-length neutral arm the rule must also beat.
- `using-decision-tree` §Changing the tree (`skill-handoff-graph-test`): adding or merging a flow station updates `chain.tsv` in the same change.
- `design.md` member table (`design-guide-prompt-ab`): a DIR-WEB candidate is compared with the current member in fresh sessions on the same frozen brief, assets, model and DESIGN.md; a REV-WEB candidate audits the same frozen build.
- `map.md` New feature row (`adr-after-implementation`): the closing report names any decision first made during implementation that meets all three `domain-modeling` ADR criteria.
- Fix to the DIR-WEB style pick: the deal takes `--page` or `--trade`, and the previews use the first pairing whose fonts the overlay permits, also on place pages (a cafe deal printed banned Bricolage Grotesque first).
- Review: agy-flash and sol over three rounds, then advisor, on the same patch.

## using-decision-tree: DIR-WEB style pick before the build

- Owner, 2026-11-30: integrate a Claude Design tips video ("十個做法") into `using-decision-tree`. Its source is likely the Anthropic post by Nate Parrott (tips "Ask for ten options, then remix" and "Tell Claude what it should look like").
- Gap: DIR-WEB (`design-taste-frontend`) deals three palettes and takes the first, so the user never sees a style before the build. `impeccable` already lets the user pick a direction.
- `references/design.md` §Contracts: for a new web page whose brief names no look, deal once from a scratchpad against the project's history, show the three palettes as isolated hero-only previews, and write the pick into DESIGN.md for the builder. No fanout, no Gate 0, no new round.
- Not added: a "let it ask" line for DIR-WEB. Its `copy-voice.md` says a thin brief is no reason to stop, and unclear acceptance already routes to `unknowns-discovery`.
- Review: agy (`gemini-4-hydrogen-high`) BLOCK then PASS over two rounds; advisor post-review fixed the pairing, brand, history and precedence holes.

## Ecosystem cleanup: fake-based tests removed in all three repos

- Owner, 2026-11-28: 「我針對的不是只有 TAT 而是體系內這些 ｍｏｄ 跟 skill 衍生的腳本、測試都是」.
- agent-scripts: every `scripts/test-*`, `scripts/run-layer0-tests.sh`, `mods/*/tests/`, `skills/codex-cu/scripts/test-codex-cu-proxy` and the `using-grok-bot-app` `*.test.*` files are deleted (30 files). `deploy.sh` no longer runs a layer0 test list; `check-rules-invariants.mjs` (reads the real rule files) stays.
- TAT v0.57.3 deletes its unit, contract and smoke suites (83 files) but `test-version-sync-smoke`. context-mode-local-insight deletes `test/` (5 files).
- Docs that named a deleted test now point to the real-system check. All three `AGENTS.md` carry §Verification.
- Real e2e of the 880e983 gate on this host, cheap model: three `agy-flash` assigns allowed, the fourth assign and a Bash `hc run … claude --model haiku` denied (`deny-workers` in `host-load-stats.jsonl`), allowed again after the three were stopped.

## Real e2e on a cheap model; fake-based tests and the shell tokenizer removed

- Owner, 2026-11-28: 「smoke 只是 fixture， 為啥不刪 浪費人力」「你都知道為何不改 不刪整個相關體系的垃圾腳本、ＳＭＯＫＥ、ＦＩＸＴＵＲＥ乾淨 不改專案規範」「我們追求的真實的 e2e 可以用便宜模型測啊」.
- `host-load-gate.sh` is back to the 880e983 version (126 lines, one regex for a shell launch). The round 2 and 3 tokenizer (366 lines) is gone. Its gaps are a `shortcut:` comment.
- Deleted: `scripts/test-deploy-check.sh` (fake gh, git, npx, agy, grok binaries and a fake HOME) and `scripts/check-host-load-gate-live.sh` (it set a knob the gate never reads).
- Rules: project `AGENTS.md` §Verification, `judgment-rubrics.md` §2 and the delegation IMPLEMENT template now say: prove a live-system change by a real run with workers on a cheap model; no fake binary, socket or HOME stands in for it. The mutant requirement added in b37fcf9 is removed.

## host-load-gate round 3: a bash tokenizer replaces shlex; env children count only with the assign label

- Fixes the round 2 review of 351f2bc (VERDICT: BLOCK; `opinions/sol-posthoc.md` `## Round 2`, A-01, A-02 and A-04).
- A-01: the launch parser now has its own small bash tokenizer, because `shlex` lost which words were quoted, read a `#` inside a word as a comment, and never looked inside `$(...)`.
  - A quoted `;` is a word. A comment starts only at a word boundary, so `true # ; hc run codex` passes, and `hc run "codex" # it's a comment` no longer falls back.
  - The command word is judged after quote removal: `h"c" r"un" codex` denies. The bash prefilter strips quotes, backslashes and line joins first.
  - `$(...)` and backticks are parsed, also inside double quotes and in an unquoted heredoc body. A heredoc body is otherwise skipped.
  - Wrappers consume their option values (`env -u K`, `env -i`, `exec -a NAME`, `nice -n N`), and `--` ends them.
  - Help exempts only when it is the agent's whole argv (`hc run codex --help`), so `hc run -- codex -- --help` denies again, as at 505f9b4.
  - `--dry-run` exempts only among agent-tmux `start`'s leading flags (TAT `agent-tmux:4921`), so `start worker /repo -- --dry-run` and `start --model x --dry-run` deny.
  - `2>&1` no longer adds `2` to the program's argv.
- A-04: an `env` child counts only when `hc ls --json --label tmux-agent=assign` lists it. That label is the one the mod sets at TAT `workers.ts:833`; plain `hc ls` rows carry no labels. Agent-named children still count without a label.
- A-02: the cap counts the hc cores under this user's `XDG_STATE_HOME` plus `HC_SOCKET`. A core started with another `XDG_STATE_HOME` (such as a test core) is not counted. The machine is not scanned (a `shortcut:` comment in the hook).
- Tests: every fake-hc, fake-tmux and fake-load case of host-load-gate is removed from `test-jsonl-hooks-smoke` (owner: 「smoke 只是 fixture， 為啥不刪 浪費人力」). `scripts/check-host-load-gate-live.sh` checks the gate against the real hc: 15 launch cases at cap 0, then two real labeled children counted, an unlabeled env child not, and the count cleared after kill. The new gate passes 19/19; the deployed 351f2bc gate fails 5.
- Live, with the real hc on this host (`TMUX_WORKER_MAX=1`; the only worker is the mod-started, labeled codex child): every round 2 launch case exits 2, and the pass cases exit 0. Two real unlabeled `env` children did not count (exit 0 at cap 2; the 351f2bc hook counted 3). Once one carried `tmux-agent=assign`, the count was 2 and the hook denied. Both test terminals were killed and removed.
- A-03 (deploy): `retireScript` retires only an entry that runs the script (optional `bash`/`sh`/`zsh` with any path, optional `claude-only.sh`), and the post-deploy check uses the same test, so a `test ! -e …/compaction-cap-gate.sh` diagnostic stays. Checked with real jq on 15 entries taken from `deploy.sh` itself (8 retired, 6 kept, one mixed group); `test-deploy-check.sh` seeds the diagnostic, and a mutant with the round 2 `contains` match fails it (`FAIL assertion: test [] = [...]`).
- A-06 (rules): `model-dispatch.md` keeps the runtime line only for result.json, `await` and `tell` work; remote starts go to `start-ssh` and multi-worker work to its own script, never `assign`. TAT 0.57.2 adds the same exception to the router's COLLECTOR step.
- Rules from owner corrections (W49-40, -42, -43, -44): Sol is the L2 seat, not an implementer; a word with two referents is matched to what the same message pasted; a live-system change is verified on that system first; a "fixed" claim replays the reviewer's counterexamples on both versions, with a mutant for a matcher change.

## L2 post-hoc fixes: deploy retires every spelling of a retired hook; consensus-gate stays on tmux; catch-up child model

- Review: `.workflow/202611281120-herdr-first/opinions/sol-posthoc.md` (VERDICT: BLOCK on f2f332f..505f9b4). Owner: 「要跑啊」.
- A-03 `deploy.sh`: `retireScript` drops every settings.json entry that names `compaction-cap-gate.sh`, in any event and path spelling, and the script is deleted only after the settings rewrite succeeds. `test-deploy-check.sh` seeds three spellings (explicit `bash`, absolute path, Stop event) and an unreadable settings.json, which keeps the script.
- A-05: `consensus-gate` and its two archive copies keep `runtime: tmux/<profile>` in the assign brief, so the mod starts a tmux worker that `await` finds. Live check: a real `mcp__tmux-agent__assign` with that line returned a tmux collector receipt; without it the mod returned an hc receipt (t7m).
- A-06 `model-dispatch.md`: with the mod, keep the runtime line for work that needs result.json; the worker-cap text names per-command judging, every core, and agent or `env` children. TAT 0.57.1 carries the matching skill text.
- `session-handoff`: the Claude Code catch-up child runs on a cheap, fast model the main session picks (owner 2026-11-28: 「讓 main session agent 決定 用便宜、快速模型就好了吧」). Two live catch-ups took 16 minutes each, about 90% model time, 140k output tokens each.
- Live hc checks of the new gate (no fake hc): with t7m live and cap 1, `hc run "codex"` and `echo --dry-run; hc run codex` exit 2; `printf '%s' 'hc run codex'`, `hc run --on mini codex`, `hc run echo codex`, `hc ls` exit 0. A real second core (`HC_SESSION=gatecheck`, an `env` child) made cap 2 deny; the deployed old gate allowed it.

## host-load-gate: per-command launch parsing; every hc core counted; only agent children count

- Fixes review findings A-01, A-02, A-04 and A-07 (`opinions/sol-posthoc.md`, VERDICT: BLOCK on the pushed gate). Owner: 「要跑啊」, 「該做就做不是等我同意 別耍白痴了」.
- A-01: a Bash line is split into commands (`;` `&&` `||` `|` `&` newlines, subshells) with Python's `shlex`, run by `/usr/bin/python3` (the interpreter `cursor-adapt.sh` already uses). Each command is judged by its command word, past `VAR=x`, `if`/`then`/`do`, `env`/`nohup`/`exec`, and into `sh -c` (also `-lc`) and `eval`. For `hc run`, hc's own options end at the program (`--name --cwd --on --label --parent --timeout` take a value; `--` ends them). `--on` exempts only as such an option, and one quoted string is read as a shell line. `--dry-run` exempts only the agent-tmux command that carries it. An agent with `--help`/`-h`/`--version` only prints, so it passes. Quoted text and printf/echo arguments no longer count. A line with an unbalanced quote (for example an apostrophe in a heredoc), or a host with no `/usr/bin/python3`, falls back to the old whole-text match.
- A-02: the worker cap sums live hc child workers over every local core: `${XDG_STATE_HOME:-~/.local/state}/herdr-core/<name>/<name>.sock` (not the holder socket beside it) plus `HC_SOCKET`, counted once when it is one of those. Each socket is probed first. A globbed core is queried with `HC_SESSION` and `HC_SOCKET` set together, because hc refuses a pair that disagrees; the `HC_SOCKET` core keeps the caller's session.
- A-04: an hc child counts only when its program is an agent CLI (`claude-code`, `codex` and `antigravity` are seen live; `claude`, `agy`, `grok`, `gemini` and `cursor-agent` are also listed), or `env` (an assign worker while it starts). npm or node dev servers no longer fill the cap.
- A-07: the `test-jsonl-hooks-smoke` success line now says that recall keeps the count and does not escalate at 25, which matches its assertions.
- Not counted (shortcut, in the hook): `hc run <template> "task"`, because the template file names the agent. A heredoc body is still read as commands, so it can over-block.
- Tests: every A-01 case from the review is in `test-jsonl-hooks-smoke` at a full-cap fixture. The 漏攔 cases deny with exit 2, the 誤攔 cases pass, and the remote and real dry-run controls pass. A second real listening core socket holding 3 workers denies, the workers in both cores are summed, and a core named by both `HC_SOCKET` and the glob counts once. Three npm/node children pass; three agents deny. Run against the old hook (before the `bash -lc` and dedupe cases were added), the same smoke failed 19 checks.

## using-decision-tree: deep-research is the research default; unknowns-discovery and wayfinder hand fact gaps to it

- Owner 2026-11-28: 「這個好像要加入體系跟 /using-decision-tree + /unknowns-discovery + /wayfinder 相關」, then 「要做啊靠杯」.
- `map.md`: the research row names `deep-research` (parallel subagents, no Workflow opt-in); `haiku-research-round` stays for a user who opted into a workflow. The feature flow sends a fact gap from `unknowns-discovery` to `deep-research` and back; the wayfinder flow runs it for a slice that needs outside facts.
- `loops.md`: research bypass and the research station name `deep-research` first.
- `chain.tsv`: `unknowns-discovery` names `deep-research` as a next station; new `deep-research` row returns to the station that asked.
- `unknowns-discovery` Exit: `deep-research` first for a fact nobody in the session holds.
- `skill-router-table.tsv`: 深入／深度／全面／多角度／多方 + 研究／調查／比較, or `deep research`, nudges `deep-research`.

## deploy: context-mode registers agy before the runtime symlinks; deploy-check no longer runs the host's agy

- `install-context-mode-dir.sh`: `agy mcp add` now runs before the `~/.codex` and `~/.gemini` symlink loop. On a host with agy but no `~/.gemini` yet, agy created the directory after the loop, so the first run left `~/.gemini/context-mode` unlinked and the check failed.
- `test-deploy-check.sh`: an inert `agy` stub sits first on the fixture PATH, as the fake `grok` does. The host's real agy wrote `~/.gemini` into the fixture HOME mid-seed, which failed `seed context-mode`, the baseline `--check`, and the `[hooks]` agy plugin.json check on any host with agy installed (also at f2f332f).
- Verified: `test-deploy-check.sh` exit 0 (`deploy-check OK`); it was exit 1 at f2f332f and 07ec294.

## hooks: no compaction cap

- Removed `compaction-cap-gate.sh`. At 20 compactions it blocked all work except the handoff. Owner 2026-11-28: 「現在還有限制上限嗎？ 如果有 記得拿掉了 這樣會影響到我們長任務觀測」「拿掉了啊 我們 handoff 優化了那麼多」.
- `compaction-recall.sh` keeps the prompt replay and the `Compactions in this session: N` line. It no longer prints the ESCALATION line, and `AGENT_HOOKS_MAX_COMPACTIONS` is gone.
- `deploy.sh` deletes the installed gate, retires its `PreToolUse` entry in `~/.claude/settings.json`, and fails if either is still there.
- Tests: `test-jsonl-hooks-smoke` checks that 25 compactions keep the count and print no escalation or handoff order.

## kernel 4.58.0: worker order is built-in mod path, else hc, else tmux; the worker cap counts hc and tmux

- Owner 2026-11-28 「我想把 kernel 一些規範改成 herdr first 沒有才走 tmux 你幫我梳理一下 mod + skill」「1 2 3 都要做」「有內建的的路最優先 因為有 mod 的可能 mod 又很多種 所以先確認」.
- Kernel (both runtime files and kernel-lean): the delegate routing line names the worker order: a built-in mod path first, else hc (herdr-core), else tmux. No new kernel line; 189 lines.
- `host-load-gate.sh`: the cap of 3 workers per host now counts hc and tmux together (`TMUX_WORKER_MAX` still sets it). An hc worker is a live row of `hc ls --json` with a `parent` (assign passes `--parent`, and a hand `hc run` from an hc terminal sets it by default; top-level sessions have none), an address with no machine prefix (a row with `/` runs on another machine), and a program that is not a shell (zsh, bash, sh, fish, as in the mod's `HC_SHELLS`; `env` counts, because an assign worker shows `env` while it starts). This counts mod-started and hand-started workers from every session on the host. The gate also checks a Bash `hc run` (or an absolute hc path) of an agent CLI; `hc run --on <machine>` passes. With hc missing, its core down, or `hc ls` failing, the gate counts tmux only. It checks the core socket first with the mod's own probe, because an hc command can start a core that is not running (inferred from `hc --skill`: "On Windows, `hc server status` never starts a core"). The deny text adds the hc stop steps: `hc kill <t>`, then `hc rm <t>`.
- `review-dispatch-gate.sh` runs `host-load-gate.sh` for mod assign. Settings hooks never fire for mod tools (TAT v0.46.16), so mod assign got no load check and no cap before; it gets both now, and a load warning goes to the mod as a note.
- hc reviewers are not tracked by `review-dispatch-gate.sh`: an hc worker leaves no `.v3` record, and its screen holds the brief, which names both verdicts. The header and `model-dispatch` say so; the review ladder covers hc reviewers by rule only. A gate branch for hc waits for phase 3 (hc collector).
- `model-dispatch` §4: pick the worker in this order: (1) first check which mod tools the runtime has loaded and use one, such as `mcp__tmux-agent__assign`, which picks hc or tmux itself (for hc follow the assign receipt, for tmux §COLLECTOR); (2) without one, start an hc terminal by hand; (3) else tmux through the proxy. The cap text names the hand `hc run` check. Work that needs result.json and the collector, a remote start, or a multi-worker script stays on tmux until phase 3; assign has no per-call backend choice, so such work goes through the proxy `assign --detach` route. Cap text, stop steps, follow-ups (`hc send`), and hook coverage updated. Seats and models are unchanged.
- `harness-diagnosis`: the hc worker marker for splitting sessions. Skills `delegation-templates`, `using-decision-tree` (map, design, chain, loops) and `focus-my-energy`: worker wording names the same order; the result.json lines are for tmux workers only, and a brief for a hand-started hc worker carries the `hc send` report line (same words as assign, so the `harness-diagnosis` marker matches). Shape C (proxy) applies only when a hand hc start does not fit.
- Tests: `test-jsonl-hooks-smoke` covers hc workers over the cap (assign, agent-tmux start, a hand `hc run`, and through the mod dispatch gate), hand-started, mod-started and env-starting children counted, shell children and top-level sessions not counted, `hc run --on` and `hc run "npm test"` not gated, hc absent, hc core down (hc is not called; a real listening socket and the real perl probe, not a stub), a failed hc listing, remote and finished hc rows ignored, and `TMUX_WORKER_MAX`. All host gate cases run on a PATH with no real hc. `test-review-dispatch-gate.sh` sets `HOST_LOAD_GATE=off`.
- `loops.md`: `consensus-gate` as a recipe waits with `await`, so it needs a tmux worker; with assign on hc first this path is untested.
- Not counted: an hc start from a non-hc terminal or with `--no-parent` (no parent). Counted although not an agent: a child server such as `hc run --bg npm run dev`.
- Not verified: a live mod assign on hc that the gate denies; the commander syncs `skills-lock.json` after the commit.

## antigravity-statusline: a window that has not started shows its full length again

- Owner 2026-11-28 「然後 agy status line 我說要修正的你們都沒做 有些顯示錯誤」.
- agy 1.5.18 sends `reset_time: 1970-01-01T00:00:00Z` for a quota window that has not started. The script copied it, so the line showed `3p: 0%` with no reset time (11-10 showed `3p: 0% (5h)`). Epoch 0 now maps to the full window (5h or 7d); a past or unparsable reset maps to none.
- Header comment: quota goes to `model_scoped` windows, not `rate_limits`.
- Orchestrator label: after `/model` changes the planner, agy keeps `model: "Orchestrator (Neon)"` in `settings.json` and stores the live planner in `.orchestrator.planner`. The line now shows `Orchestrator: <planner>` (and `▸ <executor>` when set) instead of the stale label. Owner's screen 2026-11-28: planner set to Claude Opus 5.5 (High), line showed `[Orchestrator (Neon)]`.
- Each render saves agy's payload to `~/.gemini/antigravity-cli/statusline-last.json`, so a wrong field can be traced to agy or to this script.
- Still open: the 2026-11-03 `Statusline error: command failed: signal: killed` on remote-44 (cause not confirmed), and the 2026-11-24 ask to follow model and CLI changes, which ended with no commit.

## kernel 4.57.0: restate the goal first; unfetched clones; deferred trials name a reminder

- Owner 2026-11-28 「所以比起加字…改既有句子，讓規則真的會被觸發」「當然 這也是優化 增強執行力、穩定度、強化現有能力」.
- Kernel (both runtime files and kernel-lean): the plan line on state-changing turns first restates the user's goal (W48 prep: the agent built a measurement inventory when the owner wanted friction cases, M3). M4–M6 were question turns, which this line does not cover; W49-14 stays open for them. The absence-claim line adds an unfetched clone (W48 retro §4 counted 123 cards from a stale local clone while GitHub held 148). No new kernel line; 189 lines.
- `maintenance` §3: a row that waits for a future case names what will remind the agent; with no reminder, run an authorized trial now if the case can be reproduced, else record the blocker and the next review (W48-11, W48-21, W48-23 were all "try at the next same-type task" and none ran).
- Dropped: a gate that blocks a negative claim built on truncated output. Both seats: the claim gate's negative class reached at most 2/7 precision (W49-3).
- Seats: sol and neon SIGN on the integrated diff; advisor agreed with the content.
- Not verified: a live session after deploy restates the goal before acting.

## model-dispatch: Argon out; Neon or Carbon for thinking and review; agy-flash for routine workers

- Owner 2026-11-28 「之後別用 argon 了可以刪掉 改用 neon 官方已經說要下架ＡＲＧＯＮ了 後續只有 carbon & neon」「Carbon…跟 neon 不相上下」「要用 neon or carbon 思考類、review 類 平時 ｗｏｒｋｅｒ agy flash 就可以了」.
- Best tier: fable, then `gemini-4-neon-medium`/`-high` or `gemini-4-carbon-medium`/`-high` (on par). A routine agy worker uses exec-tier Hydrogen (`agy-flash`). L1's agy review seat is Neon or Carbon, not Hydrogen. The low efforts are dropped: on the Artificial Analysis index Neon low scored 44 and Carbon low 54, against Neon medium 55.
- Evidence: Argon leaves Antigravity 2026-11-30 (antigravity.google/docs/models); `agy models` on local-mbp14 lists neon and carbon at medium and high. Research notes are in the W48 run dir (`carbon-vs-neon.md`, gitignored).
- `agy-argon` profiles removed on local-mbp14, remote-44 and macmini (backed up first). The skill-router dispatch keyword list names `carbon` instead of `argon`.
- Seats: sol and neon SIGN (round 3 for the L1 line).
- Not verified: whether Carbon draws on the same live Gemini quota as Neon.

## session-handoff: 前情提要 sends a first summary, then the full catch-up; batched live checks; quick-say 0.8.11

- Owner 2026-11-28 「然後 handoff 還是好久」, then on option b: 「b 先回 a 持續處理…理論上可以開始討論後續做啥 銜接啥」.
- Timing behind it: in one measured run, the first reply with content came after 1207.8 s, of which 938.8 s was spent waiting for the child. Script steps took 0–4 s, and model time was 84% of 26 timed runs (`handoff-latency.md`, W48 run dir).
- RESUME full catch-up: the main session reads only Current State Summary, Immediate Next Steps and Blockers/Open Questions, and sends a first summary labeled `handoff only, unverified` before it calls or waits on the child. In Claude Code the child runs with `run_in_background: true`, so the user can discuss next steps. Nothing is dispatched, written or claimed done before the full reply. The full reply says which next steps the evidence confirms or changes.
- R5 runs the checkpoint check and the due-item checks of R6 in one batch, each with a short limit, and keeps each check's own result; a timeout is `unverified (timeout)`.
- quick-say 0.8.11: key 5 asks for the same order.
- Seats: sol and neon SIGN.
- Not verified: a live 前情提要 run on each CLI, and whether agy and grok show the first summary before the child returns.

## unknowns-discovery: assumption check in the lens pass

- Owner 2026-11-28 「腦力激盪加一步 處理」. Source card: `ai-ideas-different-assumptions` (both W48 seats: try once).
- §2.1 lists up to three readings of the problem, each with an approach, the assumption it needs and a test that could rule it out. When two approaches share an untested assumption that could change the recommendation, it changes a constraint or finds a test that tells them apart (sol's text).
- Trial: the 11-20 us-options-terrain prompt 「怎麼規劃下一版 市場一直變」 was replayed with and without the step. With it, the self-check found two approaches judged by the same yardstick and redid one. Both runs ended with the same recommendation, so the evidence is weak (n = 1 each).

## retro-agenda §4: cards come from origin/main; every adopt or trial verdict gets a destination

- Owner 2026-11-28 「retro 跑了 可是！ 概念卡吸收、轉化忘了做了」.
- W48 §4 read an unpulled local clone and missed 25 cards that were already on GitHub. A card judged "try once" got no backlog row.
- Step 1 fetches and lists cards from `origin/main`; a failed fetch is `UNCONFIRMED` and never falls back to local files. Step 3: in the same round, each adopted or try-once card becomes one destination (exact diff, backlog row, or a trial run this round).
- Seats: sol and argon SIGN; advisor agreed.

## session-handoff: 前情提要 runs in one subagent on every CLI

- Owner 2026-11-27: 「我目的很單純 main session thread 保持乾淨、思緒清晰、不忘事」「那就推進啊 讓大家都可以正常的 handoff-resume 啊」「不是只有你正常」.
- RESUME First stage: the main session finds the handoff and run dir, starts one fresh native subagent (Claude Code `Agent`; Codex `collaboration.spawn_agent` with `fork_turns: "none"` and the main model; agy `invoke_subagent` `TypeName: "self"`; grok `spawn_subagent`), reads the `catchup.md` it writes (`references/catchup-template.md`), and checks it with `resume_pack.py --verify <child-log> <pack>/<sid8>`. New status line `delegated`; never `full`.
- `resume_pack.py`: `--verify` (every page of `user.txt` and `footprints.txt` must sit whole in one string of the child log; any CLI, `.zst`, nested JSON, `\r` dropped); agy `transcript_full.jsonl` and grok `updates.jsonl` are packed; pages are 8 KiB with 2000-character pieces, because agy `run_command` cuts output over ~9.9 KB in the middle. The claim gate's two paging copies match.
- Post-compaction pointer to the `catchup.md` the session read: Claude Code and Codex SessionStart(compact), grok PostCompact marker + PreToolUse, agy PreInvocation after a `CHECKPOINT` row (`.agents/hooks/catchup-recall.sh`). The asks-open snapshot in `compaction-recall.sh` is cut to fit the 10,000-character hook limit.
- quick-say 0.8.10: key 5 asks for the delegated flow.
- Evidence: child logs verified 5/5 (Claude Code, grok; 16 KiB pages) and 9/9 (Codex, agy; 8 KiB pages), every main log 0/n (`.workflow/202611271109-resume-context-cost/e2e/`).
- Not verified: a real compaction on Codex 0.172.0, grok and agy firing the pointer; whether a main session working from `catchup.md` makes fewer wrong turns.

## seat review folds for the Gemini import; session-handoff R6 lists due items

- W48 final seat round (sol, `opinions/sol-final.md`), folded without another round because each change only tightens:
  - `prep-for-meetings`, `match-my-writing-style`: before showing or handing off a result, omit private source details unless everyone who can see it is authorized; the voice card keeps traits and neutral sample labels, never private source text. Meeting gaps say "not found", "not checked" or "connector unavailable".
  - `focus-my-energy`: recommends agent-run work for delegation; starts workers only for tasks already authorized. At most three tasks; unknown free time gives estimates.
  - `unknowns-discovery` §2.1: a provisional recommendation; adopt a default only after any required decision or review under model-dispatch and the consensus ladder. A perspectives-only ask stops at the analysis. Open points are proposed as `wayfinder` tickets; tracker tickets need the owner's authorization.
  - Reply-draft flow: plain replies run `stop-slop` once inside `match-my-writing-style`; structured replies go to `writing-artifacts`.
- `session-handoff` RESUME R6 (W48 inbox A3-17, sol's exact text): list each still-open item due today or earlier in the handoff's Immediate Next Steps and Blockers, with its read-only live check and result, or an unverified label and the reason. Owner delegated: 「你們大家趕緊的快共識、部署、收尾了」.
- Not verified: a live resume or a live run of the new skills under this text.

## kernel 4.56.0: weekly retro routes to retro-agenda

- W48 retro case B7: the kernel had no retro route, so a session asked to "run retro" or asked about the last retro did not read the agenda first. Both W48 seats signed the route (`inbox-layers-integrated.md` §C, L1′).
- Kernel routing (both runtime files and kernel-lean): the loop row adds "weekly retro → `retro-agenda`". No new row; `gate-ref-count` is unchanged.
- Not verified: a new session told 「跑 retro」 reads the agenda first, and a question about the last retro does not start a new round.

## using-decision-tree: entries from hooks and mods, page updates, reply drafts, gemini-web

- Owner 2026-11-26 「9 我預期是 /using-decision-tree 你們要加強討論、擴充」. Two W48 seats (sol, agy-argon) signed every row.
- Trunk: a new "Entries from hooks and mods" part names the router nudge, the chain nudge and quick-say keys 6 and 7 as entries; they point at a branch and approve nothing.
- Index: design covers new or updated visual work; writing covers a draft reply.
- Loops: two entries — continue an approved plan through implement, review and verify (read the earlier run record first), and handle PR review comments.
- Design Q1: an update to an existing page counts as visual work; an update that only changes controls (for example playback speed) builds directly.
- Map: a `gemini-web` row, and the `stop-slop` row points to `simplified-english`. Chain: a `gemini-web` row. (The reply-draft flow row and the `unknowns-discovery` Exit line moved into the Gemini import commit.)
- Record: `evals/retro-metrics/2026-W48/t123-integrated.md` §2 and §5 (local only).
- Not verified: a live session routed through the new rows.

## quick-say 0.8.9: key 3 becomes a second-model review (審查)

- Owner 2026-11-26 「6. quick-say 第一個組合要佔哪一顆鍵 你們討論啊」. In the W48 retro the seats first proposed key 4 (sol) and `-` (argon); both then signed the commander's default, key 3.
- Key 3 「整理」 is replaced by 「審查」: fix the reviewed input (commit sha, or file list with sha256), find the author's model, and pick an independent reviewer on a different model by the model-dispatch review ladder. With no such seat, report the gap and stop before dispatch. Use the delegation-templates REVIEW/VERIFY template, check the screen or first product once, send a BLOCK back to the same reviewer, and report the review file and the VERDICT line. The combo approves no push, deploy or remote write.
- Why key 3: it was the least-filled combo among keys no other feature depends on (2 fills on local-mbp14 and 4 on remote-44 since 2026-10-31). Key 9 holds the text auto mode sends, key 4 is the owner's W47 ruling, and `-` fails the engine's hotkey check. As before, the workers band can take key 3 when three or more workers run (README Limits). The old 整理 text is removed; a typed `/simplify` still works.
- Record: `evals/retro-metrics/2026-W48/t123-integrated.md`, `opinions/sol-t123-sign.md` (local only).
- Not verified: the key in the real TUI.

## match-my-writing-style, prep-for-meetings, focus-my-energy 0.1.0; unknowns-discovery lens and panel pass: Gemini built-ins imported

- Owner 2026-11-26 「我叫你看官方內建的那些...」, then 「我覺得這兩個是 和 /unknowns-discovery + /wayfinder 整合 看是不是 /using-decision-tree 加強？」 and 「直接整合啊」. The Gemini skill gallery (`探索`) holds five skills; all five are now in the system. The text is our own; Google's text stays in the local retro record.
- Three new skills: `match-my-writing-style` (a reviewed voice card, then drafts in that voice; stops at the draft), `prep-for-meetings` (a one-meeting brief with sources; stops at the brief), `focus-my-energy` (the next task by energy and free time; agent-run work goes to workers). Mail, Drive, chat and calendar are read as the task needs, read-only, with no write-back (owner 「看需求可讀啊」). Voice card and energy notes stay in `~/.agents/` on the host, outside every repo.
- `unknowns-discovery` §2.1: five lenses (contrarian, what it misses, evidence, smallest version, the person who meets it) and a five-role panel (doer, skeptic, forward thinker, user advocate, cost) on an open decision, inline. It is one model, not a different-model verdict; `adhd` stays the parallel-branch option. Its open points become the first `wayfinder` tickets; Exit names `wayfinder`.
- Decision tree: the reply-draft flow row starts with `match-my-writing-style`; new map rows and a "Plan the owner's day" section; three chain rows.
- This replaces the W48 seats' verdicts (narrow reply-draft voice, skip energy and meeting prep) by the owner's instruction. Not reviewed by the seats or a second model. Not verified: a live run of any of the three skills.

## hooks: agent-device gate takes --udid/--serial; router table catches visual and writing asks

- `agent-device-target-gate.sh` (00b59ef, 66d8e51, c3a1e55): `--udid` and `--serial` count as targets beside `--device` (agent-device 0.21.8 `open` help lists all three), so a physical-device open with `--udid` is no longer blocked. Every line of a multi-line command is checked. A line continues only when it ends in an odd number of backslashes, and a target flag counts only at segment start or after whitespace. Second-model review (Claude Sonnet 5.5): round 1 BLOCK, rounds 2 and 3 PASS. A W48 seat (sol) did not sign two residual forms that still pass (a flag inside quoted text, or used as another flag's value); the comment says so, and the risk is for the owner.
- `skill-router-table.tsv`, `skill-router-nudge.sh`, `scripts/skill-router-coverage.py` (469ede1): the visual row also takes update and draft verbs, HTML updates, diagrams, mockups, reports and reply drafts. New rows send writing cleanup and "resume the earlier workflow" asks to `using-decision-tree`. `gemini-web` gets a name row. The delegation row fires only when the prompt starts with a seat name or uses an explicit dispatch verb, so worker completion reports stay silent. The nudge and the coverage script skip `<hc from=...>` worker relays. Replay through the real hook: 42 of 45 (the three misses are retro asks, left to the kernel route). Not caught: asks whose key words span two lines, because grep matches per line (W49 candidate).
- Record: `evals/retro-metrics/2026-W48/t123-integrated.md`, `opinions/review-hooks-r3.md` (local only).

## rules: retro-agenda drops four measurement steps

- Owner 2026-11-26 「我希望不要是過去個腳本跑跑更新艦隊 這種沒效率的量測」 (after 11-19 「過往萃取一些統計 已經沒啥意義了」). Deletion only, four places:
  - §2: the inbox lists no longer record age.
  - §2: the per-machine context-mode hook run is removed. The same check runs at deploy (`scripts/check-deploy-drift.sh`, called from `scripts/deploy.sh:910`), so a broken hook now shows up at deploy, not at retro.
  - §6: the tree audit no longer counts nudge-log hits per row.
  - §8: the per-report upkeep of the status page's related-reports table is removed. The status page update itself stays (owner 11-19 「記得 retro html 最後也要更新」).
- Kept after review: the closing inbox sweep and its count, and the "still over 20 at close" backlog clause. These are W47 F1/F2 fixes; the closing sweep found new items in W47. The missed-trigger scan also stays, because the owner named it a weekly step in 7303f25. Missed quotes are reported as cases, without a recall ratio.
- Consensus under maintenance §1: the second-model reviewer (Claude Sonnet 5.5) blocked round 1 on the inbox items and passed rounds 2 and 3; the advisor withdrew the missed-trigger deletion and agreed to the rest. Record: `evals/retro-metrics/2026-W48/opinions/review-agenda-r1.md`, `l2-review.md` (local only).

## quick-say 0.8.8: 前情提要 reads global rules, shared memory by topic, and lists cautions

- Owner 2026-11-26 「5: 前情提要 會要求把 global + project 規範看過嗎？」「還有過往記憶、注意事項也是」.
- Combo 5 item 3 and session-handoff R1/R2: also read each `~/.agents/rules/` file the handoff cites and the routed rule files for the next step (the kernel is already loaded), and the project's own memory first: its locations differ (`MEMORY.md`, `USER-MEMORY*.md`, `.claude/memory/`, `.specify/memory/`, `memory/`, `notes/`), so find and list them, then read the task's entries. Shared memory is only a lead after that, queried by the task's tools and topic, not the project name (a project-name query returned 246 KB). Owner: 「專案有時候會有他自己的 不一定只有 global」「這裡更偏向專案內的」.
- New item 4: list the handoff's cautions (Mistakes and Corrections, Important Context, Standing Authorizations, Blockers) and their effect on this task. `LETTER-TO-FUTURE-SESSIONS.md` is not added: it covers the rules system, not a task.
- Not verified: a live resume under the new text.

## quick-say 0.8.7: outcome lists match maintenance §2

- Owner 2026-11-26 「補啊 不然怎麼收尾」.
- maintenance §3, quick-say combo 0 (收工) and the session-handoff template now say "gate, rule or skill fix, or backlog row", as §2 has since 2cd7c48.
- Not verified: nothing beyond the text checks below.

## kernel 4.55.0: the /learn draft folds into maintenance §2; no separate skill

- Owner 2026-11-26 「可是我以為應該是整合到 kernel or 收工 or 相關 skill？」.
- maintenance §2 gains the agy `/learn` method: read this session's user messages newest first, compare the failed attempt with the one that worked, name the one change, and state root cause and scope. Its outcome list now says "rule or skill fix".
- Kernel routing (both runtime files and kernel-lean): a lesson to keep (學起來) routes to maintenance §2, so the mid-session entry exists without a skill. 收工 (quick-say 0) already routes class corrections there.
- The untracked `skills/learn` draft moved to `.workflow/202611261500-shougong-learn/learn-draft/`. Not taken: sol's two-entry design (`learn` skill + 收工), which would have kept a second parallel entry.
- Not verified: an agent acting on 學起來 under the new text.

## deploy: context-mode and tmux-agent MCP in agy; grok drops dead skill links

- Owner 2026-11-26 「codex-cu | context-mode 大家都要用的」「agy | grok 都要這樣才對吧？」.
- agy: `install-context-mode-dir.sh` registers `context-mode` with `agy mcp add` (MCP only; the same wrapper and store as Cursor, `CONTEXT_MODE_PLATFORM=antigravity-cli`). It used to skip agy. `deploy.sh` removes the hand-made `codex-tmux-agent-adapter`, whose npx node and worktree paths were gone on one host. agy dispatches workers with hc (herdr) from `run_command`, so it gets no tmux-agent MCP (owner: 「走 herdr 就好」).
- grok already loads `context-mode` (Claude plugin) and `codex-cu` (`~/.claude.json`) through its Claude compat, and reads `~/.agents/skills` itself. `install-grok-runtime.sh` now also removes dangling `~/.grok/skills` links into `~/.agents/skills` (6 on one host).
- codex-cu: `install-codex-cu.sh` also registers in Gemini CLI (`~/.gemini/settings.json`); one host had it by hand, the other not.
- Not verified: an agy session calling a `ctx_*` tool.

## kernel 4.54.0: one supervision rule across kernel, rules, quick-say and tmux-agent-tools

- Owner 2026-11-26 「感覺要 整個體系不該有 矛盾 / 不然閉環跑不順」.
- Kernel (both runtime files and kernel-lean): the old "arm a stall monitor ... watching completion only" line said the opposite of quick-say combo 8. It now reads: before ending a turn with a worker running, check its screen or first product, then arm a monitor that wakes on new products, errors, idleness and stalls; never `sleep N`.
- operator-defaults §Long loop: check a worker at dispatch; compare each product with the plan and stop or re-dispatch; check the next action after changing its instructions.
- quick-say README rows 5, 8 and 0 now match the phrases (previous session only; 盯場; Working Methods with records).
- Sibling tmux-agent-tools 0.56.1: its router skill and receipts said "end the turn; do not status/capture". They now say `peek` once, arm a watch on the product files, then end the turn. The collector wakes only on a result, a launch failure, a gone pane, a hook-trust dialog or a quota/login blocker, never on a quiet pane, so the product watch covers idleness. A `peek` loop is still a second supervisor.
- Not verified: no live commander session has run under the new text.

## quick-say 0.8.6: 指揮＋loop supervises running workers

- Owner 2026-11-26 「他是指揮、主控、 main thread \ session 但是他 都在掛機 、發呆 傻等 發生事情都不知道」「8: 指揮＋loop 要調整吧」.
- Case: a commander session dispatched a background worker, ended its turn with "it will notify when done", and missed a broken measurement for 6 minutes until the owner asked 「啊就發呆嗎？ 你不用盯場嗎」. Three scope cuts sent to the running worker were never checked; it ran a round it had been told to drop.
- Combo 8 drops 「等待就等待不要一堆廢話 安靜等待」 and adds 盯場 rules: check the worker's screen or first product in the turn it is dispatched; arm a watch that wakes on new or changed products, log errors, an idle or input-waiting worker, and a stall, not only completion; compare each product with the plan on waking and stop or re-dispatch at once; after changing a worker's instructions, check its next action; quiet is not unwatched.

## session-handoff: a resume reads the previous session, not every session

- Owner 2026-11-26 「我覺得 handoff 先讀上一個 session 就好 讀太多個 window 一下就爆了」.
- Owner 「橫跨多個 使用這要特別說 預設不該是多個」.
- RESUME reads one session by default: the previous session (the writer of the chosen handoff), in full. More than one session only when the user asks (names them or asks for the whole history). An older session's timeline comes from its footprint and the handoffs; a node only its log holds stays unverified and is named in the reply. R1 no longer gathers sessions outside the chain. quick-say combo 5 says the same.

## session-handoff: stricter Working Methods after re-review

- Owner 2026-11-26 「審一下吧」. Re-review of f13d6f4: agy flash PASS; sol BLOCK (R01–R04), each with a CLI counterexample.
- Validator: each row holds exactly one record (path:line[-line] or sha, backticks allowed); line 0, reversed ranges, URLs, prose, briefs and plans are refused. The conditions field is required (`unknown` allowed), and carried rows compare whole, conditions included. A retirement needs a different newer record. One `none` row at most. The predecessor link is read only from `## Handoff Chain` (fenced examples ignored) and must be a link or `None (fresh start)`. A record file not found here is a WARN in the report.
- Round 2 (sol BLOCK R01a/R03a/R04a): a predecessor row in the older four-field form is still carried (add its conditions or `unknown`); `Continues from` must appear once, as a link or exactly `None (fresh start)`; records compare by normalized path and line range, so `./run/x.md:2` and `run/x.md:2-2` are one record; one WARN per missing file.
- Round 2 (sol BLOCK R01a/R03a/R04a): a predecessor row in the older four-field form is still carried (add its conditions or `unknown`); `Continues from` must appear once, as a link or exactly `None (fresh start)`; records compare by normalized path and line range, so `./run/x.md:2` and `run/x.md:2-2` are one record; one WARN per missing file.
- Round 3 (sol BLOCK R03a/R04a): one `## Handoff Chain` section and one `Continues from` field, empty values counted; records compare by the file they resolve to under the project root, so an absolute and a relative path to one line are one record; a carried method may hold several conditions on one record; one WARN per missing file.
- Round 4 (sol BLOCK R04a): records resolve symlinks before comparing, so an alias of the same line cannot retire a method; a missing file warns once however it is spelled.
- Round 5 (sol BLOCK R04a/R04b): a record keeps its written path until symlinks resolve, so `run/hop/../state.md` compares as the file it reaches; missing-file warnings merge by resolved path.
- Scaffold: `--continues-from` matches the file name exactly. Template: a `## Handoff Chain` section like the scaffold's.
- RESUME: a full catch-up opens every artifact the chain lists and stops after its reply; Step 3b reads R1's whole session list and the files cited run dirs cite; a resume opens the record behind any node the next step depends on.

## session-handoff Working Methods, full-read resume, 前情提要 and 收工 rewrite

- Owner 2026-11-26 「前情提要 跟 收工 完全跟大便一樣」「他完全活在自己世界為啥」「必須打開原本的 run dir， artifact、舊 session 也還是要讀吧 不然怎知道 timeline 怎麼演變的」「然後寫的規範、筆記、ＭＥＭＯＲＹ都不看啊」「這些也要 前情提要叫他看過吧」.
- Case: a resume session dropped a working CDP method because the 11-25 handoff listed it under Assumptions Made with no record, and switched to an untested proxy path.
- Handoff template, scaffold and validator: new `## Working Methods` section, one row per method with `worked`/`failed`, date, run record (file `path:line` or sha) and the conditions it held under. Rows of the continued handoff carry forward whole or are retired as `retired: <what> · <old record> · <newer record>`. Key Patterns Discovered is removed; project conventions move to Important Context. The validator blocks a missing or empty section, a row without a record (a time or a brief is not one), a `path:line` past the end of a local file, and a dropped or rewritten row. The scaffold links a previous handoff only with `--continues-from`, and stops when that name does not exist.
- RESUME: read the handoff whole. R1 lists every source, including sessions on the task outside the handoff chain. R2 reads the continued handoff, Start here and must-read artifacts, cited run-dir files, the project's instructions, notes, tools and memory, and shared memory. Step 3b runs on every resume before dispatch, project writes or completion claims; a full catch-up request (前情提要) does it before the one reply. The 10-call cap, the three-artifact limit and the chain-only session limit are removed. At the context limit, reply `partial` with the first unread source and continue from it; decide nothing that depends on an unread source. Step 4: a recorded method, its result and conditions come first; it changes only on the user's words or a record that it failed or does not fit.
- Mistakes and Corrections: a class correction names the user's words, the record, the next session's first check and its maintenance §2 place.
- quick-say 0.8.5: combo 5 (前情提要) and combo 0 (收工) state the same rules in plain words. The version bump makes deploy update installed copies.
- Kernel 4.53.0: the Live Truth trigger fires before choosing, replacing or calling a method blocked, and the live check stays within scope.
- `claim-evidence-gate.sh`: the owner-ask message first points to the task's handoff or run records when they exist; a `full` line's pack may name `<pack>/<sid8>` (the form the validator checks) or `<pack>`.
- Review: sol and agy flash both returned BLOCK on the first patch (validator false PASS, stage split against 前情提要, context-limit ask, stale three-item Start here). This version addresses those findings; neither reviewer has re-checked it yet. Not taken: a missing record file stays a WARN, a commit sha is not resolved, and a retired row may drop after one hop.

## gemini-web 0.1.0: rename from gemini-deep-research

- Owner 2026-11-22 「叫 gemini web 好點」.
- `skills/gemini-deep-research/` moves to `skills/gemini-web/`. The name, the title and the first sentence of the description now say Gemini web; the steps do not change. The old name was never deployed.
- `skills-lock.json` renames the entry. `scripts/check-dead-refs.sh` adds `gemini-deep-research` to the retired names.

## gemini-deep-research 0.1.0: new skill

- Owner 2026-11-22 「上述的操作能寫成 skill 放 repo 嗎」, then chose agent-scripts and 「用英文寫」.
- New `skills/gemini-deep-research/SKILL.md`: send a text to Gemini Deep Research in the user's Chrome through `codex-cu`, set the model and thinking level, check both plus the tool in one AX read, paste, send, reload when the page stops at the plan, and start the research. Every step comes from one live run on 2026-11-22 (zh-TW UI); reading the finished report back is not tested.
- `skills-lock.json` adds `gemini-deep-research` (deploy removes skills missing from the lock). No row in `skill-router-table.tsv`, `map.md` or `chain.tsv` yet: those need their own approval.

## retro-agenda, WEB-AGENTS, two workflow recipes, router coverage, claim-gate replay: W47 close-out round 19

- Owner 2026-11-20 「反正我是期望 艦隊與 Retro 能盡可能 當初處理完 除非真的要觀測夠多樣本」「我不是說你們共識就算嗎」「反正就都弄完以及套用」.
- `retro-agenda.md` §7: a row that has its evidence, authorization and run conditions is finished in the same round. A row left for next week is one of two kinds: it needs more real samples (name the open question, the qualifying sample, the current count, the minimum count and the re-check date), or something else blocks it (name what is done, the blocked step, the release condition and who takes it).
- `WEB-AGENTS.md` Step 2: a web agent checks the kernel's routing index at the start of each task and before each new kind of action, reads the named sections, and cites each rule file and section it applied. The setup line names `global/kernel-lean.md`. Loading two rule files at setup was proposed and not taken: at setup the task is unknown, and no web-agent replay supports it.
- `haiku-research-round`: when a scout returns no structured output and `scratchDir` is set, the recipe reads that run's own `<scratchDir>/research-<id>/<key>.md` and marks the result `source: scratch_file`. A rejected scout stays failed. Scout keys must be unique regardless of case. Check: `scripts/test-haiku-research-round.mjs`.
- `consensus-gate`: Step 0 makes the same conduit confirm it has the tmux-agent assign or tell and await tools, under any runtime name, before any L0 command; a missing tool returns `aborted` with the reason. Check: `scripts/test-consensus-gate-dispatch.mjs`.
- `scripts/skill-router-coverage.py`: the report keeps the `false-hit` line and adds `nudge-read` and `route-evidence` lines, so "nudged but the skill was not read" is no longer counted only as a wrong route. A skill name in the prompt is not counted as a correct route.
- `scripts/test-jsonl-hooks-smoke`: a fixed replay for the claim gate, one old false block with same-turn evidence and one true violation, in enforce and observe modes.
- Patches written by agy-argon; sol gave the replacement code for three of them and signed all four; the case-collision fix is sol's. Agenda sentence, WEB-AGENTS diff and closing of the W48-17 parser proposal signed by sol and agy-neon (agy-argon's weekly quota ended mid-round).

## using-decision-tree, router table, session-handoff, quick-say 0.8.4: W47 tree audit

- Owner 2026-11-19 「樹的觸發需要能更好 因為他是串聯整體自動化的骨幹 … 連到 mod 或是其他工具」「以及樹的背後可能支援、優化更多場景」; applied on 「都要部署好 Mini 也要 包含 mod 更新好」.
- Tree references: the archived `root-cause deep-dive` recipe, four profile names that do not exist, and five dead file references are gone from `loops.md`, `intent.md`, `design.md` and `map.md`. `loops.md` tells the reader to list profiles live and no longer names any. The runtime matrix lists `spec-implement-dual-review-verify`; `map.md` lists `dataviz`.
- `chain.tsv`: `using-tmux-agent-tools` now has a next station (`delegation-templates`, before any worker is started or told; an inline outcome has none). In the week's logs that skill loaded with no next station and the brief template was skipped (19 router hits, 3 reads). `delegation-templates` names "this runtime's own tool". `codex-cu` and `using-grok-bot-app` start with "none automatically", so the chain nudge stops telling a leaf tool to start a next station. `unknowns-discovery` names `wayfinder` as `map.md` does.
- `skill-router-table.tsv`: the bare words 「共識」/`consensus`, `nova`/`grok bot`, the verb 「用」 and "跑 N 輪" no longer route. Name rows for `using-grok-bot-app` and `codex-cu`. `haiku-research-round` and `consensus-gate` come before `delegation-templates`. `scripts/skill-router-coverage.py`, 14 days to 2026-11-19: fit recall 19/57 to 24/57, organic 4/40 to 5/40, false-hit 61/80 to 47/71; held-out recall 4/8 to 3/8, organic 1/5 to 0/5, false-hit 19/23 to 5/8. The held-out prompt lost was caught only by the bare 「共識」. Single phrases lifted from the scored prompts were left out. The script counts a nudge as a false hit when the agent did not load the skill, which is not a valid measure for the `delegation-templates` row.
- `session-handoff`: Exit says to load `shared-memory-intake` and follow its SKILL.md, not run its scripts from memory; after RESUME, start the next step only when its Source and checkpoint are verified and Step 3b is done if D1–D5 require it. Trigger D3 is the ratio only (`10 × failures >= tools`): a replay of five real resumes fired the old absolute count (5 failures) in all five, at ratios of 3.3% to 7.9%.
- `quick-say` 0.8.4: combo 4 (更深的問題) starts with `/unknowns-discovery `; combo 8 (指揮＋loop) takes the end condition from the repo's own verification and asks the owner when there is none, as `operator-defaults` §Long loop says.
- Replay of the two-stage RESUME (five cases on remote-44): 7–8 tool calls before the first reply, against 25–84 before; three of four measured cases gave a usable next step; no withdrawal condition met. The same seat ran and scored the replay.
- Written by agy-argon; reviewed by sol (signed the chain and reference hunks, replacement text for combo 8, the Exit sentence and D3, all taken; its extra consensus row was not taken); advisor consulted.

## rules: model-dispatch uses Argon before Neon

- Owner ruling 2026-11-19 「neon 噴太快了 我覺得之後還是 argon 用完才用 neon 除非特殊情況」. During the W47 retro the Neon seat used up the Gemini 5-hour limit twice; Argon ran on its own weekly quota. Best tier: Argon medium first, Neon when Argon is used up or the owner names it. This replaces "beside Neon" from earlier the same day.

## hooks: the router nudge skips the raw plugin notice

- `skill-router-nudge.sh`: the hook receives a plugin notice without the "The <name> plugin sent a message:" line the transcript shows, so the skip added earlier today did not fire and a worker-finished notice was still routed (stats row 2026-11-19T14:34:13Z). The skip now also matches the raw `tmux-agent: N worker(s) …` form. The next two live notices got no nudge.

## rules: model-dispatch best tier names Argon medium beside Neon

- Owner ruling 2026-11-19 「argon 是獨立 usage … argon medium 可以拉回來 跟 neon medium 並行」. The agy quota page shows Gemini 4 Argon with its own weekly limit, separate from the group Neon, Hydrogen and Flash share. During the W47 retro both Neon seats stopped on the Gemini 5-hour limit while Argon had quota left.
- Best tier: fable low/medium, `gemini-4-neon-low`/`-medium`, or `gemini-4-argon-medium`. The `agy-argon` profile is back on this host, pinned to medium.

## hooks: two fixes from the W47 inbox

- `skill-router-nudge.sh`: a plugin notice ("The <name> plugin sent a message:") no longer gets a routing nudge. A worker-finished notice that mentioned a seat name was routed to `delegation-templates`. A user message that quotes the notice on a later line is still routed.
- `claim-evidence-gate.sh`: the "page called live with no render check" message no longer says only "take a screenshot". An agent answered it with a headless screenshot of a local copy. The message now names the published URL, says a local preview does not establish the live render, and tells the agent to report the render as unverified when UI automation is not authorized. The check itself is unchanged.
- Drafted by agy-neon, replacement text by sol (`NO-SIGN` on the first draft). The nudge line uses a glob for any plugin name where sol wrote `tmux-agent`.

## rules: retro-agenda drops weekly statistics; adds a weekly decision-tree audit

- Owner 2026-11-19 「過往萃取一些統計 已經沒啥意義了」: the Layer 1 statistics, the cost tables and the full labelling pass are gone (280 lines to 83). The agenda now runs on the owner's words, the inboxes of each machine and last week's backlog; the first wave of dispatch is the inbox lists, the backlog evidence and the baseline cases.
- Inbox steps this week's retro needed are written in: per-machine pending lists with age, the Codex intake steps 1–8 for shared memory, `closed:` lines on the source machine, and owner quotes inside closed rows judged as separate asks.
- New fixed section, owner 「也要優化、調整 這個沒忘吧 每週都要看的」「樹的觸發需要能更好 因為他是串聯整體自動化的骨幹」「以及樹的背後可能支援、優化更多場景」: each week audit `using-decision-tree` — member and `chain.tsv` rows, missed triggers, links to mods and recipes in both directions, and tasks done by hand that an installed piece could own.
- The dead-code scan moves to the monthly cleanup in `maintenance`; rule5 labelling runs only when an inbox row or the owner names a case; the Grok Bot weekly usage line is removed.
- Written by agy-neon, 14 replacements by sol, signed by sol on the final text; advisor agreed.

## session-handoff, quick-say 0.8.3: RESUME is two stages

- Owner 2026-11-19 「交接復原希望能更快 現在的忘了完整性 跟一開始陽春版 還沒找到平衡」「有共識就改啊」. Four real resumes on remote-44 used 25–84 tool calls before the first reply; page-by-page footprints reading took most of them.
- First stage, every resume: at most 10 tool calls, then a reply marked `partial` with the checkpoint, the next step and its Source, one live check, and what is unread or unverified. It reads all of `user.txt` and only the last page of `footprints.txt`. It gives no basis to dispatch, write project files, claim completion, or record `full`.
- Second stage, the full Step 3b: only when a trigger D1–D5 applies (a freshness check fails, the handoff conflicts with live state, structured `fail` rows reach 5 or 10% of tools, the owner asks about an unread node, or an action depends on one).
- With no matching handoff, RESUME looks for a session in this repo on the same task from the last 24 hours (retro-inbox ask #34).
- CREATE: `Immediate Next Steps` and `Blockers/Open Questions` move up beside `Current State Summary`; Blockers ends with "Start here" and up to three artifacts. Template and `create_handoff.py` follow the same order.
- `quick-say` combo 5 (前情提要) asks for the first-stage reply and names D1–D5 as the only way into the full read. RESUME Steps 1–5 went from 143 to 90 lines.
- `resume_pack.py` and `validate_handoff.py` are unchanged. Agreed by sol and agy-neon (both signed v3), advisor consulted. Not measured yet: a replay of the four cases. Withdraw the first stage if a replay shows a wrong authorization, a conclusion drawn over an unread must-read, `partial` written as `full`, or a dispatch before the second stage.

## rules: model-dispatch no longer defaults to Astra

- Owner ruling 2026-10-28 「目前要詢問才能用 但是我偏好先不用」, confirmed 2026-11-19 「astra 先不用 還算數」. Codex plan defaults to `gpt-6.1-sol`; L2 names Sol; the Best tier no longer lists Astra; high-risk judgment names a fresh Codex Sol. `gpt-6-astra` stays in the dispatch catalog and is used only when the owner names it. Found by the W47 retro when two reviewers checked 13 closed inbox rows that quoted the owner.

## session-handoff, shared-memory-intake, quick-say 0.8.2: session end no longer pushes submissions

- Owner ruling 2026-11-19 「那就是 /shared-memory-intake /session-handoff 要改進啊 不要寫垃圾」「預設的範本也要是調整的吧」, exact diff approved 「核准啊」. W47 retro read 127 retro-inbox files on two hosts: 1 was a fix already made, 0 of 28 "add a sentence" proposals were merged, 47 were leads. Five places told every session to submit at its end; four are removed and one is now conditional.
- `quick-say` combo 0 (收工) no longer asks for a write-up of errors and suggestions as a submission. It asks for the handoff and the recap only.
- `session-handoff`: "Mistakes and Corrections" links an existing proposal by filename and no longer sends a rule proposal to `~/.agents/retro-inbox/pending/`. Exit reports the handoff; it uses `shared-memory-intake` only when the session produced new, reusable knowledge with checkable evidence. The generator and the template follow.
- `shared-memory-intake`: the "submit anything that could be useful" text and the `kind: note` path are gone. Search first, write the draft outside the inbox, validate it, then move it to `pending/`. `validate_submission.py` rejects a literal OTP or verification code (one real submission on remote-44 passed the old check; the new pattern hits that file and none of the other 333 processed or rejected files on two hosts).
- `using-decision-tree` `chain.tsv`: `session-handoff` has no automatic next station, so `skill-chain-nudge.sh` no longer names `shared-memory-intake` after every handoff.
- `session-handoff` scripts, three defects reproduced in the W47 retro (owner: 「都處理啊」). `resume_pack.py` `is_error` raised `TypeError: unhashable type: 'dict'` on a dict `status`; it now compares the status as text. The human-message filter dropped a person's message that starts with `<!-- reply N -->`; that marker now passes. `validate_handoff.py` reported "Artifacts section missing" when an unclosed code fence above the section hid it; it now reports the unclosed fence. Each fix has a self-test case; the three old-code negative cases were run once before the fix.
- Agreed by sol and agy-neon (both signed), advisor consulted. Not measured yet: an installed 收工 run.

## hooks: round-cost-gate no longer says "take back only its conclusions"

- The third-single-read nudge told the commander to hand exploration to a subagent "and take back only its conclusions". That works against `judgment-rubrics` §2: session `a7d19c14` got the nudge (transcript line 87), sent an Agent (line 94), reported, and the owner then asked 「那你是有確實讀過的嗎」 (line 175). The clause now reads: delegate discovery and ask for source references; before relying on a delegated conclusion, inspect the evidence that controls the decision; if you cannot, attribute it and mark unverified parts UNCONFIRMED. The batching advice and the trigger are unchanged. W47 retro, agreed by sol, agy-neon and advisor. The effect on behaviour is not measured yet: W48 reads the first reply after each `nudged: true` round in `round-cost-stats.jsonl`.

## rules: model-dispatch best tier

- Best tier names `gemini-4-neon-low`/`-medium` instead of `gemini-4-argon-low`/`-medium`: an owner ruling, 2026-11-19 「Argon neon low or medium 吧」. Context, from web search summaries (the Artificial Analysis page itself was not opened): Intelligence Index Neon xhigh 61 / high 60 / medium 55 / low 44, Argon high 50, Hydrogen high 51; Google's Gemini app replaced Argon with Neon on 2026-11-18. agy lists no Carbon yet. Exec tier (Hydrogen) unchanged. The skill-router delegation trigger also matches `neon`.

## session-recall 0.14.4

- `↩ quote` said only "no prompt box took it (a dialog open?)", or nothing at all, and the owner found it close to unusable. The fill's own reason was thrown away (`.catch(() => ({ isFilled: false }))`), and an error inside the press went to the debug log only. The toast now names the reason the engine gives (`dialog`, `no_composer`), the error text, or "a hook kept it out", and a failed press shows its error as a toast. The cause of the failures is not fixed yet: this release makes it visible.

## agent-should-know 0.4.2

- The card was never relayed on Claude Code 2.1.323 and later: the band is now one row per plugin, so an `AbovePrompt` hook sees only its own row and the built-in's card is not in it (last relay 2026-11-12, on 2.1.322; `AbovePromptList` first appears in 2.1.323). The mod now hooks `AbovePromptList`, finds the row that holds the offer card, relays it, and drops that row once the relay is accepted. The `AbovePrompt` path stays for older builds.
- Tests: a new case draws the card as its own row; five of the six old cases failed on 2.1.325 before this change and pass after it.

## quick-say 0.8.1

- New combo `3 整理`: after a first working pass, it runs `/simplify` with the code-ownership sentence from Anthropic's Fable 5.2 prompting guide, tidies the code and the unpushed commits, keeps behaviour, and lists every change. The sentence is in a combo, not the kernel: the guide measured 70-80 percent more output tokens and unrequested changes with it, so it applies only to the task where the owner presses the key.
- Key 3 can be taken by the workers band with three or more workers (same limit as key 4).
- Tests read the band version from `MOD_VERSION` (now exported). Four tests had failed since the version passed the hard-coded `v0.6.2`.

## byo-provider 0.8.2

- A gateway step works again on Claude Code 2.1.329. That version refuses a `$.process.run` whose argv or stdin names a Claude Code settings file; the request body went to curl on stdin and its system prompt names those files, so every gateway step ended in 0.4 s with `a Claude Code settings file is not for plugins outside policy to write`. The body now goes to `~/.local/state/byo-provider/requests/byo-request-*.json` and curl reads it with `--data-binary @<file>`.
- The request file holds the conversation. A step fails with `request folder is not private` unless that folder is the user's own, not a symlink, with mode 700; byo tries to remove the file after curl exits and logs a failed removal as `gate-request-file-kept`; a session start that can sweep removes files older than an hour and logs `gate-request-sweep-fail` when it cannot. byo never changes the mode of an existing folder.
- Checked live with `GATE_TEST_MAIN=default claude --plugin-dir mods/byo-provider -p`: status 200 after the change, the refusal before it.

## byo-provider 0.8.1

- A brief with a `runtime: tmux/<profile>` line starts one worker, not two. tmux-agent launches the worker and spawns its own waiter with model `sonnet`; with a `sonnet=` tier line on a CLI profile, byo routed that spawn too and started a second worker for the same task (seen with `sonnet=t-tagy`: workers `byomixedlong.tplxl` and `byo-a3debf…`). byo now leaves a spawn whose prompt has that line, or whose type is `tmux-agent:tmux-waiter`, on Claude (`ownedByTmuxAgent`). Such a spawn runs on Claude even when its tier names a gateway profile, and even when tmux-agent is not loaded (no toast; the log says `spawn-claude`, `tmuxOwned: true`). The spawn log line records `tmuxOwned` and `subagentType`.

## byo-provider 0.8.0

- A CLI task, tmux or headless, may run past ten minutes. The engine aborts one step at 600 s (a tmux/agy step was cut at exactly 600 s while byo's timeout was 1200 s; a plain Claude subagent ran 686 s, one Bash call per step). Steps are now linked: a step waits up to 540 s (`RELAY_SLICE_MS`); while the task still runs it ends with one call of byo's own no-op tool `mcp__byo-provider__cli_next` (`relayStep`), and the next step of the same loop goes on waiting, with no new task or round. `timeout` bounds the whole task; CLI profiles may set up to 3600 s, a gateway keeps 1..590 (`maxTimeoutSeconds`). `GATE_RELAY_SLICE_MS` shortens the slice for tests.
- A headless runner is detached from the step (`cli.py --detach`): the engine ends a step's processes about 10 s after the step returns, so a runner kept on the record died at the first link. It writes its exit code to `<report>.exit`, its stderr beside it, and stops its CLI when the owner session is gone (`owner_alive`, checked every 5 s; `kill -9` of the parent `claude` left no CLI process). `headlessStep` is gone. The step waits for the exit file in short `cli.py --wait` processes, not on `$.clock`: a `$.clock` wait counts against the hook's 10 s budget, so the first build was aborted (`interrupted`) about 10 s into every headless step.
- Live (isolated `claude -p`, agy-flash): headless and tmux each passed a task over ten minutes (760 s and 811 s, one link), a shutdown mid-link, `timeout=90` (`CLI timeout` after two links), a one-step task, and a two-round teammate (both answers reached the parent); tmux/sol passed a one-step task. One tmux long run failed once at 204 s (`wait-required … exited 143`) while another test session ended 10 s before; it passed alone; the sender of that SIGTERM is not known.
- A tmux wait fails at once when the worker's `launch.exit` is not 0, instead of linking until the timeout.
- A teammate message that arrives during a round runs as the next round in the same turn; the parent, which sees only the turn's last answer, gets both rounds' answers. If the later round fails, the earlier answer stays ahead of the failure, and no answer carries into a later turn.
- `TaskStop` closes a headless CLI teammate too (it closed only tmux ones), so a later resume is refused. Found by the flash L2 review, with a runner that could start without its stderr file (now a `CLI runner did not start` error) and a second SIGTERM to a stopped runner.

## byo-provider 0.7.3

- A shutdown request or `TaskStop` now ends a headless CLI step that is still running. 0.7.2 closed the teammate but left `cli.py` and its CLI running to the end (seen on .44: agy ran on ~65 s after `CLI teammate agy-h2 stopped`, skip-permissions). The step now aborts as an interrupt does: the runner gets SIGTERM and stops the CLI's process group, and the step ends `interrupted`. Live on Darwin 24.6: `cli.py agy-flash` was gone 15 s after the shutdown (`pgrep` exit 1).

## byo-provider 0.7.2

- A headless CLI teammate now stops on a shutdown request. Only tmux teammates were stopped (`register.tsx` checked `worker`), so a headless one took the request as a message, found no text, fell back to its spawn prompt and ran round 1 again, and stayed listed as running (seen on .44). Every teammate whose profile has `cli=` is now stopped and closed (a gateway teammate still gets the request as a message); a finished named agent is listed `idle` and `TaskStop` answers `not running` for it, which no longer turns the shutdown into an error; `TaskStop` closes a tmux CLI record; a teammate round with no new message fails (`no new message for this CLI teammate`) instead of rerunning round 1; empty incoming text is not queued.
- Full answers: a CLI task names an answer file (`<state>/byo-<turn>-<step>.answer.md`). The CLI writes the full output there and keeps the report summary short; a successful step returns that text ahead of the report (`withAnswer`). Before, the parent got only the report, so output asked for verbatim was cut to the summary.
- `/provider-switch status` prints the tier map (`haiku→… sonnet→… opus→…`, `(agents)` for an unset tier) and `cli_types`, marks an ended CLI teammate `(ended)`, and lists `engine agents` with their engine status (was `running agents`, which listed idle ones too).
- Live-tested in an isolated `claude -p` (scratch profiles via `options.path`): headless `cli=sol` (codex) and `cli=grok`, tmux `cli=tmux/sol` and `cli=tmux/grok`. Each ran a named teammate for 2 rounds (`cli-result … success`, full 3-line answer returned), took a shutdown request (`CLI teammate t1 stopped`) and refused a later message (`CLI teammate has ended`). A tmux grok in a folder grok does not trust stops at grok's trust dialog.
- README: the profiles folder is the plugin option `options.path`; a tier line wins over `agents=` and `/provider-switch agents`; a subagent without `model` takes its parent's tier; measured tmux (134–238 s) vs headless (~30 s) cost for a trivial task; the answer file.
- `tests/cli_check.py` says it must run outside the Claude Code sandbox (sandbox EPERM looks like the 0.7.1 race) and runs the spawn case 5 times. Field-test findings and suggestions came from the .44 session.

## byo-provider 0.7.1

- `scripts/cli.py` `stop()` also accepts `PermissionError` from `killpg`. On macOS 27 (Python 3.15), a process group whose last member is exiting returns EPERM, not ESRCH, at the SIGKILL sweep; `ps` lists no member then. The uncaught error ended a successful headless CLI step as `BYO_CLI_ERROR: [Errno 1] Operation not permitted`. On .44, `tests/cli_check.py` failed 4 of 5 runs before and passed 5 of 5 after (exit=0, 18 PASS). Reported by the .44 session; Darwin 24.6 returns ESRCH and never failed.

## Retire postcompact-handoff.sh; the compaction summary itself is the handoff

- `postcompact-handoff.sh` copied each compaction summary to a file that nothing read: `compaction-recall.sh` only printed its path, and only when the file already existed. PostCompact usually runs after SessionStart:compact, so 128 of 138 first compactions on this host had no pointer, and no `[postcompact-handoff]` status line reached any transcript. The summary already lands in the new context in handoff shape (`precompact-instructions.sh`), and recall re-injects the user's own prompts; both stay. deploy.sh removes the installed hook and its PostCompact registration and fails if either comes back. Old files in `.claude/handoffs/compact/` are left in place; RESUME does not read them.

## deploy: the context-mode hook probe no longer races live sessions

- `check-deploy-drift.sh` copied the live context-mode plugin with `cp -R`. Every hook call in any open session swaps `better_sqlite3.node` through a `.staging-<pid>-<ts>` file, so the copy could list a staging file that was renamed away a moment later: `cp` exited 1 and deploy reported `FAIL [hook] context-mode PreToolUse exit=1` (2026-11-10). The probe copies with `rsync --exclude '*.staging-*'`, treats rsync 24 (a file vanished mid-copy) as that same race, and reports a copy failure apart from a hook failure. Repro under a swap loop: `cp -R` failed 1/15, rsync 0/15.

## Retire the custom subagent definitions

- Owner request: both definitions under `global/agents/claude/` are removed with every mention: the read-only search agent, its Bash write gate and the gate's regression test, and the 200K-compaction implement agent (the session's 450K compaction is enough). Read-only search and long implement work use `general-purpose` (kernel, `model-dispatch` §4, `harness-diagnosis`, `round-cost-gate.sh`, `delegation-templates`).

## session-handoff: resume checks what the next step relies on; quick-say 0.8.0

- RESUME Step 3b.2b no longer sends slice pages to scouts. The resuming agent reads `user.txt` and `footprints.txt` itself, then builds a work list (conclusions the next step relies on, done claims for open asks, unsettled fail/noresult/delegate pointers) and checks each item: current state read-only and live, never a replayed push or deploy; a past event no live read can prove by one call block from the new `resume_pack.py --call <pack>/<sid8> T<n> --page <k>` (paged like `--read`, so a 256 KiB result is not cut to a preview); otherwise `unknown`. On 2026-11-10 the old path took hours: 10 subagents, 5 blocked by the read-only gate, one fed 2 KB previews by three-page reads.
- `claim-evidence-gate.sh`: a `lit` timeline node is bound to an observation, not to a read page: a `--call` receipt printed whole (every page, each equal to the slice on disk) or a backticked output string of 8+ characters that a live check printed after the resume prompt and no earlier tool input typed. Outputs with no call of their own (Codex `custom_tool_call` and `local_shell_call` included), reads of the pack, handoffs or footprints, echo, heredoc and a written file read back do not count, so the old account cannot witness itself.
- `resume_pack.py`: `deploy` is state only as a command that is not `--check`; a redirect into `/tmp`, `/private/tmp` or `/var/folders` alone is not state; advisor `encrypted_content` is dropped at pack time; `manifest.json` records where each call starts.
- quick-say 0.8.0: 5 前情提要 follows the new Step 3b.2b.

## quick-say 0.7.1

- The band title shows the installed version; `MOD_VERSION` stayed at 0.6.2 through three releases. New invariant `mod-version-sync` fails when a mod's hook `VERSION` differs from its `plugin.json`.

## quick-say 0.7.0

- 7 is now 調查: investigate before changing anything. Route with `using-decision-tree`, then `diagnosing-bugs` for breakage or `unknowns-discovery` for unclear asks; search in full (no head/tail cut, no `rg -E`), and report root cause, evidence and a proposed fix for the owner to decide.
- 8 指揮＋loop now carries the 指揮 text itself; the separate 7 指揮 duplicated it.

## quick-say 0.6.4

- 6 規劃期 names the design branch's real routes (Motion, diagram, explainer page); `canvas` is no route in `using-decision-tree/references/design.md`.

## quick-say 0.6.3

- 5 前情提要 follows the footprints RESUME (9617954): read `user.txt` and `footprints.txt` whole, open slices only for turns that claim done, carry a fail pointer or that the next step depends on, and write `timeline.md`. Before, it still asked for every manifest scout group, the path the owner reported as slow on 2026-11-06.

## shared-memory-intake and evidence hooks

- `read_memory.py` follows `supersedes_submission` links in processed submissions and prints the terminal replacement; cycles and conflicting links fail only the affected lookup, and one unreadable submission is skipped with a line, not fatal.
- Every `read_memory.py` hit starts with `UNCONFIRMED memory-lead mtime=<iso>`: memory is a lead, never live truth. `bash-read-audit.sh` adds the same warning when a Bash command touches the memory store.
- New `scripts/archive_completed.py --as codex [--apply]` moves `.md` files older than 60 days from `processed/` and `retro-inbox/done/` into `archive/YYYY-MM/` under the curator lease. It never deletes and refuses collisions; the reader searches archives recursively.
- `bash-read-audit.sh` denies `rg -E` (ripgrep's encoding flag, which turns a pattern search into a silent empty result) and warns on searches piped to head/tail and head/tail excerpts of source files.
- `claim-evidence-gate.sh` treats `no … clause/mention`, `no … anywhere`, 找不到 and 沒有…條款 as negative claims, and blocks one whose subject this turn was touched only through head/tail/`sed -n`/`rg -E`.

## byo-provider 0.7.0

- CLI profiles: `cli=<agent-tmux profile>` runs its `headless_flags` once; `cli=tmux/<profile>` uses the tmux-agent mod's assign/await tools. CLI profiles need no gateway URL, token or model.
- CLI routing requires exact agent types in `default.conf` `cli_types=`; workflow agents and forks need their own `workflow` and `fork` tokens. Other types keep the existing provider path.
- A teammate keeps its tmux worker between turns and sends later messages with tell. Shutdown and aborted turns stop its worker. Each CLI report becomes one end_turn step; failed reports and timeouts fail visibly without a Claude fallback.
- CLI worker bindings use one `$.store` key per session. Reload/resume restores that session's live agents. Startup keeps foreign workers while the owner registry and PID remain live or uncertain. It stops them only after the owner is gone. Separate keys prevent cross-session lost updates; each session serializes its own writes. Successful stops remove the binding; failed cleanup stays retryable at the next startup.
- Cleanup requires positive stop evidence before releasing bindings and guards. Guards are armed before assign, cover the detached launch race, and watch idle teammates' owner sessions. Session end hands worker stops to one detached parallel cleanup process. Headless normal exits also terminate background descendants.
- A guard exits once its watcher process is gone. Before, a guard whose watcher died slept forever with no cleanup path. It exits 1 with `watcher … exited before cleanup` when no cleanup ran (`tests/cli_check.py`: guard exits 1 once its watcher is gone before cleanup).
- A watcher retries after a marker read fails (a torn write, missing `owner`) instead of dying silently (`tests/cli_check.py`: watcher survives a torn marker).
- A selector cleanup that finds no worker waits up to 30 seconds for an assign cut short by an abort to reserve one. Before, it finished empty and the late worker had no cleanup (`tests/cli_check.py`: selector cleanup waits for a worker reserved after abort).

## session-handoff: resume reads footprints, not every call

- **`resume_pack.py` writes `footprints.txt`**: one block per turn with the prompt (`asked:`), the agent's closing words (`said:`, its account) and a pointer per call that edited, changed state, delegated or failed (`T<n> S<NN>:<line> L<log line>`). Pointers only; the evidence stays in the slices and the log. On session 6d861226: 20,364 bytes, against 246,902 bytes of scout reports read in the old flow.
- **Subagent logs are packed only with `--subagents`.** Each agent's report is already in the main log; the 28 subagent packs were ~90% of that resume's volume.
- **RESUME Step 3b**: read `user.txt` and `footprints.txt` whole; open evidence only for turns that claim done/verified/pushed, that failed, or that the next step depends on; write `timeline.md` with account, evidence and a light (`lit` / `dim` / `dark`) per node, copied to `.claude/footprints/<sid8>.md` at CREATE.
- **Claim gate**: a `full` line needs `footprints.txt` read whole and `timeline.md` whose `lit` nodes cite a read slice page or a read `scout-T<a>-T<b>.md`. The per-manifest-group `scout-<range>.md` rule is gone (it refused per-batch reports).

## byo-provider 0.6.0

- **Workflow agents run on your provider.** Their conversation is closed to hooks, so the mod keeps its own record per workflow agent: the task (`agent.spawn`'s prompt), each gate answer, and each tool result `tool.call` hands back (matched by `tool_use_id`). Live test: a 2-agent workflow, each agent 2 gate steps, both Read results recorded, `messages-denied` 0, `gate-fail` 0, both answers right. The routing log adds `kept`, `promptChars` on spawn and a `kept-result` line per tool result.
- Limits: the record has only the task, answers and tool results: what the engine adds to a workflow agent's request (12 messages in the test: reminders, context) is not sent. A run whose script is hidden gives a placeholder prompt, which the mod cannot tell from a real one. Mid-run compaction of a workflow agent is not handled.

## byo-provider 0.5.8

- **Workflow agents stay on Claude.** The engine closes a workflow agent's conversation to hooks (`$.session.messages({ agentId })` gives `{deny}`), so every gate step of one failed (`this loop's conversation cannot be read`) and its workflow broke. Tier lines, `agents=` and `follow` now skip agents a Workflow script starts; the routing log records `workflow: <runId>`.

## byo-provider 0.5.7

- **The band says only whether routing works**, in one folded line: `agents=<mode> · ✓ routing ok · 13 → default · 400 steps ok`, a `default.conf` link for the tier lines, and `✗ <n> failed (<who>: <why>)` in red. Fold and hide as quick-say; `/provider-switch band` shows a hidden band.

## byo-provider 0.5.5

- **`haiku=` / `sonnet=` / `opus=` in `default.conf` route new subagents by the tier of the model they resolve to** (a profile name, or `claude`), ahead of `agents=`; a tier with no line falls back to `agents=`. A bad profile is a toast and that agent runs on Claude. Subagents only: the main loop is not routed by model.
- **The pane is now a band above the prompt** (`ui.render{AbovePrompt}`, as grok-bot-watch and quick-say draw), shown from the session's start with the new-subagent mode and its tier lines. The `Pane` and every `$.ui.open` are gone: an unasked pane was placed only in a terminal at least 144 columns wide, so it never showed.

## byo-provider 0.5.4

- **`agents=` in `default.conf` sets the mode a session starts in** (`follow` | `claude` | `<profile>`), so new subagents can go to your provider without typing `/provider-switch agents <profile>` after every session start. A bad value is shown as a toast and the mode stays `follow`.

## byo-provider 0.5.3

A second gated review (deepseek, 103 gate steps) of 0.5.2 found the `tools:` parser still wrong on real YAML; each case re-run here.

- **`tools:` lists skip `# comments` and blank lines.** 0.5.2 stopped a `- A` list at the first comment (`Read`, comment, `Bash` gave only `Read`: a regression), kept trailing comments in the item (`Grep  # read-only`), and read `tools: # ro` as a tool name. A flow list may span lines.
- **`disallowedTools:` removes tools** on the gate path too (e.g. `disallowedTools: Edit, Write, NotebookEdit`).
- **`timeout` below 1 s fails** (`timeout=0.5` was accepted under a "1..590" message).
- Docs: `GATE_TIMEOUT_MS` is ms and overrides the profile's `timeout` (seconds); the gated main loop lacks `switch` because `hooks/schemas.ts` has no schema for it.
- Known, not fixed: a comma inside a quoted tool name splits it (no real definition does this).

## byo-provider 0.5.2

Fixes from the adversarial review a gated `pr-review-toolkit:code-reviewer` ran on deepseek (all steps answered by the gate), each checked against the code; advisor set the scope.

- **An agent's `tools:` in YAML list form narrows its tools.** `tools: [A, B]` and a `- A` block list were read as empty, so the agent got every tool (fail-open). Comma, flow and block forms now parse; an empty `tools:` still means every tool.
- **`compaction` and `model_context_window_exceeded` stop reasons pass through** instead of becoming `end_turn` (a cut answer read as final). llm-gate probably never sends them.
- **`timeout` is really checked.** `timeout=abc` or `timeout=0` became 120 s silently; now the profile fails, naming the value. `timeout=` with no value still means 120 s. A bad `GATE_TIMEOUT_MS` fails with its own message, and the timeout text no longer blames `GATE_TIMEOUT_MS`.
- **README:** `status` lists the profiles folder (it never showed a gate config); the `switch` tool exists only while the main loop is on Claude.
- Not changed: finished agents stay in the routing map, because a resumed agent (SendMessage) gets no new `agent.spawn` and would fall back to Claude. A gateway answer without `usage` is still logged as a failure; llm-gate sends `usage`.

## byo-provider 0.5.1

Owner 11-08: the gated `pr-review-toolkit:code-reviewer` (deepseek, effort max) ran 60 tool calls in 35 min and stopped mid-review with no report. Its last steps used 11238 and 13761 output tokens against a 16384 cap that also held the 15360 thinking budget.

- **`max_tokens` = 16384 + thinking budget** (31744 at `max`), so thinking cannot use up the answer. llm-gate accepts it (probe: `status 200`, `end_turn`).
- **A thinking-only answer fails the step** with its `stop_reason` and output tokens, instead of an empty answer that ends the loop without a word.

## byo-provider 0.5.0

Owner 11-08: a gated `pr-review-toolkit:code-reviewer` ran 12 tool calls on deepseek (effort max) and then failed with `$.http.fetch(…) aborted: no complete answer within 30000ms`, the host's fetch limit, whatever the profile `timeout` said.

- **Requests go through `curl`** (`$.process.run`, up to ten minutes): token in the child's env via `--variable`/`--expand-header`, body on stdin, neither in argv. A 115 s `effort=max` answer now passes (`gate-answer` `status:200`, `ms:115653`). Needs curl 8.3 or later. A `turn.step` hook held 45 s with no engine limit (probe).
- **`timeout` is checked**: 1..590 s, else the profile fails. `gate-answer` logs `ms`.

## byo-provider 0.4.2

- **The `switch` tool reads its `args`.** A registered tool's input fields sit on the `tool.call` event itself, not under `input`; 0.4.1 read `e.input.args`, so every call ran `status`.

## byo-provider 0.4.1

Owner 11-08: the main agent should switch routing itself, the way tmux-agent's `reload` tool runs `/reload-plugins`.

- **Tool `mcp__byo-provider__switch`** (`{ args }`) runs the same code as `/provider-switch <args>` and updates the pane. A subagent's call is denied, so a gateway model cannot move loops.

## byo-provider 0.4.0

Owner 11-08: a gated `pr-review-toolkit:code-reviewer` got the main prompt, not the reviewer's; the definition is a file the mod can read.

- **A gated custom subagent uses its own definition.** At spawn the mod keeps the agent's `subagentType`; at each gated step it reads the definition file (`<plugin>:<name>` from the plugin's install folder, `<name>` from `.claude/agents/` then `~/.claude/agents/`), sends its body as the system prompt and narrows the tools to its `tools:` line. The engine's own types (`general-purpose`, `Explore`, `Plan`) have no file and keep the main prompt. The route log's `gate-request` carries `agentType` and `agentDef`.

## byo-provider 0.3.1

Owner 11-08: ship an example profile and keep it current with each new key.

- **`default.conf.example`** in the mod lists every profile key with its values; a missing profile's error names it. Update it with every new key.

## byo-provider 0.3.0

Owner 11-08: the gateway token must be settable without showing it in settings, and effort must be settable; keep one path option and put the rest in config files (like `~/.config/agent-tmux/profiles`).

- **Profiles; one option.** The only plugin option is `path`, the profiles folder (default `~/.config/byo-provider/profiles`). Each `<name>.conf` holds `url`, `token`, `model`, `effort`, `timeout`, read at each gateway request; `default.conf` is used when no name is typed. The `url`, `token`, `model`, `timeoutSeconds` and `agents` options are gone, and so are the `GATE_URL`/`GATE_TOKEN` env overrides. `/provider-switch use|agent` take a profile name.
- **`/provider-switch agents <profile>`**: new subagents use that profile while the current loop stays where it is (`GATE_TEST_AGENTS` now sets the same mode).
- **effort** `off|low|medium|high|max` sends `thinking` disabled or a budget of 2048 / 6000 / 12000 / 15360. `output_config.effort` and `reasoning_effort` were accepted by the tested gateway with no measurable change; `thinking` budgets were (7 / 366 / 1528 output tokens for off / 1k / 6k).

## byo-provider 0.2.0

Owner 11-08: cc-switch is the owner's own manager, most users do not have it; the mod needs plain gateway options and a view of what it routes.

- **Gateway options are `url`, `token` and `model`.** The `ccSwitchProvider` option and its sqlite read are gone. `model` is the default for `/provider-switch use` and `agent` when no model is typed.
- **A `byo-provider` pane** lists each loop on your provider, its model and last gate step, the new-subagent mode and the redacted gateway. It opens on `/provider-switch status` and while a loop is on your provider.

## byo-provider 0.1.0

Owner 11-07/11-08: switch between the Claude subscription and a self-hosted Anthropic-format gateway inside one session, with no reverse proxy carrying the Claude credential.

- **New mod `byo-provider`.** `/provider-switch use|agent|agents|off|status` picks which loops (main, a subagent, a fork) are answered by a gateway model; it answers `turn.step` without `next(e)`, so env is never touched and every other loop stays on Claude. Verified on 2.1.319: tool execution through the gateway, parallel gated subagents beside a Claude main loop, the reversed case, switch back to Claude without a 400, timeout and interrupt as a visible `[byo-provider: …]` failure.
- **Private settings are plugin options** (`userConfig`: `ccSwitchProvider`, or `url` + `token` with the token in secure storage, `timeoutSeconds`, `agents`), never in this repo.
- Limits: auto mode refuses non-read-only tool calls a gateway model makes (use `default`/`acceptEdits`); MCP and plugin tools are not offered; non-streaming; a gated loop sends its full context to the gateway.

## session-recall 0.14.3

Owner 11-06, mod audit (`.workflow/202611061900-tree-workflow-mod-audit/consensus.md` M3): the "pasted lines of your own earlier replies" note was 122 of 193 injections, and 78% of the lines it quoted were already in the prompt.

- **A pasted run of your own reply lines is still kept as `#qN`, with no note to the model** (`recordQuote` stays; the `notes.push` is gone). A later `#qN` in a prompt still finds the reply and lines. The commit hash and session id note is unchanged.
- **`compaction-recall.sh` lists human prompts only** (`.origin.kind` absent or `human`): plugin and task-notification rows were 40% of the recalled "verbatim user prompts" (`The quick-say plugin sent a message: ...`). Worker transcripts have no `origin`, so they still count.
- Not changed: `owner-asks` `snapshot()` stays uncapped. It writes the full `owner.asks.jsonl` projection (a test pins the equality) and the recall hook appends it after the byte cap on purpose, because a dropped ask is the failure it guards against. A cap needs a decision on where (the resume reminder only?).

## agent-should-know 0.4.1

Owner 11-06, mod audit M1: 45 of 45 early context reads were followed by the same card as a prompt.

- **A card shown while a turn runs is sent once.** The prompt is held. If the turn reads the early line (the next main-loop tool result), that read is the delivery: the receipt is saved, the card leaves the band, no prompt follows, and no verdict row is logged. If the turn ends first, `turn.complete` sends the prompt then (it reads `s.early` before clearing it). A second card in the same turn sends the first one's prompt at once. A card shown while no turn runs is sent as before.

## quick-say 0.6.2

Owner 11-06, mod audit M2: the git gate fired 20 times in one session (8 within 30 s of the last), and the semi-auto suggestion was accepted 0 of 45 times.

- **The git gate key is the dirty files only.** A commit the gate asked for no longer makes a new state, so it does not fire again. The first commit after a dirty state still gives one "not pushed" reminder.
- **半自動 no longer suggests a combo** (`suggest()`, `$.prompt.suggest`, the model pick are removed; `permissions.txt` loses `$.prompt.suggest`). The default mode is unchanged: 手動 returns before the git gate, so making it the default would also turn off the git and "shall I?" gates. 自動 is unchanged.

## quick-say 0.6.1

Owner 11-06: 「交接要讀最近兩天同一條工作線的每一份 太多了啊 理論上接續不就是更之前分析到哪？ 然後補空洞嗎」「最笨 24 hr 內啊」「然後 內部 agent first」.

- **5 前情提要 reads the newest handoff's session plus the holes**: the chain is read as handoff text; a reading pack is built only for the newest handoff's writer session and for chain sessions from the last 24 hours that no handoff's "Sources Read" marks `full`. The same change lands in session-handoff (RESUME Step 1, Step 3b.1, Handoff Chaining; CREATE item 7 and the template's new `## Sources Read`). Scouts use the CLI's built-in subagent first and stay within the live cap.

## quick-say 0.6.0

Owner 11-06: 「目前使用上 我覺得用字、交代、細節不夠好 尤其是前情提要 使用下來 agent 都在偷懶」「quick-say 為啥不能分離出選項 config … 現在寫死很難測也」.

- **The combo texts live in `hooks/phrases.ts`, data only**: `register.ts` checks the list once on load (non-empty fields, unique hotkeys, `{{<hotkey>}}` embeds; combo 8 embeds 7). A hooks module may import only code files, so the list is a `.ts` data file, not `.json`. Tests check behavior (each combo fills its own text, the checks throw on a bad list) instead of pinning every text, so a wording change no longer touches the tests.
- **5 前情提要 closes the shortcuts a 15-use audit found** (`.workflow/202611060900-w46-backlog/w46-17-recap-audit.md`, 6 owner corrections): build each session's reading pack (`resume_pack.py`, session-handoff RESUME Step 3b), read `user.txt` yourself and every scout report or slice, tell the story by the handoff's Timeline nodes, label each session with the skill's one-line `full`／`partial` shape, sort open items into answered / asked-not-done / agent proposal, at least 3 named verifications (HEAD = origin is an environment check), stop without a menu and ask through AskUserQuestion.
- **0 收工 keeps agent proposals out of the owner's questions**; 4, 7 and 8 read as Traditional Chinese (Taiwan) with the same meaning.

## grok-bot-watch 0.18.2

- **The main bot's pinned row no longer reads as the open bot** (2026-11-06): the app nests a `Pinned Bots` group inside `Bot list`, and the main bot's pinned row keeps `aria-current="page"` with the same UUID while another bot is open. `send.mjs` refused with `not-open`, `transcript.mjs` restored the wrong bot, and the sidebar listed the main bot twice with `current: true`. Every row read now skips the pinned row (`ROW`/`CUR` in `bin/send.mjs`, the sidebar READ). 77 skill tests pass; the old selector fails 9.

## grok-bot-watch 0.18.1

- **A header-less text is refused before any check or connection** (W45-2): `main()` in `bin/send.mjs` trusted the injected check alone, so a caller whose check returns null (the once wrapper) skipped `HEADER_RE` and could send a text with no `[w:<sid8>] ⟨<agent>⟩` header. `bad-header` is now one of the early refusals, with tests for bot 168d152a. The skill's `scripts/send.mjs` carries the same change.

## owner-asks 0.1.0

Owner 2026-10-30: 「我覺得當初…合併一起的想法太天真 應該拆開」「audit 這件事應該是獨立的ＭＯＤ」「我只知道 專發送出系統內建的 heads-up 以及其他功能 這兩塊」.

Owner clarification, 2026-10-30: 「是同件事 同個 mod」「一個是本來的一個是切出去新增的」. `agent-should-know` is the original mod, for the built-in heads-up relay only. `owner-asks` is the new mod split out of it for every other feature. It holds the ask list now; the audit will be added to this mod after research, not to a third mod. Research notes remain in `evals/retro-metrics/2026-W44/opinions/`.

- Split raw owner messages into an independent mod, with its own state directory and plugin store. One record per owner UUID keeps exact text, origin, engine door and owner-body span. Only committed composer/bridge messages enter the source; plugin notices and other engine rows never do.
- Derive the existing recall projection directly from the message source. The existing compaction hook reads it once after compact; one engine tool result carries a reminder after resume. No per-turn index, item classification, task state, supersede, judge or gate.
- Keep a serialized writer and the b893262 staged reload handover: no source IO before swap, drain before explicit reload, and no old writer after swap. Recovery reads disk messages rather than engine-state CAS. Failures do not turn capture off. A small failure record is queryable through read-only `/asks`.
- Audit has no runtime code. Research notes remain at `evals/retro-metrics/2026-W44/opinions/`; existing owner files are not moved or deleted.
- Add `scripts/test-owner-asks-engine.py` to run both independent mods in an interactive throwaway session. No push, install or plugin toggle is part of this candidate.

## agent-should-know 0.4.0

Restore the 0.2.1 relay code from `171a49f` in a new commit. Keep the built-in heads-up relay, Learn more, handled log and `/heads-up` only. Bump the version to 0.4.0. Owner message indexing belongs to the separate `owner-asks` mod. Neither mod depends on the other.

Earlier owner decisions, 2026-10-30: Q1 「那為啥不鎖定 0.2.1 先用就好？ 然後持續開發下去？」; Q2 「從穩定版移除，只做離線研究」 for the online audit; Q3 「relay 穩定後另做下一版」 and 「只存你的原話和出處，在壓縮和重開時各提醒一次，加一個唯讀 /asks 查詢。不需要判官，也不加新的 gate.」. The split above replaces the combined candidate; the owner keeps the local 0.2.1 relay pin while testing.

Historical entries below describe earlier versions, not the current relay scope.

## agent-should-know 0.3.2

Owner 2026-10-29: sessions froze with the mod on (「根本卡住」).

- `/reload-plugins` and source refresh now keep storage idle during `session.start`. The engine stages the new instance before it unloads the old one. Eager recovery raced the old diagnostics, ledger, projection and audit state writes. The first dispatch after swap reads the settled baselines. Each registration owns its observer state; old callbacks cannot reset a new registration. Explicit reload cancels the audit and drains its write queues before it continues; an unchanged module resumes after the command. State saves share one queue, so concurrent callbacks cannot use the same CAS version. A recovered pending audit reports UNKNOWN and keeps the observer on. Diagnostics failures show a short error in the notice, with one stable warning key per turn, rather than point at an absent debug log. ASK035 adds staged replacement, delayed audit and callback, concurrent CAS, pending recovery and diagnostics regressions. Real engine 2.1.312: pending reload kept `/asks` on, changed the instance, and produced no CAS or diagnostics failure notices.
- Owner 12:20Z: 「但可以不要一直重複發送嗎」. Remove the full `Native owner ask index` from tool results. Each owner prompt and new ask calls `cancel`, which advances the audit epoch and rearmed the old reminder. The SessionStart projection remains the reminder after compaction or resume; audit cancellation stays intact. ASK034 covers five owner turns and compaction, resume and reload recovery without repeated full index blocks.
- Owner asks from the engine's `delivery` door keep only the owner's lines as items when the complete mid-turn wrapper is present. The original text and item offsets stay intact; a typed copy of the wrapper stays literal.
- A resumed instance adopts the existing ledger and projection as its write baseline. It keeps historical ledger bytes separately from native owner rows, appends new asks, and projects those new asks without granting disk history owner authority. Later changes by another writer still raise `integrity mismatch`; resume does not archive files.
- Audit results are reports, not environment warnings: an UNKNOWN result no longer enters the next audit's coverage or nests earlier notices. The notice shows `coverage` for a coverage gap, or at most 120 reason characters, plus the audit file path. The audit JSON keeps the full reason; coverage gaps still force UNKNOWN.
- `/asks on` clears shown warnings, so a still-present condition shows once more (owner-accepted 2026-10-29).
- Root cause: a warning fed itself. `notice` writes a transcript line with `ui.log`; the engine keeps that line as a `session.append` row (origin `engine`); the mod's `session.append` hook traces 5 rows; each trace of a diagnostics file over 1 MiB calls `notice` again. Session ed52bad5: 13491 `diagnostics size warning` rows in its transcript from 08:10 to 08:46, and the owner's prompt waited 626 s behind the trace queue.
- `notice` logs a warning only the first time its text is seen (the `/asks` status still lists it); the main agent's next `turn.start` clears `diagnostics not saved`, so a failure in a later turn is shown again. A successful save does not clear it: the notice's own echo row traces, and with intermittent write failures each echo showed the notice again (review ASK032-03: 21 notices in 101 writes). A failed diagnostics write logs its error to the debug log, and the band says `diagnostics not saved; error in the debug log`, so an error text that changes on each call cannot start the loop again.
- The judge reads a reply that is one ```` ```json ```` fence and nothing else. Remote session 797196d8: 11 of 11 audits UNKNOWN, 10 of them `protocol: invalid JSON`; the 0.3.1 one (`output_tokens` 3696) excerpt starts with a fence. `maxTokens` did not fix this.
- Turn end no longer posts every earlier warning again (797196d8: 7 to 8 `turn end: audit UNKNOWN` lines per turn end). Each audit result is logged once, when it settles.
- The `notice` and `/asks` text use the mod version; they said v0.3.0 since 0.3.1.
- Diagnostics rows go to segments of at most 256 KiB (counted in bytes, as `fs.list` reports them): `diagnostics.jsonl`, then `diagnostics.1.jsonl`, `diagnostics.2.jsonl`, and so on. A trace reads and rewrites only the current segment, not the whole history (ed52bad5: 1 to 4 MiB per trace, about 5 traces per row), and rows past the 4 MiB `fs` limit are still saved. The first trace finds the last segment with one `fs.list`; an older full `diagnostics.jsonl` stays as it is and is not read again. No row is deleted; the size warning counts all segments, and retention stays the owner's decision.

## agent-should-know 0.3.1

Owner 2026-10-29: 「一直亂噴 很煩」 (every turn logged `audit UNKNOWN`).

- The audit `model.complete` sets `maxTokens: 16000` and `timeoutMs: 180000`. Without `maxTokens` the API default is 1024 tokens; with high effort and one `items` row per owner item, 15 of 17 audits across 4 sessions ended `model empty-reply` or `protocol: invalid JSON` (1 more was `api-error`, 1 parsed). Root cause from the API contract (`mods/types/claude-code.d.ts`, `maxTokens` default 1024), not yet confirmed on a live reply.
- An UNKNOWN result file keeps `output_tokens` and a 500-character `excerpt` of the reply, so the next failure shows its cause.

## agent-should-know 0.3.0

- Report audit FAIL, UNKNOWN, state errors and incomplete cleanup through `ui.log` and the band. Never deny a tool.
- Remove the Stop gate's audit IPC. Keep independent claim binding. Compaction caches carry historical context and coverage only.
- At start, use `store.delete` for the five known empty-sid keys. Preserve every other key and all owner files.
- `/asks` shows native owner UUIDs and item spans. `/asks off` cancels in memory before persistence; `/asks on` starts a new epoch.
- Freeze the final reply, native rows and tool results for one audit. A tracked timer runs `model.complete` with a measured 60000 ms deadline. Late results cannot publish across off, clear or a new owner message.
- `/asks migrate` inventories and backs up old `*.asks.jsonl`, then archives them under `_v0.2-archive/`. It preserves the new `owner.asks.jsonl` and is a no-op on a second run.
- Diagnostics retain their bytes. A size warning leaves retention to the owner. Disk caches never restore a current PASS.

## agent-should-know 0.2.1

Owner 10-28: 「/asks 的版本 revert 啊」.

- **Reverted to the 0.1.8 code** (card relay and log only). 0.2.0's ledger, alignment hold and self-audit are gone. After a resume, the 0.2.0 band showed `log: /.local/state/agent-should-know/unknown/2026-10-28-.log` and `held: tamper:ledger · store-error:HooksError`. From then on it denied every non-read tool, even `rg` and `git log`. Owner messages, `/reload-plugins` and `/asks off` did not clear it. The version is 0.2.1, not 0.1.8, because `sync-mods.sh` keeps an installed version that is newer than the release.
- The settings Stop gate (`claim-evidence-gate.sh`) runs its audit branch only while `audit/active` exists, and 0.2.1 no longer writes that file.
- **Migration on a host that ran 0.2.0**: move every leftover `~/.local/state/agent-hooks/<sid>/audit/active` aside (for example into `~/.local/state/agent-scripts/asks-0.2.0-backup/<sid>/`). If one stays, that session's Stop gate asks for a self-audit verdict on every reply ("Self-audit … wrote no verdict"), and no mod will write it.

## grok-bot-watch 0.18.0

Owner 10-28: 「同理 grok bot watch … 也要一起看」.

- **A wake no longer waits for the long turn**: a wake was a plugin prompt, which runs only once the session is idle; in the 10-28 transcript scan (sol, argon) a reply that settled mid-turn waited up to 3.9 min. While the main loop's turn runs, the wake now parks and goes with the main loop's next tool result (`tool.call` `context`, origin engine only), once; a turn with no further tool call gets it as a prompt at its end, stamped `(ready HH:MM, delivered HH:MM: N min later)`. The tmux-agent mod's pattern (0.45). The `watch` tool texts say so. 2 tests.

## agent-should-know 0.2.0

Design: `.workflow/202610281332-claim-vs-reality-audit/` (base design plus `design-v3-delta.md`; sol r2/r3 reviews).

- **Owner ledger**: every message the owner types or sends from the phone is one row, kept whole, in `<day>-<sid8>.asks.jsonl`; a typed slash command is one row. A message from a peer, a plugin or the system is information, not an owner row. New rows wait in `$.state` with a pending count until the file write lands, so a resume reads coverage `unknown` when rows may be missing; rows read back from the transcript are `unconfirmed` and open no alignment duty (they stay in the audit and in `asks-open.md`; a correction made before the mod loaded gets no Retro). Neither lets an audit PASS until `/asks confirm`.
- **Alignment hold**: Haiku classifies each owner message (correction, directive, passive) against the agent's claims since the episode began. Until the agent writes the `U<n> 「…」 →` line or a `Retro U<n>:` block, only reading tools run; a Retro is checked by Haiku before the act, fail closed, and after 3 failures only the owner's `/asks release U<n>` lets it run (the episode cannot PASS). Reads are command shapes, not programs: `sed w`, `sort -o`, `git --output`, `rg --pre` hold, `rg -i` reads.
- **Self-audit at `turn.step`**: the main loop's final step is judged on `r.answer` verbatim (fork first, else the session's model with the episode's evidence whole, 60 s). The verdict goes to `~/.local/state/agent-hooks/<sid>/audit/<sha16>.json` for the settings Stop gate, bound to the generation at audit start; a late result is dropped. One JSON object; each finding is checked at its source; a PASS with a finding is UNKNOWN. Two FAIL rounds, then the reply relays each finding as `[audit] <id> <problem>` (REPORTED, held). `classic.Stop`, `classic.SessionStart` and `session.compact` hooks are gone: the runtime skips them for user mods.
- **Held**: the `audit/held` file (the gate's or the mod's) denies every tool that does not read, shown in red on the band, until the owner's own message. `asks-open.md` holds the open rows for the compaction hook; an edit to it, like one to the ledger or `audit/`, holds and is rewritten. `git blame` reads only with `--no-textconv`. A supersede quote is at least 4 characters. `/asks` prints the state; `/asks off` turns hold and audit off for the session.

## agent-should-know 0.1.8

- **The early card is whole and reaches the model**: sol and argon (10-28 review) found two gaps in 0.1.7. Another plugin's own `$.tool.call` also took the card, but its context reaches no model (`claude-code.d.ts:13595`); the hook now takes only the model's own calls (origin engine), as tmux-agent does. And mid-turn the agent read only the card's line: it now reads the explanation too. The queued prompt stays, so the logged verdict is still the answer to this card (argon's single delivery would log the long task's reply). Mid-turn delivery is no longer unconfirmed: this session received tmux-agent notices as `tool.call hook additional context`, and argon found `hook_additional_context` rows before the next model request in the transcripts.

## agent-should-know 0.1.7

Owner 10-28: 「他會被 queue 住 然後有可能長任務 送出已經不知道過多久了」.

- **A card no longer waits for the long turn**: the relay is a plugin prompt, which runs only once the session is idle, so in a long task the agent read the card long after it showed, without its age. Now, while a main turn runs, the card's line and time go to the agent with the main loop's next tool result (`tool.call` `context`), once. The queued prompt is kept for the explanation and the logged verdict, and says when the card was flagged.

## quick-say 0.5.2

Owner 10-31: 「這要修掉吧」.

- **A mode change gives auto a fresh four-prompt count**: after 4 auto sends, pressing the mode button or running `/quick-say mode` cleared only the stop reason. The header looked resumed, but the next turn stopped again on `連續送滿 4 句` until the owner typed. A mode change now also resets the count, as an owner prompt does.

## quick-say 0.5.1

Owner 10-31: 「這個也是我想討論的 reivew 種類分級」「改呀 哪有不同意」.

- **9 驗收 splits review by kind**: reviewers check the objective part (bugs, security, evidence); the combo then asks for a scope／direction card (what was done, anything added or missed, any drift, which trade-offs need the owner). The card speaks of 使用者, so the text stays correct when 自動 sends it as the mod.

## quick-say 0.5.0

Owner 10-30/31: 「選項要改」「我覺得他應該是 FSD 那樣 可以切換自動、半自動、手動 的哨兵模式」「你沒懂吧 重想過 除了收工 我其他為啥都沒用過」.

- **Combos are the owner's own long texts**: a week of logs (local 837 owner turns, `.workflow/202610310045-quick-say-v05/phrases-week-sonnet.md`) showed only 收工 in use (21 times / 20 sessions). It replaced a long paste the owner already sent; the others replaced chases of 6–14 characters (「繼續」「搞定？」「ＰＵＳＨ啊」) that are faster to type. The keys now hold texts the owner pastes again and again, verbatim: 4 更深的問題, 5 前情提要 (`/session-handoff resume` plus a recap the owner checks), 6 規劃期 (state model first, plan after agreement), 7 指揮, 8 指揮＋loop (with a checkable end condition), 9 驗收, 0 收工 (now records the checkpoint). 接手, 審過再做, 離席照做, 進度續跑 and 做完推送 are gone.
- **Three modes** replace `[ ⚡ auto ]` and `/quick-say auto`: 手動, 半自動 (the 0.4.0 gates and suggestion), 自動 (also sends 續跑 or 驗收 as the mod; stops on a question, on none, or after four mod prompts in a row until the owner types). A new session starts 半自動 unless 手動 was saved; 自動 never carries over. `/quick-say mode`.
- **Log**: each shown combo, send, gate and stop goes to `~/.local/state/quick-say/<day>-<sid8>.log`, for the W45 trial.

## quick-say 0.4.0

Owner 10-23: 「你應該好好的去研究過往我 session 的發言、難處…要分有人在旁的發言 以及可能長時間不在長任務 loop or goal 的發言」; 「最笨就是讓 agy flash 每個 session 去研究說話以及遇到的問題」.

- **Two more combos from a per-session study**: agy-flash read 336 sessions one by one (all local, remote44 healthgo only, archives in, worker and headless runs out; every quote checked against the session file) and found 471 lost rounds. sol's earlier pass over a wider set of sessions points the same way. `5 接手` (start of a session: read the named handoff or the latest record, report in four lines, go on, never ask where the last session stopped) targets briefs that left the agent to guess. `7 離席照做` (the owner leaves: run the agreed plan to its acceptance, watch waits with a stall limit, stop only when done, blocked or a new approval is needed) targets long runs that stopped while the owner was away. `進度續跑` now asks for a four-line report. The keys are now 5-9 and 0; `收工` moved to 0.
- **Too narrow for six labels**: two rows of three when the band has room, else one row of cut labels.
- Not a combo's job: about 40% of the lost rounds went to work that missed the mark or was misread, and about 22% to rules or tools the agent should already follow. A button cannot carry the owner's deliverable, and a rule gap needs a rule or hook fix.

## quick-say 0.3.1

- **Combo texts from sol and agy**: both found the same four runs (sol, adjacent runs checked by hand: review 22 sessions, push 18, progress 16, wrap-up 5; agy, broader: 30 / 19 / 52 / 10). The four texts are sol's rewrites, which keep the limits the old ones broke: a plan-only task delivers the plan, deploy or reload only an authorized target, review fixes go back to the same reviewer for at most three rounds. `做完推送` adds agy's tests and pre-push check before a push.

## quick-say 0.3.0

Owner 10-23: 「你這選項怎來的…這樣我根本不知道你會發啥 然後就送出了」; 「很多時候花了兩三回合以上 都是同一件事 你不是該發現然後變成一個組合技嗎」; 「目前這樣只有表面能用 但沒真正改善我的痛點」.

- **Combos, not single phrases**: the owner's logs (sol and agy, independently: `.workflow/202610231450-quick-say-combos/`) show runs of 2-4 prompts on one thing: progress then 繼續 (52 sessions), review by sol + advisor until consensus (30), plan check then push (19), wrap-up (10). Four combos replace the five 0.1.0 phrases; `update title` is gone (not needed for the work).
- **A digit fills, it does not send** (0.2.0): the whole text goes into the prompt box; Enter sends it.
- **Follow-through**: at the end of a main-agent answer, a git gate (files this session edited and not committed, its commits not on the upstream) or a "shall I?" gate (the answer ends asking leave) sends one framed reminder that approves nothing; once per state, at most 2 in a row until the owner types. With no gate, `$.model.classify` picks the likely next combo and `$.prompt.suggest` shows its full text dim (Tab takes it). `[ ⚡ auto ]` and `/quick-say auto` turn it off; the header counts reminders. Bash-made edits are not tracked (README, Limits).

## session-recall 0.14.2

- **No `↩ quote` on a summary block**: the terminal draws the text between two tool calls as a summary (`isSummary`, a faint ` · summary`), and the transcript keeps the original, not the summary. Pressed there, `↩` could never find the reply and said "that reply is not among the answers kept (a reply still being written is added when it ends)", which never came true (owner screenshot 10-23: the block was a thinking summary). The button is now left off such blocks. 1 test; without the fix it fails.

## mods: types 2.1.309

- `mods/types/claude-code.d.ts` was written by 2.1.283 and lacked fields the engine already sends (`TurnStartInput.agentId`, `PromptSubmitArgs.asUser`, `AssistantMessage.isSummary`). Refreshed from 2.1.309; agent-should-know drops its `agentId` cast (no behavior change). `process.run` results now carry `isStdoutTruncated`/`isStderrTruncated`: the test mocks of agent-should-know, grok-bot-watch and session-recall add them.

## quick-say 0.1.0

Owner 10-23: 「很多時候 開始、結束 都說類似的話 交代而已」; 「幫我翻修過讓 agent 更看得懂、更明確」.

- **New mod** `mods/quick-say`: a band of five canned prompts. In an empty prompt, digits 5-9 send 開場 / 繼續 / 進度？ / 照做 / 收工 as the person's own words (`$.prompt.submit` with `asUser`), queued until the running turn ends. The phrases are the owner's most repeated prompts in the session logs (`update title` 12x first, the `/session-handoff … /shared-memory-intake` wrap-up 16x last, 繼續/順利？/處理啊 variants), each rewritten as one explicit instruction. Folded from the start, fold kept, `[ hide ]` until `/quick-say`, which also lists the phrases. Digits start at 5: the workers band numbers its rows from 1.

## using-grok-bot-app 1.1.0

- **`scripts/transcript.mjs <uuid> [port] [--tail N]`**: reads one bot's transcript tail without `agent-browser` (not installed on every Mac; session dc9d26c7 wrote CDP by hand for it, 10-22). It opens the bot, waits until the log text is not empty and two reads 250 ms apart agree (just after the click the log is empty: seen live), prints one JSON line, and opens the previous bot again unless another was opened meanwhile. It never types or sends. The restore and the CDP connection come from `send.mjs` (now exported as `restore` and `cdp`; the grok-bot-watch copy `bin/send.mjs` is synced by `scripts/sync-mod-core`, no behavior change there). SKILL.md Read names it as the default way; `agent-browser` is optional.

## agent-should-know 0.1.6

- **Placeholder paths pass scrub**: the README log sample and the tests used placeholder home paths under the macOS and Linux home roots, which `scripts/scrub.sh` flags as home paths (exit 1, a push blocker; W43 L2-3). The README now shows `~/github/…`, and the tests use `/h/me` as session-recall's tests do. No behavior change.

## session-recall 0.14.1

- **`↩ quote` on a reply not kept**: a reply of a turn still running (kept only at `turn.complete`) or one pushed out of the last 16 gave the toast "that reply is not among the answers kept" (owner screenshot 10-22, a turn waiting on a background agent). On a miss, `↩` now finds that one reply in `$.session.messages()` (the transcript so far) and adds only it, so the newest kept replies stay; `addAnswer` keeps one copy of a reply, so the same reply at `turn.complete` is not added twice (two copies made its excerpts name no place). 2 tests; without each fix the first fails.

## agent-should-know 0.1.5

- **A relay approves nothing**: the relay told the agent "if it holds, correct the work". In healthgo-mobile (10-20 09:54) the agent then made `gpt-6-astra` a code reviewer, a best-tier model that needs the user's approval (model-dispatch, 10-16). Seen by the built-in's next card. The relay now says: fix only within what the user already approved; a fix that needs approval (a model tier, a push, a deletion, a change of scope) is not made: name it and ask.

## agent-should-know 0.1.4

Owner 10-20: 「好像需要一個 pane 可以開啟 log 位置 然後計數 有幾筆 hands-up 發生在該 session」.

- **Band**: `▌agent should know v0.1.4 · N heads-up · M handled [ ⧉ log ][ ▾ fold ][ hide ]` above the prompt, by the band rules in `mods/README.md` (a band, as the other mods here, not a `Pane`). `⧉ log` opens the session's log; open, the band shows its path; folded from the start, the fold choice kept; `[ hide ]` until `/heads-up`, which also prints the count and path. Icons only when narrow. No hotkeys.
- **Count and file survive a reload**: the session's log path is kept in the store (`file:<sid>`); a start reads it back and counts its `flagged` and `handled` rows. A reload after midnight keeps writing the same file.
- **Card detection**: the band's texts are joined with a space. Before, an English card line ending in `.` with another plugin's row right after it ("summed.workers …") had no sentence end and was not seen.

## agent-should-know 0.1.3

Owner 10-20: 「這是原始完整的嗎」, on a relay that carried the card's line only; earlier 「系統的可以自動轉發成功 load more 版本」.

- **Learn more goes along**: the built-in writes the card's whole line and its Learn more explanation into its store file (`~/.claude/plugins/store/cc-plugin-you-should-know_builtin-*.json`, `sessions[].view`) when it shows the card. The relay now reads them there, so the agent gets both, quoted, and a two-sentence line is no longer cut. When the file cannot be read, the relay sends the line cut from the band and says why. Seen live 10-20 09:53 in healthgo-mobile: the stored explanation held the recommendation (another worker reviews stage 2) that the relayed line did not.

## agent-should-know 0.1.2

Owner 10-20: 「多 session 多 repo 並行時 這樣會混亂」; 「重點是每個 session 的要順序性看得出來 … 同 repo 多 session 可能時間性交錯」.

- **One log file per session, one folder per repo**: `~/.local/state/agent-should-know/<repo>/<day>-<sid8>.log`, headed by the repo, the full session id and its folder. Every row is `<UTC ISO time> · <sid8> · flagged · <line>` or `… · handled <card time> · <verdict>`, so a file reads in order and `cat <repo>/*.log | grep -v '^#' | sort` is the repo's timeline across sessions. Cause: one shared `log.md` took every session's rows in one list, a verdict written when its turn ended could land under another session's card, and two sessions writing at once could drop a row. The old `log.md` stays where it is; nothing reads it.

## agent-should-know 0.1.1

- **Verdict row**: the log took the answer of the main turn that ran when the card showed, not the agent's answer to the card. Cause: a plugin's `prompt.submit` carries no `turnId`, so the turn it is queued behind was not known. The mod now tracks the running main turn at `turn.start` and skips its end. Seen on the first live card (0.1.0, 10-20 06:46); the test now starts a turn before the card and asserts its answer is not logged.

## agent-should-know 0.1.0

Owner 10-20: 「每次一直複製貼上挺白痴的」; 「長任務下更像是 agent-should-know」; 「隔天醒來 我一眼就知道 可能發生了哪些偏差被校正」.

- **New mod** `mods/agent-should-know`: when the built-in `cc-plugin-you-should-know` shows an offer card, the mod submits the card's line to the main agent ("check it against the work; correct it or say why not"). A plugin's prompt waits for the running turn to end. The card is then hidden from the band. Each card is sent once; the last 20 lines are kept in the store, so a reload does not resend.
- **Log** `~/.local/state/agent-should-know/log.md`: one row per card (time, project folder, session id, line), then the main agent's answer (first 600 characters) when that turn ends.
- Limits: no API presses another plugin's button, so the built-in's Learn more is not run; the main agent's answer takes its place. Hiding is visual: the built-in keeps its view until two prompts a person typed clear it (the relay does not count) and runs no check meanwhile, so an unattended night logs the first card only. The line is cut out by its tag (`Heads up ·` / `You should know ·`) up to the first sentence end, so a two-sentence card keeps one sentence.

## delegation-templates: a brief never names result.json 2026-10-20

Owner 10-20: 「argon 剛才的通知和前面的結果重複」; 「統一預設多輪方式 … 每一 turn 分開 比較好吧」; consensus advisor + sol (r2 `VERDICT: CONSENSUS`).

- **Per-round result path**: a `tell` round gets a new result path on line 1 of its prompt. A brief or tell writes "the result's `summary` field", never "result.json". Cause: argon kept the first round's root `result.json` from a bare file name and wrote every round to both paths, so the collector sent one result twice. Paired with tmux-agent-tools (per-round "earlier round is closed" line; collector skips a byte-identical copy).

## model-dispatch best tier needs approval 2026-10-16

Owner 10-16: 「astra 濫用、亂用 害我 sol 用不了」; 「用 astra | fable | argon 要經過同意」; 「先問了 l2 也能正常用」.

- **Best tier asks first**: `fable` / `gpt-6-astra` / `gemini-4-argon` need the user's approval once per task, the L2 seat included; ask before the gate or recipe starts. A profile file on disk is not approval. A best-tier seat never takes implementation. Cause: an implement run on astra used up the Codex quota that sol shares, and the next sol review hit `quota_exhausted`.

## model-dispatch tiers and review ladder 2026-10-16

Owner 10-16: tiers decided on the hub model-tiers page, then 「可以 更新上去」.

- **IDs are floors**: §1 writes each model as "`<id>` or later" with a per-runtime column (Claude Code alias / Cursor / agy); a "—" cell means pick another runtime or a same-tier family.
- **Tiers** replace the cross-family table and Role tiers: best (fable / astra / argon, low/medium), better (opus / sol, medium+), exec, basic, cheap. Opus high/xhigh → best and sonnet xhigh/max → better stay a pending fallback until a §8 sweep passes. agy is backup only.
- **Review ladder**: L1 and TK run `sonnet` high (was medium); L1 adds agy flash 3.8 medium and Cursor grok 4.7 xhigh; L2 runs fable medium, else opus at `reviewEffort`. **No L3**: still blocking after L2 round 3 → stop and ask the user. The 2026-10-09 Codex step-up is withdrawn.
- Recipes: `plan-pipeline`, `spec-implement-dual-review-verify` (L2 fable → opus fallback, no L3); `consensus-gate` rejects `layer: 'L3'`. Tests: `test-plan-pipeline-ladder`, `test-review-gate-smoke.mjs`, `test-consensus-gate-ladder`.

## W43-3 deploy.sh --check and the deferred W43 rows 2026-10-16

Owner 10-16: 「所有你們討論後能做的就要做掉」 — the rows the W42 retro had deferred go in with W43-3.

- **W43-3** `scripts/deploy.sh --check`: the same layer checks with no write to `~`; exit 1 at the first layer that differs from the release. Rewritten files (settings.json, codex hooks.json / config.toml, agy plugin) are checked as fixpoints. Skips Layer 0 and the layers with no read-only check (agy statusline, codex-cu). Deploy and `--check` both end with `check-deploy-drift.sh`, which had no caller. `scripts/test-deploy-check.sh`: zero writes over 2,295 entries; one drifted pin → `[skills]` exit 1.
- **W43-7 root cause**: context-mode `hooks/pretooluse.mjs` self-heal rewrites `<config dir>/plugins/installed_plugins.json` (`lastUpdated = now`) whenever `$TMPDIR/context-mode-healed-<ver>` is absent — macmini had never run the hook (10-15). The drift probe now runs a throwaway copy of the plugin under `env -i` with a throwaway HOME and TMPDIR: the same self-heal also copies its own folder to a sibling found from the script's real path.
- **Lock direction** `sync-skills-lock.sh`: for this repo's skills the git tree hash decides; installed = tree ≠ lock reports "lock is stale" (was "installed is newer").
- **`--check` payload checks** (sol review): each locked skill must be installed, and every skill below a repo root must match its pinned tree hash; workflows compare the installer's full managed set and its manifest; mods fail on an unreadable registry or a registered version with no files at `installPath`.
- **W43-3b** skills CLI pinned to `skills@1.7.2` (deploy.sh, README); invariant `skills-cli-pinned`.
- **W43-3c** `scripts/sync-mods.sh [--check]`, deploy Layer 8b: an installed mod behind the release marketplace is updated, then re-read; a mod never installed is reported, not installed.
- **W43-4** `evals/retro-metrics/layer1-gaps.py`, `grok-bot-classes.py` (W42 scratch) in the repo; tmux dispatch briefs split from human (W42 window: 31 turns, $77.85 moved out of human). `recipe-usage-stats.sh` counts only inside `RECIPE_SINCE`; `ctx-usage-report.py` prints every row by default.
- **W43-5** grok-bot-watch replay keeps the last reply hash across a re-watch (one reply sent 3 times now counts resent 2). Offline tool only.
- **W43-18** claim gate: 還沒/尚未/未完成/not done are negative claims checked line by line; a label exempts its own line; a line naming a subject must find it in this turn's tool traffic. A background completion, plugin or peer message does not start a new turn. Replay on 62 real replies: 6 blocks (old gate 6).
- **W43-22** review-dispatch-gate covers Agent tool reviewers (W42: 71, 27 shopping): previous Agent reviewer BLOCK / no verdict in the same cwd → deny; the re-check is `SendMessage`. deploy moves the hook's matcher in place.

## W43-1 workflow agent cap 2026-10-16

New hook `.agents/hooks/workflow-agent-cap.sh`: at most 25 subagents per workflow run (owner 10-16: 「控制別太氾濫我沒意見」). W42 L2-2: one unattended night ran `design-vs-code-audit` with 33, 42 and 46 agents.

- Workflow agents never reach PreToolUse(Agent): the bol gate logged no row during the 10-10 runs, while SubagentStart wrote `workflow-subagent` markers. Claude Code 2.1.301 has no total cap; `CLAUDE_CODE_WORKFLOW_SIZE_WARNING_AGENTS` only warns (the `small` guideline, deployed 2026-10-09T16:31Z, stopped none of the 10-10/11 runs).
- PreToolUse(Workflow) starts a run key; SubagentStart with matcher `workflow-subagent` counts distinct `agent_id` under it. Above 25 it logs and exits 2.
- SubagentStart cannot cancel a launch: exit 2 puts the message into the new subagent's context, so agents 26+ each run one short turn and reply `CAPPED: W43-1 <run> agent <n>/25`. The run itself goes on.
- No run on record → count nothing, never deny. Two runs live at once in one session share the newer key (count runs high).
- One W42 `spec-implement-dual-review-verify` run had `agentCount` 26 (the report counted 22 transcript files), so the cap would have capped one of its agents.
- Stats: `~/.local/share/agent-hooks/workflow-agent-cap-stats.jsonl` (`start`, `counted`, `capped`, `no-run`; `agents` = count so far). Self-test `scripts/test-workflow-agent-cap.sh` (layer 0).

## W43-2 subagent count 2026-10-16

Three faults in the live-subagent count behind the concurrency cap (W42-1 showed 4 Agent calls in one message under a cap of 5 blocking the 4th; `evals/retro-metrics/2026-W42/evidence-w42-1/`).

- ① `subagent-lock.sh`: an empty `ts` (holder between `mkdir` and its write) read as age = epoch, so a second locker took the lock at once (reproduced: `rc=0 waited=0s`). Empty or non-numeric `ts` now means "not written yet": wait.
- ② `subagent-ledger.sh` no longer takes the lock. When the lock was busy, SubagentStart wrote the live marker but left its pending in place, so one subagent counted twice. It now writes the live marker first, then claims one pending by an atomic `mv` out of `pending/`: the count is briefly one high, never one low.
- ③ Leftover markers (14 on this host) belong to subagents of a process that died without SubagentStop. The ledger now also runs on SessionStart and clears `subagents/` and `pending/` on `startup|resume|clear`; `compact` keeps them (background subagents survive compaction).
- `scripts/test-subagent-gate-smoke`: new cases for each fault plus 6 concurrent calls x100 (`SMOKE_REPEAT`). Before the fix 5 cases failed (3 of 100 runs not exactly one blocked); after: `PASS subagent-gate-smoke`.
- Review fix (sol ckpt-a F1): with no lock in the ledger, the gate's `find "$LEDGER" "$PENDING"` could read live before a start and pending after it, and count one low (`observed=4 actual=5`). The gate now reads pending first; the smoke runs a start during the count in the gate's own order (`observed 6 >= 5`; the old order gives 4).
- Known, not changed: a waiter gives up after 5 s but takeover needs age > 10 s, so a dead lock with a `ts` makes gates skip the count for 5–10 s.

## scrub.sh default evidence dir 2026-10-16

`scripts/scrub.sh` with no `EVIDENCE_DIR` now makes a fresh `mktemp -d` outside the repo and prints `EVIDENCE_DIR=<path>` on stderr, instead of exit 1 before any scan. The same omission happened in two sessions (W42, W43). An evidence dir inside the repo still BLOCKs. Checked in a fresh clone: no args → `VERDICT: PASS` exit 0; `./ev-in` → exit 1.

## review-dispatch-gate 2026-10-16

New PreToolUse hook on `mcp__tmux-agent__assign` and `mcp__tmux-agent__tell` (owner: 「目前的確有審查氾濫＋reviewer shopping」; 「是否可以累積多一點有效率一起審 … 讓他們反問自己」). It enforces rules that already exist (judgment-rubrics §4 no reviewer shopping; model-dispatch §Review ladder: L2 cap 3 rounds, one full ladder per push checkpoint). Each deny is a question; one answer line lets the call through.

- Shopping: a new reviewer in the same session and dir while the previous reviewer has not returned PASS (a stopped one counts) → `tell` it, or add `LAYER:` (escalation) or `NEW SCOPE:`.
- Round cap: a `tell` to a reviewer that ran 3 rounds without PASS → advisor, then escalate with `LAYER: L3`, or stop and report.
- Batch question: the previous reviewer passed and commits are still unpushed → answer `BATCH: <what this review includes | why it cannot wait>`.
- A review brief names both `VERDICT: PASS` and `VERDICT: BLOCK`. Stats: `~/.local/share/agent-hooks/review-dispatch-stats.jsonl` (answers kept).
- No verdict: the previous reviewer is still running or exited without a report → wait or `peek`, or add `REDISPATCH: <why>` or `PARALLEL: <seat>`.
- Replay of this host's W42 workers in dispatch order: of 45 review dispatches, 16 followed a BLOCK reviewer with a fresh one (e.g. astra → sol → fable → astra → fable on one target) and 5 followed a reviewer with no verdict. Not covered: in-process Agent reviewers, other sessions, whether a review is needed. Known limit: every `tell` counts as a round.

## W43-6 / W43-9 / W43-10 rules 2026-10-16

Agreed by sol (round 2 `VERDICT: PASS`) and advisor; kernel unchanged (4.36.0).

- operator-defaults: tool lookup order (bundled or execution-location copy first, then `PATH`, report which); action checkpoint (unexpected result reported before diagnosis); a new ask during a review runs as its own round.
- judgment-rubrics: §4 cap also counts the same unmet expected result twice; §5 labels numbers measured or proxy, and a cause in a named app needs a probe there.
- session-titles: the rename and read-back run through `ctx_execute` (the context-mode hook redirects `curl` from Bash).
- model-dispatch: the commander reads the worker's diff before a second-model gate; for device UI work the commander relays only secrets and hard-stop steps.
- delegation-templates: IMPLEMENT gets device test-run matrix and prerequisites; REVIEW / VERIFY gets scope contract, callers, HARD, OWNER-ACCEPTED and a report file written as findings arrive.

## W42 close 2026-10-16

- Kernel 4.36.0-ironlaws, §Live truth: if something worked before but now fails, look up the method (skills, shared memory, run dirs, handoffs, past sessions) before you call it blocked or ask; treat it as a lead and, within approved scope, run it live and quote the result. Owner, W42: skills that worked keep "being forgotten".
- retro-agenda 1.14.0: §6.5 collects `retro-inbox/pending/` again before the report closes; §8 `updated.at` is the UTC at write time, and backlog states are checked again at close (unchecked ones stay, marked `UNCONFIRMED`).
- session-handoff: record the CLI and session ID when exactly one writer variable is present; otherwise mark the writer UNCONFIRMED. Record mistakes and corrections with evidence. Keep rule proposals in the retro inbox and name their files in the handoff. Resume reads recent relevant handoffs and the task's handoff chain, even when a previous session wrote them.

## grok-bot-watch 0.17.1

- `[ ▸ open ]` with no watch drew the same header as folded, so open looked like it did nothing (0.16.0). Open now adds one dim line that says what shows there and how to watch, as session-recall does; fold takes it away. Tested both ways, with the stored choice each time.

## grok-bot-watch 0.17.0

- `[ ✕ close ]` is back on the header when no watch is armed (`x`): it hides the band for this session only. The next watch or a bare `/grok-bot-watch` brings it back, and a new session shows it again. With a watch armed there is no close: an armed watch never leaves the screen. Fold (`f`) is unchanged and is not hide (rule 14). 0.16.0 removed close without being asked; the owner asked for it back.

## session-recall 0.14.0 · grok-bot-watch 0.16.0

Both bands are there from the session start, folded to their header line until opened.

- session-recall: the header shows from the start (`· nothing made yet` before the first asset). It starts folded; `[ ▸ open ]` shows the rows, and the choice is kept for the next sessions (`session-recall.fold` in the store). A folded band still lists the quotes in the prompt, since their `[ × ]` is how a quote leaves it. Unfolded with nothing made, one line says what will show there.
- session-recall: the quote rows put a space before `[ × ]` (before: `no such quote[ × ]`, and a long quote ran into the button).
- grok-bot-watch: the header shows from the start (`0 bots`), folded until opened, the choice kept (`grok-bot-watch.fold`). `[ close ]` is gone: the band no longer goes away.

## grok-bot-watch 0.15.0

The band follows the TUI design rules.

- The title carries the version: `▌grok bot watch v0.15.0`. The dim summary after it no longer repeats it.
- Buttons are a glyph and a word when the whole header fits them with the words (the workers band's rule): `[ + watch ]`, `[ ▾ fold ]` / `[ ▸ open ]` (it folds the band to its header, it does not hide it, so the word is now fold), `[ ✕ close ]`, `[ ✕ unwatch ]`. A narrow band shows the glyph only. Buttons are no longer dim; the uuid8, the preview and the history lines stay dim.
- `grok-bot-tui` (skill `using-grok-bot-app`, now `metadata.version: "1.0.0"` in its SKILL.md): the title shows `▌grok bot tui v1.0.0`, read from that field; a SKILL.md without it is an error, and a test ties the title to it. The terminal is restored on exit, SIGINT, SIGTERM and a crash; bracketed paste is on and a paste is never read as keys; Esc goes back from the detail and quits from the list; key names in the hints are bold.
- `grok-bot-tui` stops the `ensure.mjs` it started when it quits, so the app is never restarted after the TUI is gone (before: it ran on and could restart Grok Bot). Checked with a stand-in ensure on a private tmux server: one running before `q`, none after, and it never finished. `ensure.mjs` holds a SIGTERM from its quit of the app until the relaunch, so a stop never leaves Grok Bot quit and not relaunched (test: the hold spans exactly quit → launch).
- Not changed: a failed read already shows `▲` in yellow, not dim text alone. Rows get no 1-based number: no command takes one, and the uuid8 on the row is what `unwatch` and `/grok-bot-watch` take.

## session-recall 0.13.0

The band and the TUI follow the shared TUI rules (`mods/README.md`). Quoting shows what is in the prompt.

- Quote rows in the band: each `#qN` in the prompt shows above it with the reply and lines it came from (3 at most, then a count), and `[ × ]` takes it out of the prompt with its `>` lines. The mod reads the box on each edit (`prompt.edit`, observe only, nothing is rewritten). The band shows for quotes even before the session has an asset; sending clears the rows.
- `↩` is now `↩ quote`, not dim. A selection that runs past the reply is read line by line: each run of lines from this reply is a `#qN`, the other lines go in as plain `>`. The toast names each `#qN` and its lines.
- Band header: `▌session recall vX · N assets · M quotes`, no help text. Buttons `[ ⧉ tui ][ ▾ fold ][ hide ]`, `[ ⧉ ][ ▾ ][ ✕ ]` when narrow, not dim. `[ ▾ fold ]` keeps the header only (its counts still change) and `[ ▸ open ]` brings the rows back; `[ hide ]` still takes the band away until `/recall show`. Rows show `#aN`, the token you type. The per-kind counts are gone from the header (`/recall list` has them).
- TUI: the title carries the version and the count; the help line shows only when the list is empty. Key hints in bold. Esc quits as q and Ctrl-C do. The terminal is restored on SIGINT, SIGTERM, SIGHUP, a crash and exit. Bracketed paste is on, so a paste is not read as keys (smoke: a pasted `q` does not quit, Esc does).

## session-recall 0.12.0

The TUI shows assets only. Quoting a reply is done in place: select, copy, then the reply's `[ ↩ ]`, or paste into the prompt.

- Removed from the TUI: the answers tab, line marks and quote sending. It keeps open, preview (Quick Look), copy and `r` (`#aN` into the prompt). The snapshot no longer carries the answers' lines.
- `[ ↩ ]` with no copied text from that block no longer opens the TUI. A toast says to select and copy first. A block not among the kept answers says so.
- The mod refuses a TUI request without a `ref`. The mod still keeps the last 16 answers to find quotes in.
- Limit: `pbpaste` is macOS only. Elsewhere `↩` has nothing to read, and pasting into the prompt is the way to quote.

## session-recall 0.11.0

You can select in place in the transcript and quote the selection. A mod cannot read a selection until it is copied. Fullscreen copies a drag over a reply when the mouse button is released. The mod reads that copy at the moment you act.

- `[ ↩ ]` on a reply block reads the clipboard once (`pbpaste`). If the copied text is in that block and in its answer, it goes in the prompt under `#qN` at once. The mod keeps the lines it covers, part of a line included. The terminal's gutter and the reply bullet are dropped. A clipboard that is not from that block is never inserted: the click opens the TUI on the block, as in 0.10.0. Tested live with an SGR mouse hover and click in a scratch session: `#q2` with the selected text in the prompt. The model then said the quote was part of lines 1 and 2 of that reply.
- Pasting lines of a reply into the prompt makes a quote when the prompt is sent. Words typed before or after the paste on the same line are cut off at a space. The model is told which reply and which lines the paste came from, and the quote is kept as `#qN`. Tested live with a bracketed paste after typed words on the same line. The model named lines 2 and 3 of the reply.
- Matching ignores markdown marks, bullets, list numbers and all whitespace. A soft wrap that puts a break and an indent inside CJK text still matches. Text that two answers both hold names no place: the newest answer is not taken as proof.
- A prompt over 100 lines is taken as a pasted document and not scanned, so a long log never waits on the match. The answers' text is made comparable once per prompt.
- Limits: `pbpaste` is macOS only. Elsewhere `↩` opens the TUI as before. Text copied from a code block or a heading names no place, because those are not among an answer's lines. A paste glued to typed CJK text with no space between is read only when the whole line matches. An old clipboard that happens to come from the same block is taken as the selection. The quote's line numbers count the answer's quotable lines, not raw markdown lines.

## session-recall 0.10.0

Quoting a part of a reply now works from the transcript, and the model can find what was quoted.

- `#qN`: each quote the TUI puts in the prompt comes under a `#qN` line. The mod keeps, per session (up to 50), which reply each quote came from (its time and first line), which of its lines, and the text. A prompt with `#q3` gives the model that place and the lines beside the prompt, as `#aN` gives a row. The `recall` tool takes `kind: "quote"` (this session only). After a compaction, or after the `>` text was edited, the quote can still be found.
- `↩` on a reply block: with the pointer over a block of a reply (terminal only), a `↩` shows at its top right, over the text, so nothing moves. A click opens the TUI on that answer with the block's lines marked. A TUI already open in tmux jumps there. Enter quotes the block; space narrows it to a range. A mod cannot read the terminal's own text selection, so the range is picked in the TUI.
- The TUI's quote request carries `from: { answer, lines }`. A request without it (an older TUI) still works and gets a `#qN` with no place.
- Limits: a block of a reply still being written is not yet among the TUI's answers, and `↩` says so. Outside tmux the mod cannot tell whether a TUI is open, so `↩` launches as `/recall tui` does (in Warp: a new window; elsewhere: the command on the clipboard). A block made only of code or headings gets no `↩`. Quotes of other sessions are not listed. The hover reveal was checked against the engine types only, not drawn live.

## grok-bot-watch 0.14.0

The mod keeps where this session's reading of a bot stands. A watch records when it began (`since`). Each wake prompt says which reply it is and since when: `It is reply 3 from this bot to this session since the watch began at <ISO time>`. After a compaction, the session can tell what it already has. The band row adds `watching 2h`. Only replies that wake this session count. A reply for another session or for the owner is noise to this session, so it is not counted.

- A re-watch without an unwatch takes a new baseline, as before. It now keeps `since`, the wake and lost counts and the recent replies, and its tool reply says how many replies already woke the session. An unwatch ends them: a later watch starts at 1.
- Limits: a watch made before 0.14.0 has no `since`, so its wakes carry no position until it is watched again after an unwatch. The number is read before the submit: two wakes of one bot submitted before the first one is counted would both say the same number (wakes are 10 s apart, so this was not seen).

## session-recall 0.9.13

`tests/tui-smoke.sh` puts its tmux socket inside its own temp directory (`-S "$work/t.sock"`), so the EXIT trap removes it with the tree. Before, `-L sa-tui-$$` left one socket per run in the shared tmux directory: 58 of them were on this host. The mod itself does not change.

- Not verified: the 58 existing `sa-tui-*` sockets are left in place (live or stale not checked).

## session-recall 0.9.12

A subagent's MCP call keeps its link only when the tool's name has a making verb (`create`, `deploy`, `publish`, `upload`, `send`, `post`) as a word, in any case and split at `_ - . : /`, case changes and digits: `create_draft`, `createJiraIssue`, `CreateIssue`, `CREATE_ISSUE`, `drive.files.create`, `create2`. 0.9.11 matched the verb anywhere in the name, so `postmortem` or a read such as `getPostComments` kept the links a subagent's research printed. A name led by a read or a removal (`get`, `list`, `search`, `read`, `query`, `fetch`, `find`, `lookup`, `view`, `show`, `retrieve`, `describe`, `delete`, `remove`) does not count, unless it says `or`, `and` or `then` (`get_or_create_doc`). Checked against the 124 MCP tool names in this machine's transcripts: every creator among them (`createJiraIssue`, `createConfluencePage`, `create_draft`, `send_message`, `upload_image`) still counts. A verb run into another word (`createdraft`, `uploads`) is not seen.

## session-recall 0.9.11

A link a subagent's call printed adds no row, unless the call deployed, published, released, uploaded or opened a PR (in Bash or a context-mode shell) or was an MCP tool that creates, sends or posts (`createJiraIssue`, a Gmail draft). Seen on the real band after 0.9.10: row 3 was `github.com/o/r/pull/9`, a fixture URL a reviewer subagent's probe script printed, labelled with the subagent's own "Run probe script". On the subagent transcripts of the last 14 days (380 files), their calls gave 50 per-call URL hits; a sample of 40 read mostly as research and probes (release pages and docs a researcher read, `example.com`, fixture and test-server URLs, a tab list).

- What else a subagent made stays, since the start replay cannot bring it back (the main transcript does not hold a subagent's calls) and a parent's reply may not name it: a file it wrote, a picture it saved or sent, an Artifact it published, a commit, a push. A page it fetched (`WebFetch`, `ctx_fetch_and_index`) and a picture it Read are its research: no row.
- A URL that is only a host with no dot, port or path, and not `localhost`, is a URL cut at a column (`https://s`, `https://api`), not a page: it adds no row from a call, a reply or a prompt. Seen on the band after 0.9.10: row 4 was `https://s`, from a reply that quoted a cut URL. On the frozen 509-transcript corpus: `https://api` twice and `https://s` once. `http://nas/share`, `http://router/`, `http://mini:7717` and an IP stay.
- Limits: a subagent's link row added before this version stays until it ages out; the start prune does not judge it. A cut URL with a dot in it (`https://share.o17y31`) is not caught. A short host with nothing after it (`http://nas`) is taken as cut. A probe whose command has the word `release`, `publish` or `upload` in it (`bun probe.ts --mode release`) still adds its links.

## session-recall 0.9.10

A command that reads a session's transcript (`~/.claude/projects/…`) or this mod's own state (`~/.local/state/session-recall/…`) adds no link row: the links it prints come from old turns, cut or whole, not from anything it made. Measured on one frozen corpus of 509 transcripts: 11 of 225 per-call URL hits leave, all from such scripts (a staging API URL quoted in an old turn, `https://s` and other URLs cut at a column, a substack redirect, `terrain.o17y317.uk` from a scan of the terrain session). A commit, a push and a picture the command saved are read as before. At the next start, 0.9.9's prune can remove such rows already on the band, within its limits (below in 0.9.9).

- Reading means the path is in a script fed to an interpreter (`python3 - <<'EOF'`, `ssh host 'python3 -' <<'EOF'`), in an interpreter's `-c`/`-e` code (`bash -lc` too), or an unquoted argument (`cd`, a file). Naming it is not reading it: a commit message, a PR body, release notes, a comment, a note a `cat` heredoc writes, posted data, `my.claude/projects` or `.claude/projects-old` keep their URLs. A command that runs a deploy, publish, release or upload (outside its quoted text, heredocs and comments) is never judged here, as with the listing cap.
- A script that gets the path some other way (a quoted path such as `"$HOME/.claude/projects"`, an argument it builds, a default inside the file) is not caught: `bun prune-sim.ts <mod> <sid>` still added `127.0.0.1:8787` from the state it printed.

## session-recall 0.9.9

A noise fix now shows on the band at the next start, not once 80 newer rows push the old ones out. Seen on the real screen after 0.9.8: this session's top four rows were still the `diff` output 0.9.8 drops, kept from before the update. At each start the replay reads the transcript with this version's rules, and a link row leaves when the call that made it (same label, did not fail) shows its URL in the transcript and those rules no longer keep it. Simulated on the live sessions' stored lists: this session 11 of 51 leave (the `diff` rows, the Cloudflare walls, the `gh api` docs links), automation 2 of 57 (a Cloudflare Access login, a `127.0.0.1:8787` a read-only `ssh … grep/ps/find` printed), terrain 0 of 18, the old terrain session 0 of 51.

- A row whose call the transcript does not show printing its URL is not judged and stays: an output too large for the transcript (saved as a 2 KB preview), past the 40 URL lines `bin/transcript.mjs` keeps of one call, a subagent's call, a call that failed, a row added while the file was read. A later `cat` or `rg` with another label that prints the same URL does not judge it either. An empty or unreadable transcript prunes nothing.
- A URL the person wrote in a prompt never leaves, even when a tool printed it again and the row took the tool's label (a pasted form page Claude then clicked on). `bin/transcript.mjs` now also prints the link lines of the person's prompts; the replay itself does not read them.
- Only call-output link rows: a pasted link (`you`), a push, an Artifact, a picture, a file and a source stay, and so does a reply's link (the transcript gives it back).
- Only from the whole transcript file. When it cannot be read and the replay takes what follows the last compaction, nothing leaves. A prune that fails says so in the debug log and leaves the list as it was.
- What stays keeps its time, label and place.
- `find` with `-exec`, `-execdir`, `-ok`, `-okdir` or `-delete`, and `fd` with `-x`, `-X`, `--exec` or `--exec-batch`, is not a read: `find dist -exec wrangler pages deploy {} \;` and `fd -e html -x wrangler pages deploy {}` keep their URL (0.9.8 read both as reads).

## session-recall 0.9.8

More read-only commands are read as reads, and a command's programs are found where the shell runs them. Measured as per-call URL hits on the live path, 0.9.7 and 0.9.8 run on the same files (509 transcripts over 20 KB from 14 days, plus frozen copies of the three live sessions): 9 fewer, 8 from `diff <(cut …) <(cut …) | grep` analysis in this session and 1 a `printf` fixture; none added, no real page lost. Two pages the first draft dropped are kept and tested: a page a `curl -X PUT` published, read back with `U=$(jq -r .url r.json)`, and the login link `wrangler login` printed, found with `U=$(grep -oE … $L)`.

- Reads: `diff`, `comm`, `find`, `fd`, `stat`, `file`, `du`, `tr`, `column`, `nl`, `printf`, `basename`, `dirname`, `realpath`, `which`.
- A program inside `$( )`, `<( )` or `( )` counts, and so does `"$(curl …)"` in double quotes. A bare `SP=/x;` is no program, and an escaped `\"` does not end a quote.
- A program inside `$( )` or `<( )` never makes the command a reader by printing a file: its output goes into the command, not to the screen.

## session-recall 0.9.7

The browser tab a call ran in is not what it made. Claude in Chrome ends every result with the tab it used (`• tabId 1: "title" ("url")`): each click, screenshot, `find` or script on one page added that page again and moved it back to the top of the band, above what the session made. Measured as per-call URL hits on the live path (transcripts over 20 KB, 14 days, before the band merges duplicates): 487, 165 of them from `computer` alone (one form page 63 times). Now 247; every removed hit was a tab line (`computer` 165, `javascript_tool` 37, `find` 19, `tabs_context` 4, `browser_batch` 3) or an API error's docs link (12, `gh api`'s `"documentation_url"`). No hit was added.

- A `navigate` that lands on another page (a redirect) still adds the page it landed on; one that lands where it was told adds none, as `curl <url>` does. The reply that names the page adds it.
- `tabs_context*` is a read.
- Trade-off: a click that opens a new page adds no row (the new page was only in the tab line).

## session-recall 0.9.6

A request a login wall blocked prints the wall, not the page: those URLs add no row. Seen on the real band (screenshot of three sessions): a Cloudflare challenge, a Cloudflare Access login with a JWT that expires in 5 minutes, and a dash login redirect. Measured on the live path: terrain 13→11 tool-output URL rows, automation 4→3, all three removed rows were these. This session stays 16→16: its two wall rows left, and the two URLs the same call printed next took their places under the 5-rows-per-call cap: a catalog-card URL (`impeccable.style/worlds/cards/…`) and a local test page. Catalog cards are the next noise target. An OAuth `authorize?redirect_uri=` link is kept: a CLI may print one for you to open, and 14 days of transcripts (175 files) held none.

- Skipped: a Cloudflare endpoint (`/cdn-cgi/` challenge, Access login, trace) and a login page that sends you back (`/login?redirect_uri=`, `?next=`, `?return_to=`).
- Kept: a resized picture (`/cdn-cgi/image/`), an auth link to click (`login.tailscale.com/a/…`), a login page with no way back, any other page with `?next=`.

## session-recall 0.9.5

A second-model review (agy, VERDICT: BLOCK on 0.9.1-0.9.4) found five ways a real asset was lost. Four are fixed; measured on the two long transcripts, tool-output URL rows are 16 (14 before, the 2 new ones are the terrain site and its report page a deploy script printed), and automation's replay finds 15 pictures (11 before).

- A command that ships something keeps all its URLs, however many: the verb as a word of the command (`wrangler pages deploy`, `gh release create`, `npm run deploy`) or a deploy script (`deploy-web.sh`). A path that only names it (`~/deploy-stash-1`) does not count.
- A context-mode shell command that deploys or publishes (`ctx_execute` with `language: shell`, a `ctx_batch_execute` command) is read as Bash. Analysis in another language stays a read.
- An MCP tool whose name also makes something (`get_or_create_preview`, `fetch_and_deploy`) is not a read.
- The replay keeps a picture a command saved (`saved to /tmp/shot.png`), as live does; `bin/transcript.mjs` keeps those lines.
- A test run mutes its URLs for its own turn only, and only local ones: a later dev server on that port, or the real site an e2e run hit, is a link again.
- More written documents get a row: `.rtf`, `.doc`, `.xls`, `.ppt`, OpenDocument and iWork files, `.epub`, audio (`.mp3`, `.wav`, `.m4a`, …). Not changed: config and code (`.yaml`, `.sql`, `.json`, `.env`, scripts) get no row; the diff shows them, and an `.env` must not be one click away.

## session-recall 0.9.4

- A call that prints more than 4 remote URLs printed a list (a site's index, a design tool's catalog, a script that scans a transcript): its remote URLs add no row, its local ones do. Live-path tally on the two long transcripts: 24 → 14 tool-output URL rows. The rows dropped were index entries and catalog cards; the deploys, published pages and a login link stay.
- Measured after 0.9.3 reached the real sessions: terrain 5 → 48 rows (all 30 of its pictures; 50 is the most its transcript holds), automation 5 → 35, this session 12 → 30.

## session-recall 0.9.3

- The replay reads the whole transcript file, not only what the engine holds. `$.session.messages()` starts at the last compaction: after the rename, a long session that had compacted 6 times rebuilt 5 of its 68 assets (terrain: 5 pictures of 43), another 1 of 38. A reload now adds the rest to a list that is already there. `bin/transcript.mjs` reads the file (24-79 MB, too big for the mod's 4 MiB read) and prints only the lines the replay reads: about 1 MB and 0.3 s for the largest local transcript (79 MB). Subagent messages are left out. A session with no file, or a failed read, replays what the engine holds, and says why in the debug log.
- A replay into a list that has rows puts what it adds under them: the earlier rows never push a live one down or out of the 80.

## session-recall 0.9.2

The band's links: tool-output URL rows 87 → 24, measured on two real long transcripts with the live path (each tool use run through `assetsOf`). Of the 24 left, 11 are pages a command deployed or published; 13 are still noise a CLI printed (a design tool's catalog, `yt-dlp` warnings, a login redirect, an index path), the next target. Trade-off: a page published with `curl` inside `ctx_execute` adds no row from the tool; the reply that names it still adds one.

- Every context-mode tool reads: `ctx_execute` and `ctx_batch_execute` too. In those two sessions all 22 URLs they printed were data they analysed (status checks, transcript scans, config lines).
- An MCP tool named for a read (`get_…`, `list_…`, `search_…`, `read_…`, `query…`, `fetch_…`, `find_…`, `resolve_…`, `peek`) adds no URL row: docs lookups, mail searches, a worker's screen. So does the codex-cu `js` REPL: it prints the screen and every open browser tab.
- `ssh host '<cmd>'` and `timeout N <cmd>` are read as `<cmd>`: a remote `grep` or `tail` of a log is a read.

## session-recall 0.9.1

Fewer file rows in the 80-row list, so links and pictures are not pushed out. Measured by replaying two real long transcripts: file rows 35 → 16 and 36 → 13, URL rows 9 → 9 and 14 → 12, pictures unchanged. The band rows (links from tool output) are not changed by this release.

- A written or edited source file (`.ts`, `.sh`, `.json`, …) gets no row. The diff already shows it, and it pushed links and pictures out of the 80-row list. A written document (`.md`, `.html`, `.pdf`, `.txt`, `.csv`, office files, notebooks), picture or video still gets a row.
- A URL built in code or prose is a pattern, not a page: `https://x/a/<id>`, `` `https://x/p/${name}` ``, `'https://x/p/' + name`, `https://x/s/{id}` add nothing.
- A reply that repeats a URL a test run printed adds no row: the URL is a fixture, not a page. The replay after a reload does the same.

## session-recall 0.9.0

- Renamed from `session-assets`: the mod keeps more than assets (the answer lines the TUI quotes back), so it is `session-recall` and its command is `/recall` (`/recall list`, `/recall N`, `/recall tui`, …). The model tool is `mcp__session-recall__recall`; the TUI's files are under `~/.local/state/session-recall/`, the Warp launch configuration is `session-recall.yaml`. No alias: `/assets` is gone. Each session's list starts empty under the new name and is rebuilt from its transcript at the next start. Install `session-recall@agent-scripts` and uninstall `session-assets@agent-scripts`.

## session-assets 0.8.4

- `agent-browser eval`, `snapshot` and `get` print a page they read, like `tmux capture-pane`: their URLs are not kept. A session that searched a bot app's transcript with `agent-browser eval` had two of the bot's pages as its top band rows. A screenshot `agent-browser` saves is still kept.

## session-assets 0.8.3

- In Warp, `/assets tui` and `[ ⧉ ]` open the TUI in a new Warp window: the mod writes `~/.warp/launch_configurations/session-assets.yaml` and opens `warp://launch/session-assets%20TUI` (a launch configuration opens by its name; by its path it runs nothing). Before, Warp got only the command on the clipboard. `permissions.txt` adds the env read `TERM_PROGRAM` and `$.fs.write` via `launch`.

## session-assets 0.8.2

- A reload adds what the transcript shows and the list lacks. The transcript was replayed only into an empty list, so a session listed by an older version never got what a newer one finds: a long session that read 38 screenshots kept none of them after the update. Rows already listed keep their time and label.

## session-assets 0.8.1

- A picture or video the agent `Read` (shown in the conversation as `[image]`) is an image row, and each file sent with `SendUserFile` is a row labelled by its caption; both come back from the transcript after a reload. A screenshot a script saved to a path it was given (`probe.py <url> out.png`) was never kept: the path was in the command, so it read as given, not made, and the `Read` that showed it was skipped as a reader.
- A test run prints its fixtures, not pages it made: URLs a Bash test run printed (`npm test`, `pytest`, `claude plugin test`, a `tests/` script, a `*-smoke` script) are not kept, also run through an interpreter (`bash tests/x.sh`); only the script's name and folder count, so a dev server under a `test-site` folder keeps its URL, and a test beside another command (`npm test && npm run dev`) keeps them all. A screenshot it saved still is. A smoke run had added the made-up `http://localhost:5173/` row.
- README: after a quote fill the cursor is under the last quote; no hook can move it.

## session-assets 0.8.0

- A TUI of its own, as the workers panel has: `/assets tui` or the band's `[ ⧉ ]` opens `bin/tui.mjs` full screen. In tmux it opens in a split (full window height); elsewhere, Warp among them, the command goes on the clipboard, to paste in a new pane. The band has a few rows; the TUI has every row and the last answers.
- Quote lines of an answer back (in past sessions, 204 follow-ups pasted one line of an answer back with a short comment, 61 pasted several). The TUI's answers tab has the lines (list items, table rows as written, prose) of the last 16 answers; mark some with space, and enter puts them in the prompt as `> line` blocks, each with an empty line under it for the comment on it. Marks stay on the answer they were made in when a new answer comes in. Only the mod can write in the prompt, so the TUI writes a request the mod reads and answers; a paste of several lines would fold into `[Pasted text]`. Each request is a file of its own (`~/.local/state/session-assets/<sid>.ask/<time>-<pid>-<n>.json`, answered under its name in `<sid>.done/`), so two TUIs never write over each other's; each is done once and in the order made, said done only on the mod's `ok`, and one older than 30 s is not done. The mod marks one taken before it fills the prompt, so a reload in between never fills it twice, and writes an answer it could not write at its next look. A refused one (too many or too long quotes, not a request, a row gone) is refused whole, never cut, and keeps its marks. `c` copies them instead.
- The assets tab: every row numbered as the band, enter opens, `p` previews, `c` copies, `r` puts `#aN` in the prompt (the TUI sends the row's ref; the mod numbers it as the list stands).
- The mod writes `~/.local/state/session-assets/<sid>.json` for the TUI after each change; the answers come back from the transcript after a reload. `permissions.txt` adds `$.fs.exists/list/read/write`, `$.clock.every` and the env read `TMUX`.

## grok-bot-watch 0.13.0

Breaking: `send.mjs` (shared core) has no `--direct` any more, so an agent sends to the front or the sandbox of the role file only, and so does the panel.
- The panel's reply line sends `<tag> ⟨Claude⟩ <text>` with no basis and no flag. A bot that is neither the front nor the sandbox now gets the toast `not sent to <name>: not-front`; before, the panel reached any bot.
- `send.mjs`: the CLI body is `main({ id, port, extra }, check, connect)`. Its own CLI always passes the role gate; a missing check refuses (`no-gate`); `extra` goes into the result line of a send. A port that is not a positive integer is `bad-port` before any connection, so an old `<id> --direct x` call says so instead of `down`.
- Setup without an agent front: the main bot's UUID goes in `front` until the agent front exists, then the agent front's (`SKILL.md`, `templates/bootstrap.md`); the rules bot is asked through the front, and rule 18 now says agents send to the agent front only.
- The override sender `ops/grok-bot/send-nogate.mjs` (not part of the skill or the mod) is a few lines over the same `main` with no gate; only it takes `--direct <basis>`. It runs from an agent-scripts checkout.

## grok-bot-watch 0.12.1

- The panel's reply line writes the basis `panel instruction` (it was a name and a Chinese phrase). The skill, its bootstrap template, scripts and tests are now in English with no account names, bot names or ids; the behavior is otherwise the same as 0.12.0.

## grok-bot-watch 0.12.0

- A turn that ends on a card or a note with no tag no longer hides the tagged answer above it (an option card never woke). For the bot open in the app, the newest message new since the last read that is tagged for this session (or `[w:*]`) wins over a later card; the same read spends the card. Without an anchor (the first read, or the last message scrolled out of the 5-message window) only the newest message counts, so an old tagged message never wakes as a new reply.
- `bin/send.mjs` leaves a sent mark per session and bot, `~/.claude/grok-bot-watch/sent/<tag>-<bot8>.json` (`{at}`). An untagged reply that settles within 2 hours of it, with no wake since, wakes once with a caveat: its answer may sit above it. This covers a bot that is not open (its preview is the card) and an answer scrolled out of the window. A wake of any kind spends the mark.
- The panel's reply line sends through the skill's new gate with `--direct` (basis `panel instruction`, written after the sender mark): the owner types it. A tag typed on purpose is kept, never doubled, and the mark follows it.
- `send.mjs` (shared core) gates every send: the text must start with `[w:<sid8>] ⟨agent⟩` (`bad-header`); by default the bot must be the front or the sandbox of the role file `~/.claude/grok-bot-watch/roles.json` or `$GROK_BOT_ROLES` (`no-roles` names what is missing, `not-front`); `--direct <basis>` relaxes the recipient only, and the basis has to be in the message (`no-basis`). Roles are UUIDs from that local file, never names.
- Limits: the window stays 5 messages, so a turn with more than four bot messages after the answer still hides it, and only the caveat wake can tell you. The caveat is a hint: a chat between the owner and the bot inside the 2 hours after your send can cost one extra wake. `permissions.txt` changes only in who calls the env and fs reads.

## grok-bot-watch 0.11.0

- The bot open in the app no longer wakes you again with an old reply. Before, the mod judged a new reply by the sidebar preview and a busy -> idle cycle. A bot that runs a routine goes busy -> idle every run with the same preview, so each run woke the session again with its last reply (10/12-13: 16 of 28 wakes were repeats, from 655a6fa1 and sandbox). For the open bot the mod now compares its last message in the transcript (time and text, already in every sidebar read), taken from any sender but You because the sidebar name can carry a subtitle ("NOVA, Main Bot"). A wake needs a message the transcript did not show before. A new reply with the same preview (a tag-only preview, or "收到" twice) still wakes. That message, not the preview, decides who the wake is for and what it shows. An email card is not a reply of its own (it keeps the recipient of the message above it), and a window with only your messages in it means nothing new from the bot.
- The transcript identity survives switching to another bot: opening the bot again after a routine run does not wake. A reply that already woke you while the bot was off screen does not wake again when you open it. The first settled read of an opened bot with no identity yet is the baseline and follows the preview rules once.
- The event log hashes that transcript identity (instead of the preview) when it decided the wake, so a replay tells two replies with one preview apart. A `wake` line also records `cur` (the bot was open) and `un` (its row was unread).
- Limits: the app gives no message id, so for the open bot the same first 200 characters in the same minute (or at the same time on another day) is one wake. A bot not open keeps the preview rules: with an unread row and an unchanged preview (a tag-only preview, like sandbox's) a routine run still wakes you again. The README no longer says the mod never restarts the app (it restarts it through `bin/ensure.mjs`).

## grok-bot-watch 0.10.0

- An event log you can replay (agent-scripts W42-8; W40-3's four unmet clauses). Each session appends one JSON line per `watch`, `armed` (the bot was seen working), `wake`, `lost` and `unwatch` to `~/.claude/grok-bot-watch/events/<session>.jsonl`. A line holds the bot, the watch generation, a hash of the reply (never its text), and for a watch or unwatch `via` (`tool` = the model, `command` / `panel` = a person) and `prior` (the bot was already watched: a re-watch). `bin/replay.mjs [files]` counts the four classes: `resent` (the same reply delivered twice; must be 0), `sameText` (a new reply with the same text, after the bot worked), `rewatch` by `via`, and `afterUnwatch` (must be 0). It exits 1 when a defect class is not 0. A log write that fails is a debug line, never a lost wake. The file grows with the session (one read and rewrite per line, because the engine has no append); `permissions.txt` adds `$.env.get` HOME and `$.fs.exists/read/write`.

## session-assets 0.7.3

- A link you paste in a prompt is a band row (`you: …`), to open, copy or reply to; before, it was a source, counted and listed but never a row. The core need is links that come up in the conversation, and the ones you paste are among them.
- A link already listed keeps its row and label when you paste it back (copied from a row) or Claude reads it (`WebFetch`): before, a paste turned a dev server's row into `you: …`, and a fetch turned a pasted link into a source with no row.
- Sources are now only the pages Claude read. A page Claude read becomes a link row when you paste it or a reply points at it (in the replay too), and a page read again takes its newest label and time.

## session-assets 0.7.2

- Two pushes in one Bash call (`git push && … && git push -f`) are one row, the compare view from the first to the last. A call's assets are recorded last-first (the first found is the top row), so the later push was listed before the earlier one and the two did not join. A call's pushes are now recorded in the order they ran. Chaining stays one way, a push to the one before it: a later push that ends where an earlier one began (someone else pushed in between) stays its own row.

## session-assets 0.7.1

- A row's name is bold again: as a button it was drawn plain. README: in Warp a mouse click reaches the band's buttons (tried with a click on a row: it opened); `ctrl+x tab` still does not.

## session-assets 0.7.0

- A click on a row's name opens the row: its buttons `[ open ] [ preview ] [ copy ] [ reply ]` and its full URL or path. Each button does what `/assets <verb> N` does and says how it went in a toast; a second click on the name closes the row. Preview shows only for a file, picture or video (Quick Look); a commit has copy and reply. The `/assets` commands stay for a terminal where a click does not reach the band.
- The band's title shows the version (`▌session assets v0.7.0`), as the workers panel and grok-bot-watch do, so a reload can be seen to have taken.

## session-assets 0.6.0

- The band is for what you look at or open: its rows are links, Artifacts, pictures and videos. Files, commits, pushes and sources are counted in its header and listed by `/assets list`; a row of theirs shows only while it is open (`/assets N`). In a long session the band's few rows went to files written and pushes, not to the screenshot or the preview link.
- Videos are their own kind (`▶`, `mp4 mov m4v webm mkv`): written by a tool, printed by Bash, or named in a prompt or reply. `/assets preview N` plays one in Quick Look.
- A picture or video path with spaces is kept when it is quoted (a file dragged into the prompt reads `'~/Desktop/IMG 2026-10-08 at 20.40.56.png'`) or its spaces are escaped (`demo\ run.mov`). Before, such a path was not kept at all. Inside quotes, `;`, `*`, `[ ]` or two spaces mean prose or a glob, not a file name.
- Other sessions' rows, when unfolded, follow the same rule.

## session-assets 0.5.9

- The band names each row by the thing, not by what made it: a URL row reads `localhost:5173/app` or `share.o17y317.uk`, with the call or reply line after it, dim. Before, the bold column was the Bash description or the reply's sentence, so the band read like a log of the turn.
- Pushes that follow on from each other on one branch are one row: `a..b` then `b..c` becomes the compare view `a..c`. This session's own band had five push rows in its top five.
- A URL in a reply or a prompt you typed follows the tool-output noise rule: a local URL on an ephemeral port (49152 and up) or to a file a page loads is not kept. A band showed three `127.0.0.1:6xxxx` rows from replies.
- README: `/reload-plugins` starts the session again (and so replays) only when the version changed.

## session-assets 0.5.8

- A transcript replay writes a debug line with how many assets it kept from how many messages, so a replay that kept nothing can be told from one that did not run. The replay reads what `$.session.messages()` returns; README says so under Limits.

## session-assets 0.5.7

- The replay puts a push that lost its `To` line where it happened in the transcript. Before, those pushes were added after everything else, so the oldest push of the session showed as row `a1`, above the files written after it.

## session-assets 0.5.6

- The reader rule skips heredoc bodies too: a line of a Python heredoc such as `head = open(p).read()` read as `head` printing a file, so the call's URLs (a dev server it started) were dropped. One helper strips heredoc bodies for both the reader rule and the push finder.

## session-assets 0.5.5

- A push whose command also holds a heredoc (`python3 - <<'EOF' … EOF`) is found again: both push paths (with a `To` line, and the lost-`To` fallback) read the heredoc's text as commands, met a `git push --dry-run` there and dropped the push. One helper now skips heredoc bodies and takes the first push that is not a dry run. This session's own push `39bc98f..f888f5b` was the case.

## session-assets 0.5.4

- The transcript replay (session start with an empty list, `/assets clear`) also asks git for a push that lost its `To` line, once per folder and remote. Before, it kept only pushes that printed `To`: this session's own list had lost four of its six pushes.

## session-assets 0.5.3

- A push whose output lost its `To` line (`git push … | tail -1`, the common case in this session's own history) still keeps its GitHub page: the mod asks `git -C <dir> remote get-url <remote>` (the command's leading `cd`, else the session's folder; the word after `push`, else `origin`). Read-only, 3 s limit.
- A dry run (`git push --dry-run`, `-n`) keeps nothing: it prints the same lines for a push that did not happen. A redirect (`2>&1`) is not taken for the remote's name.
- `ctx_fetch_and_index` with a batch (`requests: [{ url, source }]`) keeps each page as a source, labelled with its `source`.

## session-assets 0.5.2

- A Bash command that prints a file or a screen anywhere in it (`rg url docs.d.ts`, `cat dist/urls.txt`, `git show`, `tmux capture-pane`) keeps no URL or picture from its output, also when other programs run with it: `git push && rg … index.d.ts` had kept the doc's example links `react.dev` and `vuejs.org`. A commit or a push in the same command is still kept. A filter on a pipe (`npm run dev | grep Local`) reads no file and keeps its URL.

## session-assets 0.5.1

- A `git push` to GitHub keeps the page it changed: the compare view for `a..b  main -> main` (`push: main a..b`), the release page for a new tag, the tree of a new branch. The replay keeps them too: they are what the call did. A `.git` URL (the `To <remote>` line) is a remote, not a page, and is not kept.
- A source fetched without a `prompt` is labelled with its `source`, else its host, not the tool's name.

## session-assets 0.5.0

- **Sources**, apart from what the session made: the page a `WebFetch` or context-mode's `ctx_fetch_and_index` was given (labelled with its `prompt`), and a link you pasted (it was `url`, `you: …`). They are counted in the band's header and listed under `Sources` by `/assets list`, take no band row, and answer `#aN`, the tool (`kind: "source"`) and the checks like any URL.
- `/assets list` groups each kind by `today`, `this week` and `older` (a replayed entry is `older`).
- A Bash command whose programs all only read (`cat`, `sed`, `rg`, `jq`, `tmux capture-pane`, `git log`/`show`/`diff`, and `cd`, `echo`, `sleep` around them) keeps nothing it printed. The engine does not mark all of these read-only: `tmux capture-pane | grep` had kept the URLs on another session's screen.

## session-assets 0.4.0

- The list is now for using, not only for looking at. Three paths, each checked in a live session:
  - **You point, Claude gets it.** `#a3` in a prompt sends row 3 to Claude beside the prompt: the exact URL or path, what made it, and its state now. `#123` (an issue) is not a reference.
  - **Claude asks.** A model tool, `assets` (`query`, `kind`, `all_sessions`, `check`), answers the matching rows with the same state: how Claude gets an exact port, path or hash back after compaction, or finds which session runs a port.
  - **Who is who.** A local URL is checked on demand: the process listening on its port and the folder it runs in (`up: python3.12 (pid 10799) in .`), or `down: nothing listens on :8765`. A path: `exists` or `missing`. Shown by `#aN`, the tool and `/assets list` (first 10); never checked while drawing, and remote URLs are never requested.
- Rows are numbered `a1`, `a2` in the band; `/assets N` also takes `aN` and `#aN`.
- Built from what 304 past sessions show about how the list gets used: commit hashes pasted into 224 prompts (128 from another session), session ids into 100 (78 from another), Artifact links pasted back, and 12,554 of 16k local URLs in tool output on ephemeral ports.
  - **A pasted hash or session id is resolved.** A commit hash (7 to 40 hex) that a session here made goes to Claude as `<hash> = commit "<subject>" on <branch>, made in session <sid8> (<project>)`; a pasted session id goes with that session's newest 8 assets. Unknown ones add nothing.
  - `/assets copy N` puts row N's URL, path or hash on the clipboard; `/assets reply N` puts `#aN ` in the prompt; `/assets preview N` opens a file or picture in Quick Look (`qlmanage -p`), a URL in the browser.
  - A local URL on an ephemeral port (49152 and up: a debugger, a CDP endpoint) or to a file a page loads (`/assets/a.js`, `/data/x.json`) is not kept. Remote URLs are kept as before.
  - The tool names another session as `session <sid8> (<project>)`.
- The mod's own tool calls are not kept as assets.

## session-assets 0.3.0

- Less noise, found by using it on a long session: of 21 URLs, about 20 were links that `sed`/`cat`/context-mode had read, or URLs inside the command itself.
  - The transcript replay trusts what a call did (files written, Artifacts, commits) and Claude's replies, not what a call printed: the transcript does not say which calls were read-only.
  - A URL or picture path that is in the call's own input (`curl <url>`, code a tool echoes back) is not kept.
  - Fullwidth punctuation (`（`, `，`, `。`) ends a URL.
  - An MCP call is labelled with its `description`, `intent` or `title`, else its short name (`ctx_execute`), not `plugin_context-mode_context-mode__ctx_execute`.
  - A replayed entry shows `earlier` in place of an age that was only the session's start.
- `/assets list` prints every entry grouped by kind, numbered as the band, each with its full URL or path.
- `/assets clear` starts this session's list over from its transcript: for a list an older version filled, or one gone noisy.
- Changes from 0.2.1 not released before: the other-sessions line reads `other sessions: 3 · 12 assets` (it counted assets as sessions).

## session-assets 0.2.1

- The transcript replay keeps an artifact's kind and title, and a tool URL's label, when a later reply names the same URL; it now follows the live rule (a reply adds only a URL nothing named before).
- A picture path typed as `~/…` and repeated no longer uses up the five places per message; it is compared as stored (the home path).

## session-assets 0.2.0

- Reads more than tool calls. A URL only in Claude's reply is kept, labelled `reply: <rest of its line>`; a URL a tool already printed keeps its tool label. A link or picture path the person pastes is kept as `you: …` (their own prompts only, not notifications or peer messages). A session with no list yet (the mod loaded mid-session, or a resumed session from before it) replays its transcript at start; replayed assets are dated at the session's start.
- Leaves to the status line what it shows: the band header drops the version (it moved to the `/assets` description), and a commit row shows its hash instead of the branch.
- Review fixes: a picture URL is no longer also kept as a bogus `//host/x.png` image; a commit on a detached HEAD is kept; `**url**` loses the `**`; read-only calls (`isReadOnly`, e.g. Bash `cat`/`rg`) and context-mode reads add nothing; a ref over 2048 characters is dropped; `+N more` counts assets, not the open row's detail; `/assets` and `[ hide ]` no longer throw when the store refuses a write; a resumed session starts with no row open.
- The `prompt.submit` hook carries `.catch`, so bookkeeping never holds a prompt back.
- Labels share one column (at most 40 cells), so ages and places line up; a label leaves out any other URL on its line.

## grok-bot-watch 0.9.5

- The watch and unwatch tool hooks deny on error (`on(...).catch`) instead of leaving the call unanswered; `claude plugin validate` (CC 2.1.295) flagged both as gating hooks without `.catch`. `permissions.txt` is re-pinned.

## session-assets 0.1.0

- New mod `mods/session-assets` (it was `url-library` before any release): it keeps what a session makes or prints in the band above the prompt. That covers URLs (local and remote marked), Artifact links named by their title, files written by `Write`/`Edit`/`NotebookEdit`, pictures written or printed as a path (screenshots), and `git commit` hashes with their subject. Each entry is labelled with what produced it, and each session has its own store key. Commands: `/assets`, `/assets N`, `/assets open N`, `/assets all`. Built like `grok-bot-watch` and the workers panel: it stacks under them within `maxRows` and has no hotkeys of its own. ANSI escapes are stripped before URLs are read (Vite bolds the port inside its coloured URL).

## lessons B + W42 2026-10-09

- Kernel 4.35.0-ironlaws: `lessons.md` is gone (option B). Friction becomes a gate, a rule fix, or a backlog row in `evals/retro-metrics/inbox.md` (maintenance §2–§3); old entries: `git show a3992bd:.agents/rules/lessons.md`. The 7 open entries landed: `check-rules-invariants` checks the four iron-law clauses in both kernels and bans a bare `python3`/`shasum` in hooks; new `pr-create-gate.sh` (Claude and Codex) denies a second `gh pr create` per session until `PR_CREATE_GATE=allow`; judgment-rubrics adds the pipe exit-code rule and the Codex `yield_time_ms` rule (no hook can see that field: live payload has `command` only); operator-defaults wants copy-paste commands; delegation-templates asks for a progress line on long work.
- `model-dispatch.md` §2: a user-named tool or path stays in this session (W42-13).
- `deploy.sh`: on the clone-tracked layout it FAILs while `skills/`, `global/` or `.agents/` hold untracked files (a retired recipe kept coming back on one host); clean them, then rerun. It names each stale skill it removes. `host-load-gate.sh` writes one stats row per gated launch.
- `skills-lock.json` follows the upstream skill upgrades; `settings_claude.json` keys the luna effort to `gpt-6-luna`.
- `operator-defaults.md`: "prefer structure" is now conditional (lists when the content has many parts or the user must choose, prose for a chat reply). The other three kernel sweet-spot proposals (stop types, delegation trigger, effective-stack audit) are dropped.
- `rm-home-gate.sh` (Claude and Codex) denies a recursive `rm` on the home dir or the root in any Bash command text. It cannot see a script file's content; the test-harness fix is W42-25 in tmux-agent-tools.
- `model-dispatch.md`: Claude Agent calls take `effort` too (CC 2.1.292+) (W42-20).
- `retro-agenda.md`: the one status page is now the Dashboard "[agent-scripts] 艦隊與 Retro"; no separate weekly Retro page.
- `claim-evidence-gate.sh` no longer fails open on a CJK claim under `LC_ALL=C` (byte-wise grep bound `已?` to the last byte); the jsonl smoke replays it and compares evidence as a set.
- `settings_claude.json`: `workflowSizeGuideline: small` and `CLAUDE_CODE_WORKFLOW_MAX_CONCURRENT_AGENTS=6` (usage guards, ahead of W42-24).
- `claim-evidence-gate.sh`: a done claim fails when a file the reply cites was edited after the last run that printed the quoted token; re-run the check after editing (W42-21).
- `docs-vs-code-audit`: each file gets one fixer even when group scopes overlap; a fixer that edits a file it does not own fails its group (W42-23).
- `evals/run-behavior.mjs`: the behavior runner grades full tool traces; a done claim with a ✈ and no check run grades FAIL. `--live` runs each fixture through `claude -p` (W42-18).
- `subagent-concurrency-gate.sh`: an Agent call made inside a subagent is denied unless the brief that started that subagent has the line `NESTED: allowed`; the deny is logged as `result=nested`. The flag lives in `nested/<agent_id>` and survives the subagent's stop and restart under one id. `delegation-templates` documents the line (W42-12).
- `session-titles.md`: a beta build of a mod or skill is never tested through the user's working session; a released version may ask a session to reload (W42-8).
- `evals/retro-metrics` collectors cut by each row's timestamp (`--since/--until`), read `.gz`/`.zst` archives, and have `--self-test`; `ctx-usage-report.py` reads a temp copy of a WAL db that `mode=ro` cannot open; new `grok-bot-store.py` (W42-4).
- `test-cursor-hook-adapter.sh` no longer runs `chmod +x` on the repo's hooks; it flipped the sourced `subagent-lock.sh` to 0755 in the work tree.

## review ladder 2026-10-09

- Review loops run one ladder (`model-dispatch.md` §Review ladder): L0 deterministic checks plus a hash freeze → L1 pre-filter (`sonnet` 5.5 high, as `pr-review-toolkit` lenses for code, plus `gpt-6-luna` xhigh; ≤2 rounds, cannot pass) → L2 `opus` (code: `pr-review-toolkit:code-reviewer`; always runs, ≤3) → L3 `fable` (1 round, only when L2 still blocks). One finding ledger runs through every round; reviewer and fixer contracts live in `_lib/worker-doctrine.md` §7–§9. Wired: `plan-pipeline`, `consensus-gate`, `spec-implement-dual-review-verify`. Reviewed by advisor and Sol (19 findings; 18 adopted or partly adopted).
- Breaking args: `spec-implement-dual-review-verify` rejects `cli` and `isolation` (the build review ran one round and never re-reviewed its fixes; it now runs the ladder); `plan-pipeline` takes `maxReviewRounds` 1–3 only and rejects `isolation`, and `cli` drafts only; `consensus-gate` takes `layer`, `round`, `freeze`, `l0`, returns manifest and L0 fields, and an L1 `agree` never sets `passed`.
- `skills-lock.json` adds `codex-cu` (deploy removes skills missing from the lock). `lessons.md` keeps 7 open entries (24 retired as covered by a gate or rule). The compaction handoff goes to the project root, so a retro run dir no longer carries it.

## using-skills flows 2026-09-28

- `using-skills` now chains the lock skills: a Flows section (situation → handoff → artifact → loop) for feature, bug, test plan and handoff, with conditional stages only, plus owner pointers for architecture, design, writing, tmux, loops and skill edits. Agreed by advisor and a Codex reviewer over two rounds; the loop closes on a proposal (`lessons.md`, `Status: proposed`), never a self-edit.

## skills roster 2026-09-27

- The lock drops 16 skills (64 → 48), judged by what a skill carries, not how often it ran. Removed: `karpathy-guidelines`, `git-commit`, `refactor`, `simplify`, `resolving-merge-conflicts` (generic discipline the kernel already states); `brainstorming` (its approval wait conflicts with the kernel; its visual companion goes with it); `high-end-visual-design`, `design-taste-frontend` (prose-only taste, same job as `impeccable`, now the one direction authority); `image-to-code`, `imagegen-frontend-web`, `imagegen-frontend-mobile` (the image-first pipeline is gone from `using-design-skills`); `pierre-guard` (upstream 404), `release-plannotator`, `review-renovate`, `migrate-to-shoehorn`, `update-deps` (bound to projects and tools no local repo uses). Then `wait-what` (48 → 47): the kernel-routed `simplified-english` rule already re-explains a message that did not land. The kernel, routers, router hook table and design evals drop every reference; `deploy.sh` removes the directories on each machine at its next deploy.

## grok-bot-watch 0.9.4

- A bot that works and settles on its old preview with no unread mark (it chose not to reply, e.g. `不需回覆`) no longer wakes; 3 false wakes from sandbox on 2026-10-04. Live trace on sandbox: no reply settled `unread=false`, a reply with the same text settled `unread=true`. The open bot gets no unread mark, so there the old behaviour stays.

## grok-bot-watch 0.9.3

- A bot message that ends in a list has its time after one newline, not a blank line, so the transcript split merged the next message into it and `send.mjs` said `unconfirmed` for a short message too. The split in `send.mjs` and `sidebar.mjs` takes one or two newlines. Live on the agent front: the same message counted 0 before, 1 after.

## grok-bot-watch 0.9.2

- Corrects 0.9.1: the false `unconfirmed` came from length, not Markdown (the transcript shows our messages as typed). A long message is folded with a `Show more` line before its time, so the transcript split missed it. `send.mjs` and `sidebar.mjs` now split past `Show more`/`Show less`; 0.9.1's letters-and-digits compare is removed. Live on sandbox: a 4,900-character message gave `unconfirmed` before, `sent` after.

## grok-bot-watch 0.9.1

- `send.mjs` counts the sent message by its letters and digits, so a Markdown body (tables, lists, code, links) that the transcript shows rendered is confirmed `sent`, not a false `unconfirmed` (3 seen on 2026-10-04; live on sandbox after the fix: `sent`).
- `using-grok-bot-app`: `templates/bootstrap.md` sets the mechanism up in a new environment (bot requests + the full rule for RULES). A wake is a hint; when an answer is late, read the agent front's transcript by tag and `#<task>`. First use checks five bots, the human front included; no main bot goes to Paul. Consensus: NOVA PASS, advisor PASS, Sol BLOCK (P1/P2 taken in), Paul 2026-10-04.

## grok-bot-watch 0.9.0

- Who a reply wakes changes (NOVA consensus 2026-10-04, approved by Paul). The app shows Paul's messages and ours as `You`, and an untagged reply meant both "broadcast" and "answer to Paul": w40 answered 62 untagged messages from Paul's iOS app with this session's tag, which woke a session that was not in the conversation. Now only `[w:<sid8>]` (that session) and the new `[w:*]` (every watcher) wake; an untagged reply answers Paul and wakes nobody. Breaking for a bot that forgets to echo the tag: its reply no longer wakes anyone.
- Messages from the band start with `[w:<sid8>] ⟨Claude⟩`, so the bot and Paul can tell a session's message from Paul's.
- `send.mjs` opens the bot that was open before again after it opened another one to send, unless someone opened a third one meanwhile. 28 send tests, 67 mod tests; removing the restore or making an untagged reply wake again each fails a test.
- `using-grok-bot-app` states the conventions: tag and mark, echo only to a tagged message, `[w:*]` for broadcasts, no reply to `不需回覆`/FYI, send tests only to a sandbox bot. The bot-side rules go to RULES (USER-MEMORY).

## grok-bot-watch 0.8.4

- Sol round 3: `VERDICT: PASS` on 0.8.3, with two P2 false `sent` cases, fixed here. A transcript that could not be read before the submit gave a baseline of -1 that any later count beat: with no baseline the result is now at best `unconfirmed`. A bot reply whose text contained `You <message>` counted as the user's message: the transcript is now split into messages the way `sidebar.mjs` does (sender line, body, time line), and only messages from `You` with exactly this body count. 27 send tests; both cases fail when their guard is removed. Live: tagged message to w40 → `sent`.

## grok-bot-watch 0.8.3

- `send.mjs` review fixes (Sol round 2, `VERDICT: BLOCK`, 1 P1 + 2 P2). P1: after a refused submit, the clean-up matched the composer by text only, so switching to a bot whose draft was the same text cleared that draft. `unsend` now clears only while the target bot is open. P2: `sent` matched the text anywhere in whatever transcript was open; it now needs the target bot's transcript to hold one more `You <message>` than counted just before the submit, so an old copy or another bot's text never counts. P2: a helper run that throws or prints no verdict now says `unconfirmed … check the app before resending`, not `not sent`.
- Tests now run the real page expressions over a fake DOM (`effects(ev)`), not only a model of them: 25 send tests, including hostile text, moved, edited, an old copy with a refusing form, the same-text draft on B, and B's transcript holding the text; 5 mutations of the page scripts are each caught. Live: stand-in draft → `draft`, intact; tagged message to w40 → `sent`.

## grok-bot-watch 0.8.2

- `send.mjs` review fixes (Sol review of 0.8.0, `VERDICT: BLOCK`, 2 P1 + 3 P2). P1: checks, paste and Enter were separate CDP calls, so a keystroke or bot switch between them could get a user's draft cleared or the message sent to another bot. The send is now one in-page script: check bot and empty composer, paste, check text; wait 50 ms (the app's form reads React state set after the paste: a submit in the same tick sent nothing, seen live), then with no gap check bot and text again and submit the composer's form. A switch or a keystroke in the wait is reported (`moved`, `edited`) and nothing is sent or cleared; the only text ever cleared is the script's own just-checked paste. P2: success is now the transcript showing the message, never an unreadable composer (`unconfirmed`); a CDP error or page exception rejects instead of reading as empty; text that already starts with a tag is not tagged twice; the band says `check the app before resending` for `unconfirmed`, `timeout` and `failed`.
- Live: a stand-in draft → `draft`, draft intact; a tagged message to NOVA 替身 w40 → `sent`, composer empty. Found live on the way: a synthetic Enter keydown does not send; an awaited in-page promise must be held (`Promise was collected`, the message had gone). 14 send tests, 4 mutations each caught; mod 66 tests.

## grok-bot-watch 0.8.1

- After a reload the band showed `▲ 03972e9a pending` (seen live in a control session): a kept watch had no name and no state until the first 10 s poll, drawn with the warning glyph of a failed read. The mod now reads once at session start, and a watch not read yet shows `○ reading the app…`. Test: the name and `waiting` appear with one read and no poll; dropping the start read fails it.
- Checked live that a tagged reply wakes only its sender: the store holds 4 sessions' watches; only this session watches NOVA 替身 w40 and its one wake is the reply tagged `[w:29a98092]`; the control session (US_STOCK only) has 0 wakes.

## grok-bot-watch 0.8.0

- Reply from the band, as in the workers panel: the open row (`[ ▸ ]`) starts with a reply line; Enter sends the text to that bot, prefixed with this session's tag so the answer wakes this session only, and a toast says `sent` or why not. One send at a time.
- New shared core script `scripts/send.mjs` (mod copy `bin/send.mjs`): message on stdin, opens the bot, pastes into the empty composer, checks the text landed and the same bot is still open, then a trusted Enter; `sent` once the composer empties. A draft in the composer is never touched (`draft`); a partial paste is cleared (`not-pasted`); the id is validated before any connection (`bad-id`). 7 tests over a fake app; 3 mod tests (tagged send, no line on a closed row, refusal toast). Live: `bad-id`, `no-bot`, `empty` refused before connecting; a tagged test message to NOVA 替身 w40 → `sent`, and it shows in the transcript as `You: [w:29a98092] …`.

## grok-bot-watch 0.7.6

- `ensure.mjs` review fix (Sol r5 `VERDICT: BLOCK`, P1): waiting for the app to exit gave up early when the next 2 s `pgrep` could not finish inside the window, so an app that died 2.5 s after `pkill -9` was left down with no relaunch. The wait now runs its whole window and ends on a look that starts at or after the window's end; that last look is counted in `QUIT_MS` (now 25 s), so the budget still holds. 18 tests: a kill that lands at 2.5 s is relaunched, one past its window returns `failed:quit` inside the budget, the quit phase stays inside `QUIT_MS` when the kill lands at the window's end, and the late-lock check runs with the lock freed at 16 s and at 22 s. Seven mutations each fail a test. Live: the app without the port, three callers → one `restarted`, two `ok`, one process.

## grok-bot-watch 0.7.5

- `ensure.mjs` review fixes (Sol r4 `VERDICT: BLOCK`). P1: the 75 s budget was checked only on entry, so slow real effects could still run past the callers' 90 s, even between a quit and its relaunch. Every effect now has a fixed bound (`T`: fetch 1.5 s, lsof/pgrep/pkill 2 s, sidebar 4 s, open 10 s), the real effects use those bounds as their timeouts, and each step starts only when its bound still fits: no wait round past the end, quit polling on the clock, not a count, a quit that hangs for 10 s is forced (`pkill -9`) so the relaunch still fits, and no quit starts without the time for quit plus relaunch (else `busy`). P2: a connection to the lock port no longer holds up the release. 14 tests, with each effect taking its whole bound in the new ones; six mutations (each guard, the forced quit, the count-based polling, the lock's dropped connections) each fail a test. Live: the app without the port, three callers → one `restarted`, two `ok` in 4 s, one process.

## grok-bot-watch 0.7.4

- `ensure.mjs` review fixes (Sol r3 `VERDICT: BLOCK`, two P1). The recovery lock is a listening socket on `127.0.0.1:<port+1>` instead of a lock directory: the kernel makes it exclusive and frees it when the holder exits or is killed, so there is no stale takeover to race and no other caller's lock to release. Lock wait and recovery share one 75 s budget inside the callers' 90 s, and nothing destructive starts with less than 45 s left (reopen, quit, launch): a caller that gets the lock late returns `busy`. 10 tests; dropping the budget guard fails the late-lock one; the lock test kills a holder with SIGKILL and takes the port. Live: three callers after a kill → one `launched`, two `ok`, one process.

## grok-bot-watch 0.7.3

- A wake says who the reply is for, before the app text: "it answers a message from this session" when it starts with this session's tag, else "it may answer another session's message … check the conversation before acting". Seen live: an untagged NOVA reply to the agent-scripts session woke a us-options-terrain session, which took it as its own.

## grok-bot-watch 0.7.2

- `ensure.mjs` review fixes (Sol r2 `VERDICT: BLOCK`, two P1). Recovery is serialized across processes by a lock (`$TMPDIR/grok-bot-ensure-<port>.lock`, stale after 2 min) and re-checked under it, so a late caller after one outage no longer quits the app an earlier caller just relaunched; a caller that waits returns `ok` once the port answers, or `busy` after 90 s. A listener counts as Grok Bot only when every listening pid (`lsof -t`) is a `Grok Bot` process: another program answering an empty target list is `port-taken` and nothing is opened or quit (0.7.0 reopened, then quit Grok Bot). `recover()` takes its effects as arguments; 7 tests drive it over a fake app, and dropping the re-check or the owner check fails them. Live: two callers after a kill → one `launched`, one `ok`, one process; a foreign listener → `port-taken`, Grok Bot's pid unchanged.

## grok-bot-watch 0.7.1

- Review fixes (Sol r1 `VERDICT: BLOCK`, P1). A session tag is a UUID session id's first 8 characters, else an 8-character hash of the whole id: two `local-` fallback ids shared `[w:local-ab]` under 0.6.2. A tag is exactly `[w:` + 8 `[0-9a-z]` + `]` at the start of the reply, so other bracketed text no longer counts. The new fallback test fails with the 0.6.2 token (59 pass, 1 fail).
- README states what the tag does not do: the echo is best effort, a quoted tag misroutes, one preview per bot drops a reply when two settle inside one read, streaming arms every watcher, and every watcher sees the panel's preview.
- `ensure.mjs` gets 90 s from the mod and the TUI (its slow path is about 57 s).
- `using-grok-bot-app` "Sending is gated": a message to one of our own agents inside an approved task goes without approval of its text (owner ruling 2026-10-03); hard-stop actions still need it.

## grok-bot-watch 0.7.0

- The CDP port moves from 9231 to 39231 (Chrome and Node debuggers sit at 9222-9230; other tools collided). `GROK_BOT_CDP_PORT` overrides it for the sidebar helper, `grok-bot-tui` and the mod (the engine runs the helper over its own environment). Each read reports the port it used.
- The tools keep the port up themselves, per the owner's standing rule (2026-10-02: restart Grok Bot without asking; an app update relaunches it without the flag). New `scripts/ensure.mjs` (skill; synced to the mod's `bin/`): renderer answers → nothing; port up with no window → `open -a`; app running without the port → quit and relaunch with it; not running → launch; another app on the port → left alone (`port-taken`). The mod runs it beside the tick on `port-down` / `renderer-missing`, at most once per 2 minutes, and toasts the outcome; the TUI does the same once per minute and shows it under the header. `sidebar.mjs` stays read-only. Permission surface: `$.process.run` is now also via `ensureApp`. Live on app 0.66.0: restart from 9231 to 39231 in 3 s, a second run `ok`, launch from stopped `launched`; `ensure` waits for the sidebar to list bots (the renderer answers a moment before it draws), and a reopen that fails falls through to quit-and-relaunch (a quitting app still listens with no page).

## grok-bot-watch 0.6.2

- A shared (primary) bot no longer wakes every watcher for every reply, once the bot echoes a tag. The watch receipt gives this session's tag, `[w:<sid8>]`; the session starts what it sends with it, and a settled reply that starts with another session's tag is recorded as seen but wakes nobody here. An untagged reply wakes every watcher, as before, so nothing changes until the bot echoes. Does not fix two replies settling inside one 10 s read (one preview per bot); per-task watch is the follow-up once the app's async-task rows are mapped.

## grok-bot-watch 0.6.1

- The conversation read names an email card's sender. A "New email" card (From … Subject, then the body) has no sender line; the parser took its last field label, so the open row showed `Subject` as who said it. It now reads `<sender above> · New email`. Seen live on US_STOCK (app 0.66.0); the new parse case fails on 0.6.0.
- `grok-bot-tui`: the list scrolls with the selection (a `↓ N more` line keeps its own row), a degraded read says how to fix it (the skill's Connect steps), the header counts replying and unread bots, and the detail wraps long messages and keeps the newest when the terminal is short (`↑ N earlier lines`). 8 TUI tests.

## grok-bot-watch 0.6.0

- Two packages, one core, as tmux-agent-tools does for workers. The row model (`settled`, `inProgress`, the draft/replying state, `clean`, `fit`, `ago`, the UUID checks) and the sidebar helper now live in the skill: `skills/using-grok-bot-app/scripts/{lib/core.ts,sidebar.mjs}`. The mod carries byte-identical copies (`hooks/lib/core.ts`, `bin/sidebar.mjs`) written by `scripts/sync-mod-core`; `test-version-sync-smoke` fails on drift. Why two: the mod is a Claude Code-only plugin whose cache holds only its own dir, and people install the skill differently (`npx skills` global or project, a checkout), so the mod must not depend on the skill's install and the skill must reach every host.
- New `skills/using-grok-bot-app/scripts/grok-bot-tui`: a full-screen, read-only sidebar view for any terminal (Codex, Cursor, agy, a shell). Bots with state and preview, Enter shows the conversation of the bot open in the app. Watches stay in the mod's session store and are not shown. Nothing is added to PATH.

## grok-bot-watch 0.5.2

- The band no longer vanishes on the last `[ unwatch ]` (live 0.5.1: the next watch then needed `/grok-bot-watch` again). A session that has watched a bot keeps `0 bots [ + ] [ close ]`; `[ close ]` (`f`, the fold slot, since there is nothing to fold) hides it until the next watch. A session that never watched still shows nothing. 57 tests pass; dropping the flag fails the unwatch test (1 fail).

## grok-bot-watch 0.5.1

- Live 0.5.0 fixes: the command's reply no longer reads `grok-bot-watch: grok-bot-watch:` (the engine already prefixes the plugin name), and a row whose bot name was never read (the app's CDP port was down at watch time) draws its uuid8 once, not `201040cc 201040cc`. 57 tests pass; the new test fails with the old row (1 fail).

## grok-bot-watch 0.5.0

- Watch without asking the model. `[ + ]` (`w`) in the panel header opens a bot-id field; Enter on a UUID or an 8+ char prefix watches it through the same path as the `watch` tool (`watchBot`), a refused id stays in the field with a toast saying why, Enter on nothing closes it. `/grok-bot-watch <id>` watches at once; bare, it opens the field, the way in while no watch keeps the band up. Mobile has no Input, so there only the command works. Deleting was already `[ unwatch ]`.

## grok-bot-watch 0.4.1

- The panel draws this session's watches only. 0.2.0 copied the workers panel's orphan idea without its other half: there an orphan is adopted by a collector in the same cwd so the result still lands; here a wake only means something to the conversation that armed it, so no session can take another's watch, and the `○ orphaned` row stayed in every session until the day-old prune. Each session watches its own bot; a dead session's record is still pruned after a day.

## grok-bot-watch 0.4.0

- An open row shows the conversation itself when that bot is the one open in the app: the last 5 messages of both sides, oldest first, with their times. The helper parses them from the transcript already on screen in the same read-only eval (0.59.1 has no per-message node: sender, body, then a `9:58 PM` line); it still never clicks. Another bot's row keeps the 0.3.0 list of replies that woke us. Review 0.4.0 (1 medium, 6 low): the sender is the line before the first blank line and the body is kept whole, so a message whose text ends in a time is no longer dropped; a failed read clears the conversation instead of showing a stale one. 12-hour times only (the app's format on 0.59.1). 53 + 6 tests pass; live: the helper read 5 messages from NOVA's open transcript.

## grok-bot-watch 0.3.0

- `[ ▸ ]` on a row (`o` with one watch) opens it to the last 5 replies that woke this session, newest first, plus the reply already there at watch time (`before watch`). They are the sidebar previews (≤ 140 chars) the mod already read, kept in the watch record (~1 KB per watch): no transcript read and no click in the app. A same-text reply is its own entry, so a repeat or a stopped reply shows in the list. The open row's lines come out of the same row budget (up to 9 rows), so the workers panel keeps its rows and digits.
- The tick and the wake/lost counts now rewrite a record one at a time, in call order, so a count landing mid-tick no longer writes a stale `armed` over the tick's (review 0.2.1, low). Unwatch and a new watch go through the same queue, so a tick mid-rewrite cannot write a deleted watch back (review 0.3.0, medium); unwatch closes the open row; stored previews are cut to 200 chars. 50 tests pass; each new behaviour put back fails a test (9 mutations).

## grok-bot-watch 0.2.1

- A reply whose text equals the last one now wakes when a read saw it streaming. Live 0.2.0: NOVA answered `收到` twice and the second never woke, because `armed` was only set before the first baseline. Replies that start and settle inside one 10 s tick with the same text still merge. 43 tests pass; each half of the fix put back fails the new test.

## grok-bot-watch 0.2.0

- Renamed from `grok-watch`: plugin `grok-bot-watch@agent-scripts`, tools `mcp__grok-bot-watch__watch` / `__unwatch`, store keys `grok-bot-watch.*`. Breaking: uninstall `grok-watch@agent-scripts`, install `grok-bot-watch@agent-scripts`, and watch again; old watches are not carried over.
- The panel is a band of its own: a magenta `▌grok bot watch` header with the version, bot count, how many are replying and the age of the last read, then one line per bot with its live state (`waiting`, `replying`, `new reply`, `draft in composer`, or the failed read), wake count and age, lost wakes, and the bot's last preview. `[ hide ]` folds it to the header (never gone while a watch is armed); `[ unwatch ]` stops a watch from the panel. Wake counts live in the watch record, so they survive a reload. Letter hotkeys only (`f`, `u`), none of the workers panel's `r`, `q` or digits.
- Review 0.2.0 fixes (fable 5.1, 4 medium + 3 low): the band's height is `maxRows` minus the rows the panels below drew, so it never pushes the workers panel into scroll mode (which disarms its digits); one row left shows the header only, two rows for many bots show the first bot, more add `+N more`. `u` is bound only when one watch shows. A wake is counted only when the submit is accepted. The state is fitted before the name, so a narrow band keeps it and `[ unwatch ]`. The panel shows the preview the `watch` call read before the first tick. The skill points at `grok-bot-watch`. 42 tests pass; each fix put back fails its test (8 mutations).

## grok-watch 0.1.2

- `mods/grok-watch` 0.1.2 — review 0.1.1 fixes (fable 5.1, 1 medium + 6 low). The helper reports `node-too-old` when the login-PATH node has no global `WebSocket` (Node < 22) instead of a misleading `eval-error`; README names Node 22+. A tick writes back from the fresh record, so a lost count that lands mid-tick survives. A submit answering `drop: undefined` is accepted, not lost. After a machine sleep, prune waits ORPHAN_MS (not one round) for other sessions to beat. The `watch` receipt carries only a full-UUID row id and labels the bot name as app data. New tests for each, plus the empty-preview arm and the tick gen guard: 29 pass, and each fix put back fails its test. Live: an external write to the store file is seen and pruned by this session, and a fresh one survives its writes.

## grok-watch 0.1.1

- `mods/grok-watch` 0.1.1 — the watch receipt names the mod version (`grok-watch 0.1.1: watching …`), so after a reload the session can see which code it loaded. Adds `scripts/test-version-sync-smoke`: marketplace entry, plugin manifest, `MOD_VERSION` and this file must agree.

## grok-watch 0.1.0

- `mods/grok-watch` 0.1.0 — first version: `watch` / `unwatch` tools, a 10 s read-only CDP sidebar read, one wake per new settled reply (ack-first), an AbovePrompt panel with orphaned rows from other sessions.
