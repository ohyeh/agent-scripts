---
name: writing-artifacts
description: Use when the user wants an incident, decision, problem or idea explained in a document or page. Prepare the text for the intended reader and hand visual rendering to using-decision-tree. Skip for code-only changes.
---

# writing-artifacts

Use the stages below. Read a specialist's SKILL.md only when selected.

## Stage 0 — frame

Identify the subject, reader, purpose and output format from the request.
Keep only details the audience needs. Omit internal deliberations and private
context the user did not intend to share. Use the format decision in
`using-decision-tree/references/design.md` when available. Otherwise preserve
the requested format and use plain text for a simple answer.

**Reader preset — ELI5:** "explain like I'm five", "dead simple", "完全外行"
pins READER = knows nothing about the domain and favors explanations with
big pictures and few words. Simplify the language, never the facts: no jargon
without a grounded term, no "simply/just/obviously".

**Genre branch, decided here:** in-repo SOFTWARE documentation (README, API
docs, tutorials, how-to guides — anything living under the repo) swaps the
structure stage for `documentation-writing` when available. Otherwise follow
the repo's location and linking conventions and use Stage 2.
Everything else — problem writeups, incidents, decisions, long-form prose —
takes the default line below.

## Stage 1 — mine (diverge)

List everything known about the subject before any structure: evidence,
timeline, claims with a one-line reason, half-thoughts. Name each unknown
instead of writing around it. State the central idea in the reader's terms.
For an unsettled idea, compare distinct interpretations inline. Use `adhd`
only when available and parallel work is authorized.

## Stage 2 — structure (converge)

1. Ground before you lean. Fix what the READER brings (prerequisites); every
   other concept must be introduced by an earlier section before a later one
   uses it. Keep a running grounded list. When a section needs an ungrounded
   concept, add a grounding section before it or make the concept a
   prerequisite.
2. Draft 2–3 openings, each a different angle; pick the one that fits the
   READER and name the pick in the Stage 5 report.
3. Order the rest by "what does the reader need next?". Cut a section that
   lands no new point; leftover material is fine.

Co-writing section by section (the user picks the opening and each block) runs
only when the user asks for it.

## Stage 3 — tighten

Cut filler and repeated claims. Keep qualifications that reflect the evidence.
Use `stop-slop` when available for a dedicated prose edit.

## Stage 4 — render (format branch)

- `md` / plain prose → deliver the tightened text directly; done.
- `html` page / Artifact / diagram / image → hand the FINISHED TEXT to
  `using-decision-tree` (design branch) as the content contract and let IT compose the
  pipeline (it owns authority selection, imagegen delegation, and the
  screenshot-evidence quality loop). Never style inline yourself; the text is
  frozen content by this point — design changes layout, not wording.

## Stage 5 — report the edit (in the turn, not in the artifact)

After delivering, add at most five lines naming what changed and why. One
line per edit class, not per sentence: the jargon you grounded, the
assumption you made explicit, the structure you reordered, what you cut.
Name the problem, not the prettier wording.

When the input was EXISTING text, each line is `before → after`, quoting the
shortest fragment that carries the problem. When the text is new, drop the
`before` half and report what you cut and why.

This report never enters the artifact.

## Boundaries

- Words first, pixels second: never enter Stage 4 with an untightened draft —
  redesigning slop produces well-dressed slop.
- One pass back is allowed: if rendering reveals a structural hole (a section
  that can't be visualized because it was never actually explained), return
  to Stage 2 for THAT section only, then re-render.
- This skill owns written deliverables about a subject — prose AND in-repo
  software docs (the genre branch in Stage 0 picks the structure station).
  A plan page from a discussion → build it directly under `artifacts-rules`
  (Plan page).

## Exit

When the draft is tight, start the design branch of `using-decision-tree` in the same turn to render it. The loop closes when the user has the file or the link. Stop instead at a kernel hard-stop or the edge of the authorized scope.
