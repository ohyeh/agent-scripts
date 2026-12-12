# Artifacts Rules

This file holds only what an agent does not do by default. Generic craft
(diagram form by the reader's question, legible labels,
`prefers-reduced-motion`) is not repeated here. The pipeline and quality loop
live in skill `using-decision-tree` (design branch).

## Pick the format by size

- A trivial one-step reply, or the user asks for text → prose or `md`.
- Introducing or explaining a concept, plan, or change → a visual row below,
  diagram by default.
- Many items, numbers, or statuses the reader scans and compares (more than
  five rows of metrics, or several parallel sections) → a dashboard.
- Structure, flow, timelines, comparisons, or relationships → a diagram
  (operator-defaults Diagram-first), unless the answer is a trivial one-step
  reply or the user asks for text.
- Order of steps or change over time is the point → motion.
- Motion that does not carry order or change is decoration: leave it out.
- Do this without being asked. The user should not have to request the page.

## Claude Artifact types (Claude Code only)

- Discover the types live: Artifact `list scope:"types"`.
- Start one with `quickstart`, then follow the type's own instructions.
- `Dashboard` → metrics, KPIs, status, comparisons. Every number shows its
  source.
- When a tracked row changes status (commit, release, user ruling), update the
  dashboard dataset in the same turn.
- A page that cites the old status is a defect.
- Read and update static page notes and the backlog source in that turn too;
  a new dataset does not refresh static prose.
- `Motion` → animated explainer, walkthrough, demo video, motion graphic;
  exports MP4.
- Verify motion with frames at the start, middle, and end.
- Load `artifact-design` before you publish; load `dataviz` before any chart.
- Follow the design branch's format decision. Keep required interaction and
  exports. If a tool is absent, verify the alternative at the same boundary.

## HTML page

- Design authority, in this order: the user's explicit instructions → the
  project's design system and conventions → the subject and audience → your
  own judgment.
- One self-contained file: inline CSS and JS, no external services, every
  control keyboard-operable.
- Redact employee names, IDs, and local paths before delivering an exported HTML or PDF.
- Originality check before delivery: swap the subject for a neighboring topic.
- If the same visual still fits just as well, it is generic: revise the
  composition, type, color, or interaction.
- Open it at a wide and a narrow width, exercise the controls, read the
  console, and fix clipping, overlap, and overflow.
- Return the absolute path and one line on the visual and interaction choices.
- A page served on this host for someone not on this machine: give the tailnet
  URL that already serves it, opened by you first; never hand `localhost`.
- Do not run `tailscale serve` unless the user asks, since that publishes a
  port; with no existing route, report the limit.
- Dashboards and status pages: show drafts and pending items apart from
  actions already done outside the page.
- A done action carries the real action and its read-back evidence.
- Plan page: keep the source's commitments recognizable; separate decisions,
  assumptions, and open questions.
- Add no timeline, progress percentage, status badge, or summary that the
  source does not support.
- Show sequence only where a dependency is real.
- List each structural interpretation you introduced.

## Diagram

- Owner: the diagram rows of skill `using-decision-tree` (design branch).
- More than about nine nodes → split into an overview and a detail diagram.
- Each relation drawn from source text points back to that text or trace.
- Do not add an edge the source does not support to improve the layout.
- State what an arrow means: order, data flow, or cause.
- Do not draw a time sequence as cause.
- Which diagrams animate, and how: skill `using-decision-tree`, design branch
  §Contracts.
- Static first: with JS off, in reduced motion, in print, and in every export,
  the complete labeled figure is visible.
- Exception only where a member row of the design branch states one.

## Motion in an interface

- For a UI or motion decision, attach an image or a readable, slowed video.
- Caption the video with what changes and the frame time; prose alone is not a
  visual choice.
- Use skill `apple-design`. Respond on pointer-down, not on release.
- Start every animation from the current on-screen value, never the target
  value.
- Every animation can be grabbed and reversed mid-flight.

## Charts

- Chart.js: wrap each `<canvas>` in a parent with a fixed height
  (`position:relative;height:NNNpx`).
- With `responsive:true`, `maintainAspectRatio:false`, and no parent height,
  ResizeObserver grows the chart until the browser hangs.
- Plot only the user's real data. Never invent a number to fill a chart.

## Quality

- An ugly or generic visual is a BLOCK, not a finished stage.
- Run the quality loop in `using-decision-tree`, design branch: screenshot
  evidence, desktop and mobile. Target the level of an Awwwards, Webby Awards,
  or FWA winner. The loop's own stop rule still applies.
