---
name: using-decision-tree
description: "Choose a method and verification for the task. Use for unclear acceptance, delegation briefs and writing. Works without other skills. Invoke BEFORE doing by hand any task the kernel routing index does not name (.pdf read or fill, test plan, architecture improvement, docs writing, prose cleanup, 「有沒有 skill」, 「用哪個」); BEFORE any visual output (web page, landing page, dashboard, product UI, mobile screen, HTML report, diagram, chart, plan page, artifact, motion, redesign, 「做個頁面」, 「畫圖」, 「報告做成網頁」, module or API interface design); and BEFORE loop-shaped work (audit, second-model review, findings triage, PR review comments, feature brief to plan, spec to implement, research or price comparison over rounds, 「跑一輪審查」, 「幫我 plan」, 「把 findings 處理掉」). Walks one decision table per branch, binds one owner per role."
---

# using-decision-tree

Start with the task. This skill includes a working method for each branch.
Other skills can deepen the work. No installation or lock file is required.

## Walk

1. Honor the active kernel, project rules and requested tools. For unclear
   acceptance or a worker brief, use the sections below.
2. Read `references/index.md`. Choose the outcome first. Apply a loop only
   when the task needs repeated checks. Use the selected branch's built-in
   method even when this is the only skill available.
3. Stay with the built-in method when it covers the task and its checks.
   Select an available specialist for a missing capability, domain constraint
   or verification step. Check only relevant names
   against this turn's capabilities. A lock entry records provenance only.
   Read a selected skill before use. Respect manual invocation restrictions.
   Never install, register or dispatch anything just to complete a route.
4. If a specialist is unavailable, use the built-in method and the same
   acceptance checks. Report material limits. Never simulate a required tool,
   approval, independent reviewer or receipt. Finish independent work and name
   the blocked part. A named method or mandatory gate still binds.
   Deliver the requested work, not just the route or a list of steps.

## Discovery

Separate explicit requirements, facts you can check and decisions only the
user can make. Look for a working example and a counterexample. State a
reversible default and proceed. Ask when the choice changes scope, risk or
acceptance and evidence cannot settle it. Follow all approval gates.
For unresolved trade-offs across domains, consider `unknowns-discovery`.

## Delegation

Only delegate when authorized. Give the worker GOAL, scope and exclusions,
authority, inputs, file ownership, model and effort limits, ACCEPTANCE and
REPORT. Include a real check, a case that should fail, evidence location,
stop condition and next owner. Resolve models from the live dispatch rules.
Check the worker's first action and verify the result independently.
For multiple owners, evidence sources or reporting channels, consider
`delegation-templates`. The brief and authorization still apply without it.

## Four stages

Non-trivial work moves through four stages. One person or model can hold
several stages. Each stage has one decider. Small work keeps the stages as one
line of goal and one checkable result, never as four meetings.

| Stage | The decider owns | Handoff output | Others may | Do not |
|---|---|---|---|---|
| 1 Diverge | the candidates | distinct approaches that test different assumptions | record ideas and help them take shape | cut an idea early for feasibility, budget, or time |
| 2 Decide | the direction | the strongest alternatives and one plan: goal, reason, trade-offs, scope in and out, milestones, acceptance | list people, time, and current resources | let the stage-1 decider change the direction |
| 3 Build and verify | method, schedule, budget, and tests | the product and evidence that others can re-check; `judgment-rubrics` §2b sets who accepts it (an independent seat for irreversible or outward-facing effects) | give technical or structural advice when asked, without a schedule change | insert a new idea (put it on the candidate list instead) |
| 4 Deliver | audience, form, and channel | the result, readable at the named destination; a receipt from the recipient when the brief or channel provides one | supply checked numbers, limits, and risks; the stage-4 decider keeps the final say | treat "sent" as received, or your own read-back as the recipient's receipt |

Define an observable result and how to check it before building.
If a method fails, keep the acceptance criteria and try another method in scope.

Before each handoff, run the stage's blind-spot check. Each name is the MBTI
function the stage uses least; it is a memory aid, not a claim about types or
function theory.

- Diverge (Si): find what earlier work already tried.
- Decide (Se): probe the real system once.
- Build and verify (Ne): list the cases nobody considered, such as edge cases,
  implicit invariants, and fixed bugs without a test.
- Deliver (Ti): check that each claim has evidence.

Four task dials can size the stages. They come from the four MBTI scales, read
as task demands on a continuum, never as types of people or models. Name a dial
in the plan only when it changes seat count, check depth, delivery, or time
budget. A dial never lowers the acceptance bar.

- Outside input or solo (E–I): how many seats diverge and review.
- Evidence or possibilities (S–N): how deep stage 3 checks, or how wide stage 1
  goes.
- Correctness or audience (T–F): how much stage 4 shapes the result for its
  audience.
- Close or open (J–P): how long a stage stays open. An open stage needs a
  budget.

Handoff rules:

- A handoff passes the right to decide to the next stage. It carries the stage
  output, scope in and out, the pass condition, the receiver, and each case id
  with its state (open or closed).
- The receiver restates goal and scope in its own words before work. On a
  mismatch, return the handoff at once.
- If you find a hard defect later, return it to the stage that owns it with the
  reason. Then run a new handoff. Do not change the goal silently.
- Record sent, active, first on-topic product, and accepted as separate states.
  At delivery, record "readable at the named destination" and "recipient
  confirmed" as separate states. When the channel has no receipt, record the
  receipt as missing. Stop within the budget of `operator-defaults` §Long loop.
- Give a seat its stage, output, and check, not a personality. On factual
  questions, persona prompts did not raise accuracy (Zheng et al. 2023, arXiv
  2311.10054).
- `references/map.md` §Stations by stage names the skills for each stage.

## Entries from hooks and mods

- Claude Code `.agents/hooks/skill-router-nudge.sh` matches the owner's prompt
  against `.agents/hooks/skill-router-table.tsv` and prints a `[skill-router]`
  line. Start at step 1, also on a later turn with a new deliverable. The line
  approves nothing.
- Claude Code `.agents/hooks/skill-chain-nudge.sh` prints the
  `references/chain.tsv` row when a station loads. Runtimes without this hook,
  and a station read inline, follow the member's Exit section or the chain row.
- quick-say combos 6 (規劃期) and 7 (調查) send the owner into this tree.

## Changing the tree

Each member row carries `class`:

- `owner` — taste, cost, or an owner ruling. Change it only with the owner's
  approval of the exact diff (rule `maintenance` §1).
- `mechanical` — the choice is "the installed skill that still does this job".
  When its `recheck` fact is true and quoted (for example `jq` shows the member
  is gone from the lock), the agent may remove or flag the row after advisor
  and sol agree on the same exact diff, then report it (owner ruling
  2026-10-23). Naming a new member is never mechanical: it is an owner row.

The trunk, the index, and a branch's questions or contracts change only with
the owner's approval. Edit the repo source, never an installed copy.
When a change adds or merges a flow station, update `references/chain.tsv` in
the same change. Record the next station and its input, or use `none` as the
next station when the flow ends there.
