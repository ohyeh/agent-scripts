# Skill map (intent branch, MAP row)

Route by intent. Every name below is an entry in `skills-lock.json`, the
installed roster, so a name here always resolves on this machine.

The kernel routing index in `~/.claude/CLAUDE.md` binds first. When the kernel
names a trigger — delegation, done/stuck claims, unclear acceptance, retries,
loop-shaped work, code changes, output shape — its route wins. A few of those
skills still get a row below so that every lock name resolves in one place; the
row is a lookup, not a second opinion.

Two hops maximum: `using-decision-tree` → domain router → member. Visual
work → `references/design.md`; loop-shaped work → `references/loops.md`
(both through `references/index.md`). Never route back here from inside a
branch. Read the live `SKILL.md` before acting; never act from memory of an
old roster.

**Mode column**: `Skill()` = model-invocable · `manual` = read its `SKILL.md`
inline or use its slash command · `via-router` = enter through the router named.

## Flows: situation → handoff → artifact → loop

Conditional handoffs, not a pipeline. Use only the stages the task needs,
inside the scope the user authorized. A branch that owns a pipeline keeps it.
Loop-shaped work or a named recipe goes to the loops branch, which picks or
bypasses; a fresh reviewer alone does not make a recipe. Not every skill is a
link: tools, generators and constraint sets come from the map.
`chain.tsv` holds the same edges, one row per skill; a hook prints the row when
the skill loads. When a station ends, name the next station of its row and start it in the same
turn with the artifact the row names. Stop at a kernel hard-stop, a stop
condition of the current station, the edge of the authorized scope, or when
the row's loop has closed.

| Situation | Handoff | Artifact per step | Loop closes when |
|---|---|---|---|
| New feature, acceptance unclear | `unknowns-discovery` (when its trigger holds) → `deep-research` when a gap is a fact nobody in the session holds (docs, prior art, prices), then back with its report → `prototype` for a design question, or `wayfinder` when too big for one session → implement (`tdd` when the user wants test-first) → a check executed and quoted before any done claim (kernel Done rule) → `defect-first-review` when risk or the user asks | stated defaults → design answer or decision tickets → diff and tests → quoted check output → findings | findings fixed and re-verified; a repeated finding → a gate, or a backlog row that names the file. The closing report names any decision first made during implementation that meets all three `domain-modeling` ADR criteria |
| Bug or regression | `diagnosing-bugs` (many competing hypotheses → fan out via `using-tmux-agent-tools` under `model-dispatch`) → re-run the original scenario → `defect-first-review` on the fix diff when risk warrants | repro and failing signal → fix and regression test → original scenario re-run → findings | regression test stays in the repo |
| Test plan | write the cases inline → only when execution is authorized: the browser row below (web) or the app row below (app) → a bug → Bug row; tracker issues → `triage` | cases → execution evidence → bug report | a missed case goes back into the plan |
| Idea still fuzzy | `adhd` to diverge in parallel, `grilling` to stress-test, or neither → `unknowns-discovery` (its §2.1 lens and panel pass while the direction is open; a perspectives-only ask stops at the analysis) → the New feature row when implementation is authorized | scored survivors or confirmed decisions → stated defaults | the user confirms the direction |
| Codebase hard to change | `improve-codebase-architecture` → the user picks a candidate → `grilling`, with `codebase-design` for the interface (terms unclear → `domain-modeling`) → `tdd` or implement → `defect-first-review` | ranked opportunities → interface and seam → tests and diff | the review has no confirmed finding |
| Work too big for one session | `wayfinder` → each slice enters its own row (a slice that needs outside facts first runs `deep-research`) → `session-handoff` at each pause | map of slices → handoff doc | every slice is closed |
| Docs for a project | `documentation-writing` → `stop-slop` → run every example | draft → clean draft | every example runs |
| Reply draft for a teammate or a ticket | `match-my-writing-style` (the owner's voice card; it runs `stop-slop` on a plain reply), or `writing-artifacts` when the reply needs structure (it tightens its own text) → show the draft and stop; sending it is a kernel hard-stop. Voice samples from mail, Drive or chat, and background on the thread or event being answered, are read as the task needs, read-only, never written back | voice card → clean draft | the owner approves or sends it |
| Pause or hand off | `session-handoff`; follow its Exit | handoff doc | the next session starts from the doc |

Owner pointers (their chains stay with them): codebase-wide deepening →
`improve-codebase-architecture`; interface, domain or visual design → the
design branch; writing for people → `writing-artifacts`; CLI workers (built-in mod path, else hc, else tmux) →
`using-tmux-agent-tools` → `delegation-templates` → this runtime's worker tool
(first check which mod tools this runtime has loaded: with the tmux-agent mod, `mcp__tmux-agent__assign`, which picks hc or tmux itself, then `hc send` or `tell`; without one, an hc terminal started by hand; else `tmux-agent-commander assign`); loops and
recipes → the loops branch; a skill edit →
`skill-creator` (draft, eval), then rule `maintenance` §1 (exact diff, approval)
before any install or deploy.

### Stations by stage

Stages and handoff rules: trunk §Four stages. A station serves the stage its
output feeds.

| Stage | Stations |
|---|---|
| 1 Diverge | `adhd`, `deep-research`, `unknowns-discovery` §2.1 lens and panel pass |
| 2 Decide | `grilling`, `unknowns-discovery` stated defaults, `prototype`, `wayfinder`, `codebase-design`, `domain-modeling` |
| 3 Build and verify | `tdd`, `diagnosing-bugs`, the loops branch recipes, `defect-first-review` |
| 4 Deliver | `writing-artifacts`, `match-my-writing-style`, the design branch, `session-handoff` |

## Shape an idea before building

| I need to… | Skill | Mode |
|---|---|---|
| diverge in parallel under different cognitive frames | `adhd` | Skill() |
| stress-test a plan or decision in frontier rounds | `grilling` | Skill() |
| pick a flow when the situation is fuzzy or cross-domain | `references/intent.md` Q2 | manual |
| surface the map/territory gap in unfamiliar territory | `unknowns-discovery` | Skill() |
| see an open decision through five lenses and a five-role panel, inline (one model; `adhd` for parallel branches) | `unknowns-discovery` §2.1 | Skill() |
| build a throwaway prototype to answer a design question | `prototype` | Skill() |
| chart work too big for one session as decision tickets | `wayfinder` | manual |

## Write and change code

| I need to… | Skill | Mode |
|---|---|---|
| find deepening opportunities across a whole codebase | `improve-codebase-architecture` | manual |
| design a deep module interface | `codebase-design` | Skill() |
| build or sharpen the domain model, CONTEXT.md, an ADR | `domain-modeling` | Skill() |
| build features test-first | `tdd` | Skill() |

## Diagnose and verify

| I need to… | Skill | Mode |
|---|---|---|
| diagnose a hard bug or performance regression inline | `diagnosing-bugs` | Skill() |
| review a diff defect-first, read-only, every finding | `defect-first-review` | Skill() |
| review a codebase, API or service for vulnerabilities; full audit only on an explicit audit or pen-test ask | `security-audit` | Skill() |
| review UI code: a11y, contrast, responsive, UX | `impeccable` (audit) | Skill() |
| give a project a verification skill and feature map that drive the app like a user (reuse its device or browser harness, e.g. healthgo's `device-hub-pro`) | `create-verification-skill` | manual |
| keep that verification skill and feature map true after the code changes | `maintain-verification-skill` | manual |

## Delegate and orchestrate

| I need to… | Skill | Mode |
|---|---|---|
| run a CLI as a worker (built-in mod path, else hc, else tmux), or decide inline versus worker | `using-tmux-agent-tools` | Skill() |
| write any worker brief (GOAL/ACCEPTANCE/REPORT) | `delegation-templates` | Skill() |
| drive tmux workers: mechanics and wrappers | `tmux-agent-tools` | via-router |
| plan and run an explicitly orchestrated agent workflow | `codex-dynamic-workflows` | Skill() |

## Read the outside world

| I need to… | Skill | Mode |
|---|---|---|
| read a pasted URL as clean markdown | `defuddle` | Skill() |
| read, fill, merge, or produce a PDF | `pdf` | Skill() |
| investigate a question against primary sources, write it up | `deep-research` (parallel subagents, no Workflow opt-in); `haiku-research-round` only when the user opted into a workflow and wants commander-picked rounds (loops branch) | Skill() |
| drive a browser: navigate, fill forms, read a logged-in page, screenshot | `codex-cu` where it is installed: the user's own Chrome, background tab first. A host without it (no ChatGPT Computer Use plugin) goes straight to `agent-browser`, no setup unless the user asks; so does a step codex-cu cannot do. `agent-browser` runs one named session, reused and closed at the end, never several at once. Do not start headless Chrome for Testing when the task needs a page or session the owner already has open. | Skill() |
| drive an iOS, Android, macOS, or TV app | macOS app: `codex-cu` where it is installed, else `agent-device`; iOS, Android, TV: `agent-device` | Skill() |
| read or message the Grok bots on grok.com or the ChatGPT dot (through the owner's Chrome) | `using-bot-agents` | Skill() |
| drive Gemini web through `codex-cu`: send approved text, pick a model or thinking level, or start Deep Research the user asked for | `gemini-web` | Skill() |

## Write for people to read

| I need to… | Skill | Mode |
|---|---|---|
| turn a fuzzy subject into a finished deliverable (entry point) | `writing-artifacts` | Skill() |
| write in-repo software docs: README, API, tutorial | `documentation-writing` | Skill() |
| remove AI writing patterns from any prose; for procedural English or a 「說白話」 re-explanation also apply rule `simplified-english` | `stop-slop` | Skill() |
| draft in the owner's own voice from a reviewed voice card | `match-my-writing-style` | Skill() |

## Plan the owner's day

These read the owner's calendar, mail, documents or notes as the task needs,
read-only, never written back, and stop at a brief or a list.

| I need to… | Skill | Mode |
|---|---|---|
| brief the owner before one meeting: background, open actions, risky topics, 30-second card | `prep-for-meetings` | Skill() |
| pick the owner's next task by current energy and free time; recommend agent-run work for delegation | `focus-my-energy` | Skill() |

## Visual and HTML output

`references/design.md` names every visual member and when each one runs;
§Plugin and bundled skills below lists the Claude Code bundled entries
(`dataviz`, `artifact-*`) for lookup.

## Session and fleet upkeep

| I need to… | Skill | Mode |
|---|---|---|
| hand off to a fresh session | `session-handoff` | Skill() |
| locate or read another session's transcript by sid (resolve across hosts; report ambiguity rather than guessing) | `session-handoff` (`resume_pack.py`) | Skill() |
| curate shared Codex memory, or submit findings to it | `shared-memory-intake` | Skill() |
| create, edit, or eval a skill | `skill-creator` | Skill() |
| move issues and external PRs through triage roles | `triage` | manual |
| generate a bash wizard for steps only a human can do | `wizard` | Skill() |

## Plugin and bundled skills the fleet relies on

Not in `skills-lock.json`. Listed only when the plugin is enabled in
`~/.claude/settings.json` and the skill shows in the available-skills listing;
a disabled plugin's skills do not belong here. Mode `plugin:<name>` = lives in
that plugin's cache; `bundled` = ships with Claude Code.

| Skill | Source | Mode |
|---|---|---|
| `context-mode` | context-mode | plugin:context-mode |
| `ctx-doctor` | context-mode | plugin:context-mode |
| `ctx-index` | context-mode | plugin:context-mode |
| `ctx-insight` | context-mode | plugin:context-mode |
| `ctx-purge` | context-mode | plugin:context-mode |
| `ctx-search` | context-mode | plugin:context-mode |
| `ctx-stats` | context-mode | plugin:context-mode |
| `ctx-upgrade` | context-mode | plugin:context-mode |
| `ponytail` | ponytail | plugin:ponytail |
| `ponytail-audit` | ponytail | plugin:ponytail |
| `ponytail-debt` | ponytail | plugin:ponytail |
| `ponytail-gain` | ponytail | plugin:ponytail |
| `ponytail-help` | ponytail | plugin:ponytail |
| `ponytail-review` | ponytail | plugin:ponytail |
| `dataviz` | Claude Code | bundled |
| `artifact-design` | Claude Code | bundled |
| `artifact-capabilities` | Claude Code | bundled |
| `artifact-diagramming` | Claude Code | bundled |
| `workflow-authoring` | Claude Code | bundled |
| `loop` | Claude Code | bundled |
| `claude-api` | Claude Code | bundled |

Other enabled plugins (`code-review`, `commit-commands`, `pr-review-toolkit`,
`session-report`, `security-guidance`) show in the listing
with their own descriptions. Rules files (`~/.agents/rules/*.md`) are not
skills; the kernel routes them.

## Subagent exemption

A worker executing one assigned task does not enter this tree. The dispatcher
already routed; the worker follows its brief.

## Red flags

Naming one and proceeding anyway needs a stated reason.

- 「這只是小問題，不用 skill」: go direct when the domain is obvious, but do not
  skip routing on substantial work.
- 「我記得那支 skill 的內容」: members change. Read the live `SKILL.md` first.
- 「先做完再回頭套流程」: for loop-shaped or visual work the branch picks the
  process first. Retrofitting ships half-done work.

## Freshness self-check

This map matches `skills-lock.json` at its last edit. When a name here does not
resolve, or the listing shows a skill this map omits, confirm before trusting it:

```bash
diff <(rg -o '`[a-z][a-z0-9-]+`' ~/.agents/skills/using-decision-tree/references/map.md ~/.agents/skills/using-decision-tree/references/design.md | sed 's/.*://' | tr -d '`' | sort -u) \
     <(jq -r '.skills|keys[]' ~/.agents/.skill-lock.json | sort)
```

Names in the left column only are the plugin/bundled section, mode words, rule
names, or stale references; check the ones outside that section. Names in the right
column only are installed skills this map has not placed yet.

## Nothing fits

Not loop-shaped, not visual, no intent above: check the active available-skills
listing, then work inline. A new recurring intent goes to the user as a proposal
for a skill or recipe. Never improvise a router inline.
