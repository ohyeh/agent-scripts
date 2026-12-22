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

## Four roles

Steps follow the problem, not a fixed count. Find the real problem, set the
pass condition, then list the steps and what each one needs. Split, merge,
repeat or go back when the evidence asks for it. Never drop the acceptance
evidence or widen the scope. A small fix needs only its goal, its pass
condition and evidence that others can re-check.

The roles below are switchable. One person or model can hold several, and a
role can return at any step. Each step has one decider and names its input,
product and pass condition. Run independent steps in parallel; use workers only
when delegation is authorized. Put steps that write to the same place in order.

| Role | The decider owns | Handoff output | Others may | Do not |
|---|---|---|---|---|
| Diverge | the candidates | distinct approaches that test different assumptions | record ideas and help them take shape | cut an idea early for feasibility, budget, or time |
| Decide | the direction | the strongest alternatives and one plan: goal, reason, trade-offs, scope in and out, milestones, acceptance | list people, time, and current resources | let the Diverge decider change the direction |
| Build and verify | method, schedule, budget, and tests | the product and evidence that others can re-check; `judgment-rubrics` §2b sets who accepts it | give technical or structural advice when asked, without a schedule change | insert a new idea (put it on the candidate list instead) |
| Deliver | audience, form, and channel | the result, readable at the named destination; a receipt from the recipient when the brief or channel provides one | supply checked numbers, limits, and risks; the Deliver decider keeps the final say | treat "sent" as received, or your own read-back as the recipient's receipt |

Define an observable result and how to check it before building.
If a method fails, keep the acceptance criteria and try another method in scope.
`judgment-rubrics` §8 sets when to stop a method.
For a speed target, a large deletion, property tests from past bugs or hidden
invariants, read `references/engineering-contracts.md` before you decide.

Handoff rules:

- A handoff passes the right to decide to the next role. It carries the
  output, scope in and out, the pass condition, the receiver, each case id
  with its state (open or closed), and the methods tried with their round
  counts. On a change of worker, session or context, also record progress, the
  blocker and the next step. Skip the handoff only when the same worker keeps
  the full context.
- The receiver restates goal and scope in its own words before work. On a
  mismatch, return the handoff at once.
- If you find a hard defect later, return it to the role that owns it with the
  reason. Repeat any affected handoff. Do not change the goal silently.
- Record sent, active, first on-topic product, and accepted as separate states.
  At delivery, record "readable at the named destination" and "recipient
  confirmed" as separate states. When the channel has no receipt, record the
  receipt as missing. Stop within the budget of `operator-defaults` §Long loop.
- Give a seat its role, output, and check, not a personality. On factual
  questions, persona prompts did not raise accuracy (Zheng et al. 2023, arXiv
  2311.10054).
- `references/map.md` §Stations by role names the skills for each role.

## Thinking loop (16 frameworks)

Ask these 7 checkpoints silently, scaled to task size (one line for a small fix; full depth for non-trivial work). They are questions, not required steps or documents. Name a framework only when it explains a choice:

1. **Find essence (`找本質`)**: First Principles, 5 Whys, Occam's Razor (look up domain know-how first).
2. **Break down (`拆完整`)**: MECE, 80/20.
3. **Choose option (`選方案`)**: 2x2 Matrix, Inversion, Second-Order Thinking.
4. **Guard risks (`防風險`)**: Margin of Safety, Gray Rhino / Black Swan, Antifragility.
5. **Execute (`動手`)**: SMART, PDCA, Compounding, Chesterton's Fence (know why something exists before deleting or changing it).
6. **Verify (`驗收`)**: Goodhart's Law (check the real result, not only the proxy metric).
7. **Review (`檢討`)**: Hanlon's Razor, then back to 5 Whys; record reusable lessons.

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
