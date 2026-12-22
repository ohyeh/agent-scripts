---
name: session-handoff
description: "Creates handoff documents that let another agent session continue the work, and resumes work from one. Use when the user wants to save or hand off the current state (handoff, context save, pause, end of a work session, context running out), or wants to continue earlier work from a handoff ('load handoff', 'resume from', 'continue where we left off')."
---

# Handoff

Creates comprehensive handoff documents that enable fresh AI agents to seamlessly continue work with zero ambiguity. Solves the long-running agent context exhaustion problem.

## Mode Selection

Determine which mode applies:

**Creating a handoff?** User wants to save current state, pause work, or context is getting full.
- Follow: CREATE Workflow below

**Resuming from a handoff?** User wants to continue previous work, load context, or mentions an existing handoff.
- Follow: RESUME Workflow below

## CREATE Workflow

### Step 1: Generate Scaffold

Run the smart scaffold script to create a pre-filled handoff document:

```bash
python3 ~/.agents/skills/session-handoff/scripts/create_handoff.py [task-slug] --model <your model ID>
```

Example: `python3 ~/.agents/skills/session-handoff/scripts/create_handoff.py implementing-user-auth --model <your model ID>`

Pass `--model` with the model ID you run as: no CLI puts it in the environment. Without it, the Model line stays a `[TODO]` and the validator blocks.

Run it from the target project directory: the scaffold reads the project path,
git branch, and recent commits from the current working directory.

**For continuation handoffs** (linking to previous work). Pass `--continues-from` whenever this session resumed a handoff of the same task, and only then: without it the scaffold writes a fresh start, and the validator checks the carried Working Methods against the handoff it names:
```bash
python3 ~/.agents/skills/session-handoff/scripts/create_handoff.py "auth-part-2" --continues-from 2024-01-15-auth.md
```

The script will:
- Create `.claude/handoffs/` directory if needed
- Generate timestamped filename
- Pre-fill: timestamp, writer (CLI and session id), model, host name, project path, git branch, recent commits, modified files
- Add handoff chain links if continuing from previous
- With `--continues-from`: put every method row of the chain in a ledger snapshot (`.claude/handoffs/methods/<sha256>.md`), link it, and copy the Standing Authorizations
- Fill the Timeline `user` rows and the `COUNT` line from this session's own log (Claude Code, Codex)
- Output file path for editing

### Step 2: Complete the Handoff Document

Open the generated file and fill in all `[TODO: ...]` sections. Prioritize these sections:

1. **Current State Summary** - State the last proven result with its evidence, work in progress, and what is blocked. Prefer the user's own words.
2. **Immediate Next Steps** - Put one next action beside the summary. Check it against the latest user corrections and authorization. Give its Source: a dated verbatim user quote (including a filled `Q-n` `ans:`) or a user-reviewed work record. Put ideas with no Source under "Agent Proposals (not requested)".
3. **Blockers/Open Questions** - Name what is still unverified or may look settled. Before you finish, ask: what might the next agent wrongly think is settled? Record the answer here. End with "Start here": the artifacts the next step needs first. List every other required read in Artifacts.
4. **Working Methods** - One row per method or tool the task used, in this or earlier sessions: what it does, `worked` or `failed`, the date, the run record (`path:line` or commit sha, never a brief or "used before"), and the conditions the result holds under (write `unknown` when they are not known). The record field holds one record only. Open each record before you cite it. The rows of earlier handoffs are in the linked methods ledger: add this session's rows and copy only the ledger rows the next step uses. Replace a ledger row only as `retired: <what> · <old record> · <newer record>`. A method that ran never goes under Assumptions Made.
5. **Important Context** - Critical info the next agent MUST know
   - Every approach the user REJECTED, quoted in the words they rejected it with.
   - Every correction the user made to a claim, and what the corrected claim was.
   - Any file path, branch, command, identifier, or number the user supplied.
   - Every approach you tried or considered and set aside, and why.
   - Every claim still UNCONFIRMED (no run this session), labelled as such.
6. **Decisions Made** - Choices with rationale (not just outcomes). Record the main rejected options, why each was rejected, and what new evidence would reopen it. Use the task's own decision or handoff file; do not create a standing DECISIONS.md.
7. **Mistakes and Corrections** - Wrong turns and user corrections, with evidence. Link an existing proposal by filename. For a correction of a class of behavior (for example, not reading earlier work), write the user's words, the record they pointed at, the check the next session does first, and where maintenance §2 put it; make that check an Immediate Next Step.
8. **Timeline** - First the nodes: one row per stretch of work from a user request to its verified outcome — time span, what was asked (user quote), what was achieved (files, behavior), the evidence that closed it (sha, test output, page), and status (`verified` / `open` / `dropped`). A resuming agent reads the nodes as the map and checks them against the rows below. Then the rows: each user message, ruling and correction as a `user` row (UTC time, short verbatim quote), with secrets redacted before you write the quote, and each state change (commit, push, deploy, worker start/stop) with its evidence. The scaffold fills the `COUNT` line and the `user` rows. Only when it printed `NOT filled`: run `resume_pack.py` (RESUME Step 3b) on this session's own log, or the Step 3b filter for a CLI it does not cover, and write one `user` row per line, from the full output, not from memory or a summary.
   Copy each resumed session's `<pack>/<sid8>/timeline.md` to `<project>/.claude/footprints/<sid8>.md` (RESUME Step 3b.2d).
9. **Sources Read** - Copy this session's resume status lines exactly as the reply printed them (`full · COUNT …` / `partial (…)` / `not read (…)` / `inherited full (from …)`). Never rewrite an `inherited full` line as `full`. In RESUME Step 3b, skip repacking sessions marked `full` or `inherited full` here.
10. **Standing Authorizations** - Every standing approval or scope grant the user gave, quoted verbatim with its date, each with the scope it covers. The scaffold copied the entries of the continued handoff; add this session's, and those of compaction summaries, unchanged. Never restate one as "needs approval". List revoked or used-up ones with the user's words. Write "None" if there are none.
11. **Artifacts** - Every product of this session, one row each: `- <path or URL> · artifact|md|memory|run-dir|other · must-read: yes|no · <what it holds>`. Include published Artifact pages, `.md` reports and specs, shared-memory submissions, and run dirs. Mark `must-read: yes` when the next step depends on it. Write `- none · <reason>` only when there is no product. The validator blocks a handoff without a filled row.

Use the template structure in [references/handoff-template.md](references/handoff-template.md) for guidance.

### Step 3: Validate the Handoff

Run the validation script to check completeness and security:

```bash
python3 ~/.agents/skills/session-handoff/scripts/validate_handoff.py <handoff-file>
```

The validator checks:
- [ ] No `[TODO: ...]` placeholders remaining
- [ ] Required sections present and populated
- [ ] No potential secrets detected (API keys, passwords, tokens)
- [ ] Referenced files exist
- [ ] The Timeline has one `user` row per message its `COUNT <n>` line(s) counted
- [ ] Each Working Methods row cites a run record, and every row of the continued handoff is in the ledger, carried or retired
- [ ] Each Sources Read `full` line's pack dir exists and its `manifest.json` has the same COUNT and TOOLS (dir name = sid8); each `inherited full (from <file>)` names an existing handoff

**Do not finalize a handoff while the validator reports BLOCKED.** It blocks on
secrets, remaining `[TODO: ...]` placeholders, missing required sections, a
Timeline whose `user` rows differ from its COUNT total, a Working Methods row with no run
record or a dropped carried row, or a missing or unfilled Artifacts row, and exits nonzero.
Everything else is a warning.

### Step 4: Confirm Handoff

Report the handoff and linked ledger paths together. For a transfer, include both and verify the ledger on the destination before declaring it resumable. Do not force-add ignored files.

Report to user:
- Handoff file location
- Validation verdict (READY / BLOCKED) and any warnings
- Summary of captured context
- First action item for next session

## RESUME Workflow

### First stage: give the first reply

Read the chosen handoff whole. In a full catch-up, the child reads it whole and the main session reads only the sections named in step 1 for its first summary. Before you choose or replace a method, read its run record.

When the user asks for the whole task, its earlier sessions or a full catch-up (前情提要: quick-say key 5 in Claude Code, or this skill invoked with 前情提要 in any CLI), send a short first summary, then finish the full read-only reply:

1. The main session finds the handoff and run dir under R1. Read only Current State Summary, Immediate Next Steps, and Blockers/Open Questions for this summary. In user-visible progress text, give the checkpoint, next step with its Source as recorded, and open blockers. Mark each `handoff only, unverified`. Mark any missing field as unrecorded in the handoff. Say that the full catch-up follows. Send this first summary within 120s, before calling or waiting on the child; in Claude Code, start the child with `run_in_background: true`, so the user can discuss next steps while it runs. Leave decisions that depend on unread sources open. Until step 4, write only the catch-up files in the run dir, start only this child, and make no completion claim.
2. The main session reserves a fresh directory under the run dir for this full catch-up. It starts ONE fresh native subagent (table below), never a fork of itself, and briefs it: R2–R4 and Step 3b for the chain, every artifact the chain's handoffs list (not only `must-read: yes`), every page of `user.txt` and `footprints.txt` (not only the last footprints page R4 names) read with its own `resume_pack.py --read <file> --page <n>` command, the pack in `<run-dir>/pack`, and `catchup.md` in that fresh directory written from [references/catchup-template.md](references/catchup-template.md) and rewritten after each source group; it returns only the path of `catchup.md`.
3. The main session reads the returned `catchup.md` whole, then runs `resume_pack.py --verify <child-log> <pack>/<sid8>` for each packed session. Every page must print `OK`. Send each `MISSING` page, and each `must-read: yes` artifact the file marks partial or not read, back to the same subagent to read whole, then verify again. If that second read still fails, keep it `not read (<reason>)` in the reply and stop asking. Ask the same subagent for any detail the reply needs that `catchup.md` lacks; do not guess it.
4. The main session runs the R5 batch itself, including the checks for due items named in R6. Report each checked session as `- <sid8> delegated (child <name>) · COUNT <n> · TOOLS <n> · pack <dir> · pages <ok>/<total>` on one line (`<name>`: the name you gave the subagent; Claude Code's agent id is internal and stays out of replies). Reply in the template's six sections. Include each due item's result and which next steps the evidence confirms or changes. Stop.

   | CLI | Fresh subagent | Ask it again | Child log for `--verify` |
   |---|---|---|---|
   | Claude Code | `Agent` with `subagent_type: general-purpose`, a `name`, and `model` set to a cheap, fast model the main session picks (owner 2026-11-28: 「讓 main session agent 決定 用便宜、快速模型就好了吧」; a 16-minute catch-up spent about 90% of it in model time) | `SendMessage` to that name | `~/.claude/projects/<project>/<main-session-id>/subagents/agent-<id>.jsonl` |
   | Codex | `collaboration.spawn_agent` with `fork_turns: "none"` and `model` set to the main model (a child spawned without it ran a smaller model) | `collaboration.followup_task` to its `target` | `sqlite3 -readonly ~/.codex/state_5.sqlite "SELECT t.rollout_path FROM thread_spawn_edges e JOIN threads t ON t.id=e.child_thread_id WHERE e.parent_thread_id='$CODEX_THREAD_ID'"` |
   | agy | `invoke_subagent` with `TypeName: "self"`, `Model` and `Workspace` `"inherit"` (the built-in research type cannot write) | `send_message` to its `conversationId` | `~/.gemini/antigravity-cli/brain/<conversationId>/.system_generated/logs/transcript_full.jsonl` (not `transcript.jsonl`, which cuts long output) |
   | grok | `spawn_subagent`, default `general-purpose` (`explore` and `plan` cannot write; not `/fork`) | `spawn_subagent` with `resume_from` its id; this starts a new session id whose log carries the earlier rows, so verify the newest log (it holds the earlier pages too) | `~/.grok/sessions/<url-encoded-cwd>/<child_session_id>/updates.jsonl`; `child_session_id` is in the main session's `subagent_spawned` row |

Otherwise the first reply may be `partial` (R6), and Step 3b follows before any dispatch, project write or completion claim.

In R1, first list every source in scope. Read them in this order: the handoff and the handoff it continues from; the records its Working Methods or its Sourced next step cite; artifacts; the project's rules, notes, tools and memory, the global rules the handoff cites, and shared memory; then the previous session, the one that wrote the chosen handoff. Read more than one session only when the user asks for it (names the sessions or asks for the whole history); otherwise an older session's timeline comes from its footprint and the handoffs. Read a session log through pack pages, or through the filter in Step 3b for a CLI with no pack. If the context nears its limit before the list is done, stop reading and reply `partial`: what you read, each unread source as `not read (context limit)`, and the first one to read next. Continue from that source in the next session or after compaction; do not ask the user to choose. Ask only when access or scope is the user's to decide. Decide nothing that depends on an unread source: no method choice, dispatch, project write or completion claim.

#### Step 1: Find the task (R1–R2)

- **R1.** List recent CREATE handoffs and run dirs. Check in-scope hosts for newer handoffs before selecting one, and mark freshness unconfirmed if a host is inaccessible. Match the latest handoff and run dir by task, files and chain links. Use the handoff the user names. Ignore retired `compact` copies. `Written by` identifies the writer, which can be a previous session. With no handoff match, use the sessions on the same task from the last 24 hours. Find the latest user ruling. Report an uncertain match as unconfirmed.
- **R2.** Search the methods ledger that Working Methods links (`rg`) for the tools, hosts and topic of the next step, and read every matching row; a full catch-up reads it whole. Read, whole: the chosen handoff and its Working Methods; the handoff it continues from; each "Start here" item and every `must-read: yes` artifact (open a page's body); in each run dir the handoff, a Working Methods row or the Sourced next step cites, `plan.md`, `state.md` and every file they cite; the project's own instructions (`AGENTS.md`, `CLAUDE.md`, `.claude/rules/`, `.agents/rules/`), task notes, tools (`scripts/` and the commands its docs name) and the project's own memory and notes (locations differ by project: find and list them first, for example `MEMORY.md`, `USER-MEMORY*.md`, `.claude/memory/`, `.specify/memory/`, `memory/`, `notes/`; read the entries for this task); each `~/.agents/rules/` file the handoff cites and the routed rule files for the next step (the kernel is already loaded); and, only as a lead after the project's memory, shared memory (`read_memory.py` with the task's tools and topic as keywords, not the project name; narrow the keywords if the output is large). Report each one read, or not read with the reason, and each pointer that leads nowhere.

#### Step 2: Check freshness (R3)

- **R3.** In one batch, compare the recorded branch and uncommitted changes with `git branch --show-current` and `git status --short`. Use `git log <handoff-sha>..HEAD -- <next-step-paths>` to check for later commits to files the next step needs. Ignore commits that only touch the handoff. Run `validate_handoff.py <handoff-file>` and check for READY. A missing comparison input or failed check triggers D1. Age alone does not.

#### Step 3: Read the record and report (R4–R6)

- **R4.** For the handoff writer's session (or the session found by R1), build a reading pack (Claude Code, Codex, agy or grok log) in the task run dir: `python3 <skill-dir>/scripts/resume_pack.py --out <run-dir>/pack "$LOG"`. Read all pages of `user.txt` and only the last page of `footprints.txt`, with `resume_pack.py --read <file> --page <n>`. For the last page number, use `len(pages_of(text))` from the pack script on the file text, without printing earlier pages. For another CLI, use the log sources below and report any part you cannot read.
- **R5.** Check the checkpoint the next step depends on. In one read-only batch, run this check and the checks for still-open items due today or earlier (R6). Set a short limit on each check (for example 15 seconds) and a whole-batch deadline. Preserve each check's command, output and exit status in its own result. Mark a timed-out check `unverified (timeout)` and give the reason for any check you could not run. Quote each command and result. A matching HEAD or a file that exists is not evidence of the checkpoint.
- **R6.** Reply with the supported checkpoint, the next step and its Source, the live check, what remains unread or unverified, and the next check. In the handoff's Immediate Next Steps and Blockers, list each still-open item due today or earlier, with its own read-only live check and result or, if the check could not run, an unverified label and the reason. Mark the status `partial`. Mark any claim that depends on an unread artifact as unverified. If `user.txt` is incomplete or the R5 receipt is missing, leave any next step that depends on it undecided. Read and verify that node before acting on it. This reply gives no basis to dispatch, write project files, declare completion, or record `full` in Sources Read.

### Second stage: read the sessions behind the task

Run Step 3b on every resume before you dispatch, write project files or claim completion. After a delegated full catch-up (First stage), Step 3b is complete for the main session once every page verifies `OK` there. Once one of these applies, finish the inputs it needs and run Step 3b before the next step:

- **D1.** A freshness check in R3 fails or cannot run. Age by itself is not a trigger.
- **D2.** The handoff conflicts with live state or a required artifact. Two user corrections on the same point also trigger D2.
- **D3.** Count only structured failure rows: run `grep -cE '^  T[0-9]+ [^ ]+ L[0-9]+ fail[[:space:]]' "$PACK/footprints.txt"` with `PACK` set to the writer's pack directory. Use `manifest.json` field `tools` as the denominator. Trigger only when `tools > 0` and `10 × failures >= tools`. Treat grep exit 1 as zero matches. Treat a read error or a missing or invalid tool count as D1.
- **D4.** The user asks for the whole task or asks about a node you did not read.
- **D5.** Dispatch, a project write, or a completion claim depends on a node you did not read (after a delegated full catch-up: a node that is in neither `catchup.md` nor the pack's `timeline.md`).

### Step 3b: Read the sessions behind the handoffs

1. Read the chosen handoff and each linked CREATE handoff. Read every user-reviewed work record and every `must-read: yes` artifact body not read in R2. Record each artifact as `- artifact <path or URL> read` or `- artifact <path or URL> not read (<reason>)`. Read the `plan.md` and `state.md` of each run dir that a Working Methods row or the continued handoff cites, and every file they cite. List the previous session (the newest writer session) and user-named sessions; read each as in 2. For an older session of the chain, take its timeline from `<project>/.claude/footprints/<sid8>.md` and the handoffs, not from memory. Open its log only when the user asks for it. When the next step depends on a node only an older log holds, mark that node unverified and name the session in the reply; report the session as `not read (older session; handoff text only)`.
2. Read and check each listed session yourself. Build the pack as in R4. Keep it in the task run dir for CREATE and validation. A parse error means `not read`. Pack subagents only if the parent tool result failed, was cut, or lacks evidence the next step needs. The pack has `user.txt` (COUNT), `footprints.txt` (TURNS), `tools.txt` (TOOLS), slices with inputs and results, and `manifest.json`.
   a. Use `resume_pack.py --read <file> --page <n>` on every page of `user.txt` and `footprints.txt`. Each READ stamp gives the total pages and binds the output to its body. A sample, Read tool, or piped `tail` does not count as a full read. Do not delegate the reads, except to the one subagent of a full catch-up (First stage), checked with `--verify`.
   b. Check all conclusions the next step needs, completion claims for open asks, every `fail`, and unsettled `noresult` or `delegate` calls. For a settled failure, name both calls in its node. Use a live read-only check for current state. For past events with no live proof, print one call with `resume_pack.py --call <pack>/<sid8> T<n> --page <k>`, all pages, in calls separate from live checks. Never replay a write, push, deploy, send or install as proof. Mark missing proof `unknown`.
   c. Fill only gaps the next step depends on. For commits, read the relevant hunks; for pages, read the contents.
   d. Write `timeline.md` in `<pack>/<sid8>/`: one line per work-list item, starting `- `, each with `asked` (user quote), the claim, `evidence` and a light: `lit` (account and evidence agree, and the line is bound to an observation: a `T<n>` whose `--call` block was printed whole after the resume prompt, or a backticked output string of 8+ characters that a live check printed after it and no earlier tool input typed: quote what the check added, such as a line number, a subject or a path, not only the string you searched for; reads of the pack, handoffs or footprints and echo/printf output do not count), `dim` (account only, or a summary only), `dark` (`unknown`, account and evidence disagree, or the user corrected that turn). Each node line ends with its light as its own field (` · lit`, ` · dim` or ` · dark`); every `fail` pointer's `T<n>` is named in a `lit` or `dark` node, never a `dim` one. The claim gate checks these. The next step relies on no `dim` or `dark` node; it continues from the last `lit` node, and its Source is a user quote or evidence that the work is unfinished. At CREATE, copy each pack's `timeline.md` to `<project>/.claude/footprints/<sid8>.md`; the next resume opens its `dim` and `dark` nodes again, and the record behind any node the next step depends on.

   | CLI | Session log | Cheap read |
   |---|---|---|
   | Claude Code | `~/.claude/projects/<project>/<session-id>.jsonl` | `resume_pack.py` (above) |
   | Codex | `~/.codex/sessions/YYYY/MM/DD/rollout-<time>-<session-id>.jsonl` or `.jsonl.zst` | `ctx_execute` if context-mode is installed; else write the output to a scratch file and read it in pages |
   | Cursor CLI | `~/.cursor/projects/<project-slug>/agent-transcripts/<session-id>/<session-id>.jsonl` | `ctx_execute` if context-mode is installed, or an `explore` subagent |
   | agy | `~/.gemini/antigravity-cli/brain/<conversation-id>/.system_generated/logs/transcript_full.jsonl` (not `transcript.jsonl`, which cuts long output) | `resume_pack.py` (above) |
   | grok | `~/.grok/sessions/<url-encoded-cwd>/<session-id>/updates.jsonl` | `resume_pack.py` (above) |

   Set `LOG` to the session log first; an empty path makes jq wait on stdin.

   `user.txt` keeps typed messages, messages sent while the agent worked, AskUserQuestion answers (`Q: … → A: …`), pasted text, quote replies, images (`[image]`), slash commands and side-agent notes the user sent on; it drops plugin and meta rows, hook feedback, skill bodies and messages from other sessions. The filters live in `resume_pack.py` only. An answer to Codex's own question was not found in any Codex log: report it as `not recorded in the log`, never as read. For agy it keeps every `USER_INPUT` (its `<USER_REQUEST>` body) and `ask_question` answers, and drops `SYSTEM_MESSAGE`, `CHECKPOINT` and `ERROR_MESSAGE` rows; for grok it keeps every text `user_message_chunk`, unwraps a message sent while grok worked from `<user_query>`, and drops `<system-reminder>` rows.

   Cursor CLI has no pack yet: run the filter below for the user's side, and mark the session `partial (agent side not read)` unless you read its tool rows another way and say how.

   Cursor CLI (no timestamp field: the time is the `<timestamp>` element, the words are the `<user_query>` element):

   ```bash
   jq -rn '[inputs | select(.role=="user") | ([.message.content[]? | select(.type=="text").text] | join(" ") | gsub("[\\r\\n\\t]+";" ")) as $t
     | ($t|capture("<user_query>(?<q>.*)</user_query>")?.q // empty) as $q
     | select($q|test("^\\s*(Briefly inform the user about the task result|Perform any necessary follow-up)")|not)
     | "\($t|capture("<timestamp>(?<ts>[^<]*)</timestamp>")?.ts // "(no time)")  \(if ($t|test("<image_files>")) then "[image] " else "" end)\($q|gsub("^\\s+|\\s+$";""))"]
     | (.[]), "COUNT \(length)"' "$LOG"
   ```

   A message sent while the agent worked and a reply to its question are later `role=="user"` rows. The two dropped queries are system injections. `~/.cursor/chats/<bucket>/<session-id>/store.db` holds the same session as blobs; do not point jq at it.

3. The user's latest correction or ruling wins. Correct the account before stating scope.
4. In the task run dir, merge the verified nodes, handoff timeline, user messages and live state into a timeline ending at the current checkpoint. Do not brief or dispatch a worker or edit project files until the timeline matches live state.

In the second-stage reply, name the timeline and its latest user correction and authorization. Report each handoff as `full`, `partial (<range>)` or `not read`, and each session using:

- `- <sid8> full · COUNT <n> · TOOLS <n> · pack <dir>` — `<dir>` is the session's pack directory `<pack>/<sid8>`; only after 2a–2d; COUNT and TOOLS are the manifest's, `user.txt` and `footprints.txt` were read whole by you, every work-list item (2b) has a `lit` or `dark` node, and `timeline.md` has no `dark` node the next step depends on.
- `- <sid8> partial (<what is missing>)`
- `- <sid8> not read (<why>)`
- `- <sid8> inherited full (from <handoff file>)` — a session an earlier resume read, carried forward by Step 3b.1. It is not your read: never write it as `full`.
- `- <sid8> delegated (child <name>) · COUNT <n> · TOOLS <n> · pack <dir> · pages <ok>/<total>` — the subagent of a full catch-up read it whole and `--verify` printed `OK` for every page. It is not your read: never write it as `full`.

### Step 4: Verify scope before acting

Check the repo, branch, blockers, filled `Q-n` `ans:`, assumptions and file conflicts that affect the next step. Confirm its Source. The latest user quote wins over older quotes and user-reviewed records. Agent notes give no authorization. Treat missing Sources as proposals and unchecked Sources as unconfirmed. A Source decides scope, not method. Keep any method the user named. Before you first propose how to do a step, write the recorded method, its last result and the conditions it held under: from Working Methods, or, for a handoff without that section, from the brief or record the Sourced next step cites, traced to its run record. Change the method only on the user's words, or a record that it failed or does not fit this step's conditions, and give evidence for the new method's premise too. Without that evidence, propose only a read-only check and leave the method open. Never list a recorded method as an agent proposal.

### Step 5: Begin work

Check the latest corrections and authorization against the first Immediate Next Step. Complete Step 3b before dispatch, project writes or completion claims. Use Critical Files, Working Methods and Potential Gotchas as needed.

### Step 6: Update or Chain Handoffs

As you work:
- Mark completed items in "Pending Work"
- Add new discoveries to relevant sections
- For long sessions: create a new handoff with `--continues-from` to chain them

## Handoff Chaining

For long-running projects, chain handoffs together to maintain context lineage:

```
handoff-1.md (initial work)
    ↓
handoff-2.md --continues-from handoff-1.md
    ↓
handoff-3.md --continues-from handoff-2.md
```

Each handoff in the chain:
- Links to its predecessor
- Can mark older handoffs as superseded
- Provides context breadcrumbs for new agents

When resuming from a chain, read the most recent handoff first, then each predecessor whole. Step 3b.1 lists the sessions behind them.

## Storage Location

Handoffs are stored in: `.claude/handoffs/`

Naming convention: `YYYY-MM-DD-HHMMSS-[slug].md`

Example: `2024-01-15-143022-implementing-auth.md`

## Resources

### scripts/

| Script | Purpose |
|--------|---------|
| `create_handoff.py [slug] [--continues-from <file>]` | Generate new handoff with smart scaffolding |
| `validate_handoff.py <file>` | Check completeness, quality, and security |

Listing and staleness need no script — see the RESUME workflow above.

### references/

- [handoff-template.md](references/handoff-template.md) - Complete template structure with guidance

## Exit

After CREATE passes the validator, report the handoff; if the session produced new, reusable knowledge with checkable evidence, load skill `shared-memory-intake` and follow its SKILL.md (do not run its scripts from memory). After a full catch-up reply (quick-say 前情提要), stop. After any other RESUME, start the first Immediate Next Step whose Source and checkpoint you verified, once you have completed Step 3b. Follow the R6 limits until that verification is complete. Stop instead at a kernel hard-stop or the edge of the authorized scope.
