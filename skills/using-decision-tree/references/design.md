# Design branch

## Built-in method

Honor the requested format and the existing project first. Choose by use:

- Text, source-controlled docs or quick reference → Markdown or plain prose.
- Visual comparison or interaction → Artifact when supported, otherwise
  self-contained HTML. Use Markdown only if it preserves all required
  information and behavior. Ask before dropping a capability.
- Animation, editable scenes, native documents and exports → preserve the
  requested medium. Use the animation guidance below for motion.

For a report, settle audience, claim and evidence before layout. For a chart,
check units and source values. For a diagram, trace each edge to a fact.
For UI, follow the host design system. Check narrow and wide layouts, focus,
contrast, reduced motion and empty or error states. For an API, test one
caller and one invalid input. Inspect the actual output before delivery.

Use Q1–Q5 and specialist contracts when the selected pipeline is available.
When working standalone, keep the checks above and the motion checks below.

## Bypass

- Backend-only or non-UI work, or a one-line CSS or copy tweak → do it inline
  (at most consult DESIGN.md).
- The user names one member for a task that one skill can do → read that
  member and go direct.
- Loop-shaped work that is not visual (audit, plan→build) → leave this branch;
  back to `references/index.md`.

## Questions

**Q1 Deliverable — who owns the output?**
- Diagram → DG-HOUSE.
- Report, plan, comparison or explainer → use the built-in format decision.
  For new text, use the writing branch or `writing-artifacts` once. Reuse
  approved text and skip drafting for controls-only changes.
- Web page or web app screen, native screen, existing interface → the target
  stack; direction from Q2.
- Metrics, KPIs, status, a data file, or a large scan-and-compare page →
  Artifact type `Dashboard`. Animation, explainer or demo video, walkthrough,
  motion graphic → Artifact type `Motion`. For both: Artifact `quickstart`,
  then the type's own instructions own the structure. Motion is written as
  code so every word, number and timing stays editable; a reference case
  lends its structure and timing, never its prompt. For a practice piece,
  check one short playable segment against the user's stated improvement
  before any review. Keep one review round unless the user asks for more.
- Module, API or domain shape → Pipeline D (PD rows, no visual authority).
- Token work → DESIGN.md itself. Mockup only → a static HTML mockup, no build
  loop. "Would this work?" → throwaway inline prototype, alone, no loop.
- If the Artifact tool is unavailable, use the built-in format decision.
  For Motion, keep the requested format or default to MP4.

**Project-scoped HyperFrames tools.** HyperFrames skills are project-scoped (install per video project on demand, not in global `skills-lock.json`). Check timing and source rights. No automatic installs.

**Code-driven animation.** Pick a tool that can deliver the shot and output.
Use the project stack when it fits. Examples include Canvas or SVG for 2D,
Three.js with WebGL for interactive 3D, Blender for rigging, simulation and
offline rendering, and Crucible (formerly 67.js) for scripted 3D scenes
and camera moves. Check availability before committing to a tool.

Plan the action, timing and camera framing. Stage the subject against the
background so the silhouette stays clear. Match weight, momentum and contact
to the scene. For characters, check joint limits, balance and planted feet.
Use rigs, layers or geometry for movement and depth. Do not fake articulated
motion or a camera orbit by warping a single generated image.

**Q2 Direction authority — exactly one, or none.**
New web page or web app screen → DIR-WEB, then REV-WEB as the review stage.
Native screen, existing interface (audit the CURRENT render first), DESIGN.md
→ DIR-NATIVE. Pipeline D, prototypes, diagrams and trivial tweaks → none.
Never stack two authorities, also not across variants: each design variant is one style
the authority deals, built with its full run (written critique and look-and-fix rounds);
peer reviews advise the user, and REV-WEB reviews only the accepted version or mix.
An unknown skill never becomes an authority.
After the chosen design is built (比稿), compare it side by side with the implementation, element by
element. Fix differences within the authorized scope and report the rest. Ask the owner to resolve
conflicting design decisions.

Whenever you create or change any web deliverable, apply §Web craft overlay.

**Q3 Specialists (add, load inline).** Any chart → SP-CHART. An Artifact you
publish → SP-ARTIFACT (mandatory before publishing). UI motion or gesture →
SP-MOTION (it also constrains a `Motion` artifact; the type stays the owner).
A bundled specialist that does not resolve this turn → say so and skip it.

**Q4 Executor per stage** → the executor table below.

**Q5 Verifier.** A render in scope → the quality loop below, screenshots per
Gate 0 (for `Motion`, frames at start, middle and end). DESIGN.md only → document evidence (file
hash or commit, token completeness, contrast math). Pipeline D → a design
comparison judged against PD-DEPTH criteria by a fresh reviewer, verdict
PASS or BLOCK. Throwaway prototype → none.
For Motion, play the rendered animation at delivery speed. Scrub contacts, cuts and loop
seams for sliding, clipping or jumps. Keep the three frames as evidence.
If only stills are available, report motion as unverified.

## Contracts

- **DESIGN.md**: the direction stage writes it with plain Read/Write; every
  later stage and every worker prompt reads it. Workers have no chat memory.
- **DIR-WEB style pick** (overrides the member's step 4 "take the first" and "run from
  the project folder"; keeps its deal and its re-deal rules): a new web page whose brief
  names no palette, type pairing, reference, brand colours or DESIGN.md, with the user in
  the conversation → from a scratchpad folder, run the member's deal command once with the
  applicable `--page` or `--trade` and `--history {project}/.taste-skill/history.json`;
  show its three palettes as hero-only style previews, each in its own `<iframe srcdoc>` on
  one scratchpad mockup page. Use the first dealt pairing whose fonts §Web craft overlay permits,
  including on place pages, and apply the overlay's letter-spacing rule to the previews.
  Run each preview's `start.mjs css` with `--history` set to a scratchpad file, so the
  project history records only the builder's run of the pick.
  Write the picked `--palette` and `--type` into DESIGN.md; the builder uses them in place of
  its own deal. Inline, no fanout; the mockup has no Gate 0 and no round, so the shared
  cap of three stays as it is.
- **Dispatch**: worker dispatch (built-in mod path, else hc, else tmux) goes through `using-tmux-agent-tools`; worker
  prompts follow the trunk's Delegation section. Use tiers from `model-dispatch`
  §4–§5, reviewer independence §6. Fanout and dialogue need the user's exact
  authorization. Worker-prompt addendum: "DESIGN CONTEXT: read
  `{repo}/DESIGN.md` first; conform to its tokens. SKILL: read and follow
  `{member SKILL.md}` first."
- **Loop topology**: the builder is a persistent worker; BLOCK findings go
  back to the SAME builder. A reviewer is never the builder; a fix re-check
  goes back to the same reviewer (judgment-rubrics §4).
- **Diagram motion** (overrides a member's opt-in gate, never its mechanism):
  a DG-HOUSE diagram whose story IS direction (data flow, architecture,
  dependency, deployment) ships motion: mode `loop`, one `aria-hidden` flow
  token, cycle 3 s or more, no playback controls; `reveal` + path draw only
  when the ORDER of hops carries meaning; `step` only for teaching. Every
  other type (ER, quadrant, bar, Venn) is `none`. A DG-REPO diagram keeps its
  own viewer. Static-first binds both: rule `artifacts-rules` §Diagram.
- **HTML first**: every diagram and visual deliverable is one self-contained
  `.html`; `svg`/`png` are exported from it. A mermaid fence only when the
  user asks or the consuming tool is text-only.
- **References, advisory only** (any stage may query, none owns direction):
  namethatui.com for component names; prompt-motion.com and
  skillry.dev/ai-videos pair each animation with its prompt.

### Executors

Delegable stages are the heavy ones: a build beyond a small scope, and every
review. Constraint loading and small scoped edits stay inline.

| Stage | Executor |
|---|---|
| Route, judge, integrate, talk to the user | Main session |
| Direction (Q2) | Inline, main session; persists to DESIGN.md |
| Build, non-trivial | Persistent worker (built-in mod path, else hc, else tmux): the model the chosen row names, `claude` otherwise; inline only for a small scoped edit |
| Pipeline D: compare N module shapes | Parallel in-process sub-agents, judged against PD-DEPTH |
| First review | A fresh one-shot (tier per `model-dispatch` §4); fix re-checks go to the same reviewer |
| Specialists, DESIGN.md upkeep | Inline |

Defaults: DESIGN.md at `{repo}/DESIGN.md` unless a docs convention exists;
Gate 0 viewports desktop + mobile for any responsive deliverable; `cli` for
delegated stages per `model-dispatch` §4 unless the repo's CLAUDE.md says.

### Quality loop — no pipeline ends at "built"

**Gate 0, fail-closed:** the reviewer records build identity (hash or
commit), artifact path or URL, screenshot paths, viewports, full page and
uncropped. Desktop AND mobile for responsive work. Missing, stale or cropped
evidence → UNCONFIRMED → overall BLOCK; never PASS on code-only review. A
DESIGN.md-only deliverable records file hash or commit instead; the moment a
render exists, the full contract applies. Scroll the page before a full-page
capture so lazy images load. The design task that produced the render is the request for
this capture; no render, no browser. Choose the screenshot tool by host capability:
`codex-cu` where it runs, else `agent-browser` (`references/map.md` §drive a
browser). A headless screenshot is denied. A worker that cannot take a
screenshot hands Gate 0 back to the main session.

**Quality bar:** award level — work that could win at Awwwards, the Webby
Awards, or FWA. "Correct and clean" is not the bar.

**Review order (the human is last):**
1. Internal: the builder checks the render against the bar, then runs up to 3
   critique rounds with `advisor` or an opus/sonnet one-shot, fixing between
   rounds; stop when a round finds nothing that moves the work toward the
   bar. An authority that ships its own look-and-fix rounds (DIR-WEB)
   supplies these; add none of yours. Its rounds, its meter-repair reruns,
   REV-WEB fixes and the fix rounds below share ONE cap of three; a BLOCK or
   a new reviewer never resets it.
2. External, by difficulty: one fresh CLI reviewer (`consensus-gate`,
   `args.cli`) for hard work — a new visual direction, complex interaction or
   motion, high stakes — or when internal rounds split. State why you added
   or skipped it.
3. The user, with the Gate 0 evidence bundle.
Each round finds a gap to the bar or stops.

**Rubric, in order:** 1. The slop test — the authority's audit rubric at the
bar above; generic gradient hero, emoji bullets, card-grid sameness, or
taglines and helper text the layout should make unnecessary (units, time
window, source, status and error text stay) = BLOCK regardless of
correctness, and so does a render that is clean but not award-level. If the
authority ships no usable checklist, use REV-WEB's slop test. 2. Prose
discipline. 3. DESIGN.md conformance. 4. The stage's frozen ACCEPTANCE.

**BLOCK** only on a rubric item or a frozen ACCEPTANCE line. Accessibility
polish no ACCEPTANCE line names is a NOTE: list it, do not BLOCK, do not open
a fix round. Only NOTEs → `VERDICT: PASS`.

**Form submit:** ACCEPTANCE names two lines. After a failure, the form keeps the filled
input. Each error that belongs to a field links to that field. Verify with one real failure
path.

**Report contract:** per item PASS / FAIL / UNCONFIRMED + one-line reason;
findings tagged persistent/new/regression/evidence-gap; all blockers in one
pass; final line exactly `VERDICT: PASS` or `VERDICT: BLOCK`, quoted in your
report. A report without the `VERDICT:` line → ask the SAME reviewer for that
line; never spawn another reviewer for it.

**Rounds:** BLOCK → the same builder fixes → the same reviewer re-audits.
After two fix rounds (inside the shared cap), route by cause: same-root
failures + wrong-direction signals (rule `judgment-rubrics` §4) → back to
direction · evidence gap → repair the evidence path, re-audit · new or
regression → triage separately · otherwise → stop and ask the user with the
failure trail. PASS → write the final tokens into DESIGN.md and report with
the evidence bundle. "Built and audited: PASS" is a done claim; "built" is not.

**Polish / Operate mode:** the first rendered build goes to the USER
(URL or screenshot, desktop + mobile) before any reviewer. Direction is the
user's call; the reviewer checks the accepted direction. One round, not a loop.

## Member table

The only place a design member is chosen. Edit rules: trunk §Changing the
tree. `recheck` = the fact that makes the row stale, not a new winner.
When comparing a DIR-WEB candidate with the current member, run both in fresh sessions on
the same frozen brief, assets, model and DESIGN.md, and compare the same pages on desktop
and mobile against the slop test. A REV-WEB candidate audits the same frozen build.

| id | question | when | choice | evidence | date | recheck | class |
|---|---|---|---|---|---|---|---|
| RES-UI | Q2 research | A UI question before building: how the best products, components and docs solve a component, pattern, flow or interaction | `ui-research` (one recommendation with exact values, or a handoff prompt); it feeds DIR-WEB or DIR-NATIVE and never owns the look | Owner added to the lock 2026-12-19 (cce63ea) | 2026-12-19 | absent from the lock | owner |
| DIR-WEB | Q2 | A new web page or web app screen | `design-taste-frontend` (Taste v2), built on a Sonnet worker. State the token budget first; up to its max of 3 look-and-fix rounds by default (owner ruling 2026-10-30) | Owner ruling 2026-10-23 (lint 0 FAIL 0 WARN) | 2026-10-23 | absent from the lock, or a render it passed fails REV-WEB's slop test twice | owner |
| REV-WEB | Q2 review | After a DIR-WEB build | `impeccable` audit, then polish; it reviews, it does not reset direction | Owner ruling 2026-10-23; community order Taste → impeccable | 2026-10-23 | absent from the lock | owner |
| DIR-NATIVE | Q2 | Native iOS/Android screen, existing interface (audit first), DESIGN.md | `impeccable` | Owner ruling 2026-10-23 | 2026-10-23 | absent from the lock | owner |
| DG-HOUSE | Q1 | Any diagram | `diagram-design` (house style; mermaid, draw.io, excalidraw import; PNG/SVG export). It self-triggers: when another row owns the diagram, say so in the plan | former design router, 2026-10-13 | 2026-10-23 | absent from the lock | mechanical |
| PD-DEPTH | Q1, Q5 | Module, API or domain shape | inline deep-module criteria; `domain-modeling` for terms and ADRs; applied inline as judging criteria | design router | 2026-10-23 | absent from the lock | mechanical |
| SP-MOTION | Q3 | UI motion or gesture | `apple-design` (springs, gestures, interruptible motion) | design router | 2026-10-23 | absent from the lock | mechanical |
| SP-CHART | Q3 | Any chart, stat tile or dashboard layout | `dataviz` (bundled); if it does not resolve, chart inline and say so | design router | 2026-10-23 | not in this turn's listing | mechanical |
| SP-ARTIFACT | Q3 | Publishing any Artifact page | `artifact-design` (bundled), mandatory; `artifact-capabilities` only if the page calls connectors | design router | 2026-10-23 | not in this turn's listing | mechanical |

## Page preset

When building or redesigning a page, combine these roles without stacking visual authorities:

- **Spine**: `using-decision-tree` 16-framework loop (root cause -> breakdown -> options -> risk -> build -> verify -> review).
- **Anti-overengineering**: kernel minimalism (no unrequested abstractions, compatibility shims, or extra layers).
- **Diagrams**: `diagram-design` (`DG-HOUSE`).
- **Prior art (before the visual authority, when the UI question is open)**: `ui-research` (`RES-UI`).
- **Visual authority (single owner, never stacked)**: `design-taste-frontend` for a new web page (reviewed by `impeccable`), OR `impeccable` for an existing UI, native screen, or `DESIGN.md`; apply `apple-design` (`SP-MOTION`) only as a motion/gesture overlay when needed.
- **Charts**: `dataviz` (`SP-CHART`, bundled if available; else chart inline and say so).
- **Copy**: `stop-slop`.
- **Mobile web UI**: accept it by native feel on a phone (touch response, scroll, sheets, keyboard,
  safe areas), not by a desktop screenshot.

## Web craft overlay

Apply this overlay whenever you create or change a web deliverable: a page, an app
screen, an Artifact, a dashboard, a chart, or an edit to an existing web interface.
Apply it to the parts you add or change. Do not sweep past work for it.
The user's brief and the project's design system take priority. Keep the
existing direction and review authority.

- Never use Instrument Serif, Space Grotesk, or Bricolage Grotesque, even when
  the authority's library deals one. Use one only when the user names it.
  No negative letter-spacing on body text or headings. Under DIR-WEB, set the printed
  `--display-tracking` and, if present, `--display-tracking-xl` to 0. Keep the rest of
  the `:root` block as printed. Override any remaining negative letter-spacing on body
  text or headings in the page CSS, an exception to the member's page-CSS limit; never
  edit the kit's files. The direction stage writes every applicable rule from this overlay
  (fonts, tracking, decoration removal, border/radius, chevron, scale/motion) into DESIGN.md,
  because a delegated builder reads only the member and DESIGN.md.
- Remove labels, italics, separators, borders, shadows, and explanatory copy
  that carry no information. Keep real data labels, units, and control hints.
- Use consistent border weights. For rounded nested surfaces, use
  inner radius = max(0, outer radius - inset) as the starting geometry.
  Check the rendered corners where border width changes the visible inset.
- No dropdown chevron on buttons or menu triggers. The only exception is the
  indicator of a native `<select>`. Keep keyboard access and an accessible name.
- Check the heading scale, body size, and motion against the content and
  the design system. Do not add a fourth size or another reveal without a use.
- Record each applicable item and its screenshot evidence in the existing
  critique. Keep the shared round cap; do not add an inspector or a new gate.
