# Weekly Retro Agenda (10x Kernel Loop)

Scope: `agent-scripts`, `tmux-agent-tools`, `context-mode-local-insight` (plus product repos only on repeated failures or explicit request).
Trigger: manual `RETRO時間` only; never auto-schedule.
Rule edits follow `maintenance.md` §1.

## Invariants
- Source of truth: GitHub remote (`gh api`, fetched log); local clones are leads.
- Products live in private `agent_automation/retro/<ISO-week>/` (commit & push `main` at close): `plan.md`, `scoreboard.md`, `retro-report.md`, `next-week-backlog.md`. Raw session copies stay on the execution host.
- Measurement scripts live in `agent-scripts/evals/retro-metrics/*.py` and obey public hygiene rules (machine keys `local-mbp14`, `remote-44`, `macmini` only; no SSH aliases, IPs, hostnames, usernames, or credentials).
- Every manual count quotes the executed command and output; every `0` quotes a wider-window positive control, else mark `UNCONFIRMED`.
- Before publish/review, scan all output files with `find <run dir> -type f` for sensitive patterns, home paths, and SSH aliases; quote hit count and positive control.

## 3-Step Loop (Target < 1 Hour)

### 1. Signal Intake (Reuse, Never Re-scan)
- Reuse judged W-current signals in `agent_automation/retro/<ISO-week>/judged.jsonl` (CLI + Duet channel messages) produced by `evals/retro-metrics/extract-candidates.py` + single-pass judge rubric.
- Do NOT re-run full-week scans on already-judged data. Spot-check 10 rows (5 owner, 5 agent) against raw transcripts; check `author` and `kind` alignment. If candidate extraction has gaps, mark those cells `UNCONFIRMED` and fix the extractor once.
- Check local and remote `retro-inbox/pending/` counts read-only over SSH; flag any host >20 items for cleanup without blocking the loop.

### 2. Last-Week Scoreboard (≤7 Active Items)
- Score only last week's ≤7 active kernel/tool items (`effective`, `ineffective`, or `UNCONFIRMED`) using GitHub commit/PR evidence plus recurrence counts in this week's `judged.jsonl`.
- An item that merged but still recurred is `ineffective` — escalate it to Step 3 to fix at the root seam or retire it.
- Cap carried-over `next-week-backlog.md` at **≤7 rows** (format per `maintenance.md` §3). Archive or drop stale/unbounded backlog rows with owner sign-off; never carry forward >7 rows.

### 3. Surgical Kernel/Tool Output (≤5 Diffs)
- Select the top recurring root causes from Step 1–2 (prioritize owner corrections and `ineffective` items).
- Until 2027-01-25 the default is 0 diffs (`maintenance.md` §2). In the first retro after that date, compare owner corrections and rework before and after with `judged.jsonl`.
- Produce **≤5 exact diffs** (plus any urgent product-repo tickets). Prefer deleting/simplifying bloated rules, sharpening action points, or fixing tool seams over adding new rules or hooks.
- Every proposed diff states 4 items: (1) observable difference for owner, (2) today's failing negative case, (3) rollback condition, (4) approval path (`maintenance.md` §1: owner for global/skill/new-gate, consensus for routed rule semantics).
- Report opens with plain-language TL;DR「共識後預計這樣做」and「需要你決定」(batched once), with evidence tables below.
- Update the single status page「[agent-scripts] 艦隊與 Retro」in place (two blocks: **本輪決定** and **backlog**, with UTC `updated.at`), and save any `advisor` reply to `<run dir>/l2-review.md`.
