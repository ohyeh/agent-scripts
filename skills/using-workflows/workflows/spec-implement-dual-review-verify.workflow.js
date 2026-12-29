// Reusable recipe: implement a spec, review the change through the review ladder
// (model-dispatch.md §Review ladder), then verify with concrete commands.
// Generalized from the one-off `jenkins-cli-build` / `-trigger-cli` / `-iap-finalize`
// session workflows (standard-portal-app) — they were three instances of this same skeleton.
// Cross-project: fully parameterized via `args`. No hardcoded spec/paths.
// Run it once per PR/push checkpoint on the accumulated change, not once per slice; between
// slices run only the verify commands (model-dispatch.md §Review ladder "When").
//
// Invoke reliably via absolute scriptPath (independent of discovery/name):
//   Workflow({ scriptPath: ".claude/workflows/spec-implement-dual-review-verify.workflow.js", args: {
//     repoPath:  "/abs/path/to/repo",
//     spec:      "Full implementation spec (multi-line): what file to write/edit, style to match, exact behavior...",
//     targetFile:"scripts/foo/bar.sh",            // optional: file under review (repo-relative or absolute)
//     reviewFocus:"bash quoting under set -euo pipefail, curl error handling, edge cases",  // optional
//     verifyCommands: [                            // optional: the L0 checks, run when the tree changed since the last green L0 (Finalize reuses the last run)
//       "bash -n scripts/foo/bar.sh",
//       "shellcheck scripts/foo/bar.sh",
//       "./scripts/foo/bar.sh --help"
//     ],
//     model: "opus",                               // optional, implementer/fixer model (default opus; 'sonnet' allowed HERE only — implementation)
//     effort: "medium",                            // optional, implementer effort (default medium; high when the task needs it)
//     l2: true,                                    // optional: run L2 after L1 converges (default off; owner 2026-11-06 「他是選填 不是必須」)
//     reviewEffort: "high",                        // optional, L2 effort: high|xhigh|max (default high)
//     maxReviewRounds: 3,                          // optional, L2 rounds, integer 1–3 (L1 2 is fixed)
//     luna: true,                                  // optional: add gpt-6-luna to L1 as a substitute seat (default off)
//     toolkit: ["silent-failure-hunter"],          // optional pr-review-toolkit agents that join L1 round 1 (default all
//                                                  // four: + pr-test-analyzer, type-design-analyzer, comment-analyzer;
//                                                  // [] skips the step)
//     timeoutSec: 1200, slug: "c1",                // optional: Luna run timeout; snapshot dir name
//   }})
//
// REVIEW LADDER (the Review phase). Each layer loops to convergence before the next starts
// (owner 2026-11-06: 「l0 l0 l0 l1 l1 l1」):
//   L0  verifyCommands + a manifest hash (HEAD, `git diff HEAD`, untracked files), run only when the tree
//       changed since the last green L0 (a fix sets it dirty); negativeCases run once, in the first L0, since
//       they test the old code. A failing check goes to the fixer first; a manifest change during a round voids it.
//       L0 is agent-reported: recipes have no shell (see NOTE below), so a sonnet agent runs the commands and fills rc.
//   L1  pr-review-toolkit:code-reviewer on sonnet high (+ gpt-6-luna xhigh when args.luna), adversarial,
//       ≤2 rounds. Round 1 also seats the pr-review-toolkit agents (args.toolkit), in parallel, so one fix
//       answers both. Without args.l2, an L1 round with 0 Critical/Major passes the change.
//   L2  opt-in (args.l2: true): pr-review-toolkit:code-reviewer on opus at reviewEffort. args.l2Model: 'fable'
//       (best tier; pass it only when the user approved that seat for this task, model-dispatch.md §Tiers)
//       runs fable medium first, opus if fable fails; ≤maxReviewRounds. No L3: still blocking after the last L2 round → stop,
//       needsUser. One finding ledger runs through every round and layer; the
//       implementer model fixes under the fixer contract (_lib/worker-doctrine.md §7–§9).
//
// PRESET — build from a frozen consensus plan (proven: build-smcs1498-from-frozen-plan).
// When a plan.md already passed consensus (e.g. via plan-pipeline / feature-plan-consensus),
// the spec arg is a PLAN POINTER, not a rewrite:
//   spec: `Implement the frozen plan at ${planPath}. Read it FULLY first; it is the
//          authoritative, consensus-passed spec. Follow its exact file targets, behavior,
//          and verification steps. Key invariants: <top 3-6 restated inline as a drift
//          guard>. Truth = source code and real command output, not memory. Do not modify
//          unrelated files.`
//   verifyCommands: exactly the plan's own verification steps (e.g. analyzer + targeted tests).
// Restating the key invariants inline matters: it protects against the implementer skimming
// the plan file, at ~10 lines' cost. Wrapper shape: an 18-line thin workflow that just calls
// this recipe — no need to save those shells; write them ad hoc.
// A review layer with no reviewer left (L2 agent null, or every L1 or TK seat failed) ABORTS at the
// review stage — no silent degradation (P2-A5). A failed L1/TK seat is a logged warning.
// MODEL POLICY: implementer/fixer = `model` (sonnet allowed here only); L1 sonnet is review-only
// (user ruling 2026-10-09); L2 (opus; fable on args.l2Model) and the finalizer never run below opus tier.
//
// NOTE: workflow scripts have no FS/shell — only agents do. All file work happens inside agent() prompts.
// NESTING: this is a mid-level stage — do NOT call workflow() here (1-level nesting cap).

export const meta = {
  name: 'spec-implement-dual-review-verify',
  description: 'Implement a spec, review it through the ladder (L0 → sonnet code-reviewer + pr-review-toolkit seats, each layer to convergence → optional opus L2; still blocking → ask the user), verify (param via args)',
  whenToUse: 'When a written spec must become code with laddered independent review and command-verified evidence — the main build pipeline. When a consensus-frozen plan.md already exists, pass a plan POINTER as the spec (see the frozen-plan preset in the header).',
  phases: [
    { title: 'Implement', detail: 'write/edit the target per spec', model: 'opus' },
    { title: 'Review', detail: 'review ladder: L0 → sonnet code-reviewer + toolkit seats → optional opus L2' },
    { title: 'Finalize', detail: 'reuse the last agent-reported L0 run and classify deviations; no further edits' },
  ],
}

const a = typeof args === 'string' ? (() => { try { return JSON.parse(args) } catch { return {} } })() : (args || {})
for (const k of ['repoPath', 'spec']) if (!a[k]) return { aborted: true, reason: `missing arg: ${k}` }
if (a.cli != null) return { aborted: true, reason: 'cli is not a reviewer here any more: the review ladder picks the reviewers (model-dispatch.md §Review ladder); drop cli' }
if (a.maxReviewRounds != null && !(Number.isInteger(a.maxReviewRounds) && a.maxReviewRounds >= 1 && a.maxReviewRounds <= 3)) return { aborted: true, reason: 'invalid arg: maxReviewRounds must be an integer 1–3 (L2 rounds)' }
if (a.reviewEffort != null && !['high', 'xhigh', 'max'].includes(a.reviewEffort)) return { aborted: true, reason: 'invalid arg: reviewEffort must be high|xhigh|max (L2 is opus high+)' }
if (a.l2Model != null && a.l2Model !== 'fable') return { aborted: true, reason: "invalid arg: l2Model must be 'fable' or absent (default opus)" }
if (a.l1Lenses != null) return { aborted: true, reason: 'l1Lenses is gone: the toolkit agents run once as the TK step; pass toolkit' }
const TK_OK = ['silent-failure-hunter', 'pr-test-analyzer', 'type-design-analyzer', 'comment-analyzer']
// 2026-10-11: toolkit lenses inside L1 reran every L1 round (80% of toolkit spend); one TK pass gives the full report
const toolkit = a.toolkit ?? TK_OK
if (a.luna != null && typeof a.luna !== 'boolean') return { aborted: true, reason: 'invalid arg: luna must be a boolean' }
if (!Array.isArray(toolkit) || toolkit.some(l => !TK_OK.includes(l))) return { aborted: true, reason: `invalid arg: toolkit must be a subset of ${TK_OK.join(', ')}` }

const repo = a.repoPath
const model = a.model || 'opus'     // IMPLEMENTER / FIXER model only ('sonnet' permitted here)
const effort = a.effort || 'medium'  // implementer effort (default and floor: opus medium)
const reviewEffort = a.reviewEffort || 'high'
const maxRounds = a.maxReviewRounds || 3
const v = (a.verification && typeof a.verification === 'object') ? a.verification : {}
const timeout = Number.isInteger(a.timeoutSec) ? a.timeoutSec : (Number.isInteger(v.timeoutSec) ? v.timeoutSec : 1200)
// Official agent() opts, listed on every call. Both default OFF:
// No isolation: every agent() would get its own checkout, so drafter, fixer, L0 and reviewers would not
// see one another's edits. The ladder runs on one live tree.
if (a.isolation != null) return { aborted: true, reason: 'isolation is not supported: the review ladder needs every agent on the same live tree' }
const agentType = a.agentType || undefined  // implementer/fixer/finalizer only; reviewers use their toolkit agent types
// POSIX-safe single-quote: wraps in '...' and renders embedded ' as '\'' so any repo path is safe.
const shellQuote = (s) => "'" + String(s).replace(/'/g, "'\\''") + "'"
const R = shellQuote(repo)
const snapDir = `/tmp/spec-implement-${String(a.slug || 'change').replace(/[^a-zA-Z0-9._-]/g, '_')}`
// The change under review, as one text: tracked diff plus every untracked file as a new-file diff.
const CHANGE = `{ git -C ${R} diff HEAD; git -C ${R} ls-files -o --exclude-standard | while IFS= read -r f; do git -C ${R} diff --no-index /dev/null "$f"; done; }`
const MANIFEST = `{ git -C ${R} rev-parse HEAD; ${CHANGE}; } 2>/dev/null | shasum -a 256`
const hex = s => String(s || '').slice(0, 64)   // shasum prints "<hex>  -"; a seat may drop the suffix (7 of 20 Luna verdicts did)
const target = a.targetFile ? `\nTarget file: ${a.targetFile}` : ''
const focus = a.reviewFocus || 'correctness, error handling, edge cases, anything that could silently corrupt state or data'
const verifyCommands = Array.isArray(a.verifyCommands) ? a.verifyCommands : (Array.isArray(v.verifyCommands) ? v.verifyCommands : [])
const negativeCases = Array.isArray(a.negativeCases) ? a.negativeCases : (Array.isArray(v.negativeCases) ? v.negativeCases : [])
const sources = Array.isArray(a.sources) ? a.sources : (Array.isArray(v.sources) ? v.sources : [])
const SOURCES_HASH = sources.length ? `(cd ${R} && shasum -a 256 ${sources.map(shellQuote).join(' ')})` : ''
const PERL_TIMEOUT = 'perl -e \'my $t=shift; my $p=fork; if(!$p){setpgrp(0,0); exec @ARGV; exit 127} $SIG{ALRM}=sub{kill "KILL",-$p; waitpid $p,0; exit 142}; alarm $t; waitpid $p,0; exit($? & 127 ? 128+($? & 127) : $?>>8)\''
const wrapTimeout = (cmd) => `${PERL_TIMEOUT} ${timeout} bash -c ${shellQuote(cmd)}`
const normNeg = negativeCases.map((c, idx) => {
  const obj = typeof c === 'string' ? { command: c } : (c || {})
  const expectedExit = Number.isInteger(obj.expectedExit) ? obj.expectedExit : 1
  const cmd = obj.command || ''
  return {
    name: obj.name || `neg-${idx + 1}`,
    command: cmd,
    expectedExit,
    wrapped: wrapTimeout(cmd),
  }
})

const SPEC = `Repo: ${repo}.${target}\n\nSPEC:\n${a.spec}`

// _lib/worker-doctrine.md §7/§8, kept byte-close (scripts cannot import).
const REVIEWER_CONTRACT = 'ADVERSARIAL REVIEW. Assume the work is wrong until the evidence says otherwise. Round 1: list EVERY finding now, in one pass; a finding held back for a later round counts as a miss. Each finding: stable id, file:line or command output, severity Critical|Major|Minor, why it is wrong, the concrete fix, the check that proves the fix. A finding without evidence is dropped. Round 2+: you get the finding ledger and the before/after diff of the fix. Report (a) each ledger finding: resolved (with evidence) or still open (not_fixed | partly), and adjudicate every fixer rejection; (b) NEW defects. Mark a new defect fix_caused=true only when the diff shows the fix caused it; a new defect the fix did not cause is a round-1 miss. Read-only: do not edit files or run build, test, lint or any command that writes into the tree; the L0 output you are given is the check evidence. PASS only with 0 Critical and 0 Major open.'
const FIXER_CONTRACT = 'Address EVERY Critical and Major finding in this pass: fix it at the root cause, or reject it with evidence (file:line / command output). Fix a Minor only when the edit is small and stays in lines you already touch; otherwise mark it deferred with a one-line reason. Never skip one silently, and never mark an unfixed Minor rejected. No surface bypass: no special case, disabled check, weakened test, or suppressed error to make a finding go away. Finish the whole task in scope, not the smallest patch: "surgical" limits WHERE you edit, never WHAT you finish. Before you hand back, run the narrowest check that covers your edit and quote its output; L0 runs the full checks after you. Report per finding: id, fixed | rejected | deferred, evidence.'

const FIX = { type: 'object', additionalProperties: false, required: ['ok', 'summary', 'actions'],
  properties: {
    ok: { type: 'boolean' }, summary: { type: 'string' },
    actions: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['id', 'action', 'evidence'],
      properties: { id: { type: 'string' }, action: { type: 'string', enum: ['fixed', 'rejected', 'deferred'] }, evidence: { type: 'string' } } } },
  } }
const L0 = { type: 'object', additionalProperties: false, required: ['manifest', 'rc', 'output', 'sources_before', 'sources_after', 'negative_ok', 'negative_exits', 'timed_out'],
  properties: {
    manifest: { type: 'string' }, rc: { type: 'integer' }, output: { type: 'string', description: 'last 40 lines, verbatim' },
    sources_before: { type: 'string', description: 'sha256 of each sources file before running checks (empty if no sources)' },
    sources_after: { type: 'string', description: 'sha256 of each sources file after running checks (empty if no sources)' },
    negative_ok: { type: 'boolean', description: 'true iff every negativeCases entry exited with its exact expectedExit' },
    negative_exits: { type: 'array', items: { type: 'integer' }, description: 'actual exit code of each negativeCases command in order' },
    timed_out: { type: 'boolean', description: 'true iff any command exited 142 (SIGALRM timeout)' },
  } }
const FINDING = { type: 'object', additionalProperties: false, required: ['id', 'severity', 'status', 'issue', 'evidence', 'fix', 'check'],
  properties: {
    id: { type: 'string', description: 'the ledger id for a known finding; any new id for a new one' },
    severity: { type: 'string', enum: ['Critical', 'Major', 'Minor'] },
    status: { type: 'string', enum: ['new', 'not_fixed', 'partly'] },
    issue: { type: 'string' }, evidence: { type: 'string', description: 'file:line or real command output' },
    fix: { type: 'string' }, check: { type: 'string', description: 'the check that proves the fix' },
    fix_caused: { type: 'boolean', description: 'new findings only: true when the before/after diff shows the last fix caused it' },
  } }
const VERDICT = { type: 'object', additionalProperties: false, required: ['manifest_start', 'manifest_end', 'open', 'resolved', 'summary'],
  properties: {
    manifest_start: { type: 'string', description: 'the manifest command output before you read anything' },
    manifest_end: { type: 'string', description: 'the manifest command output after your review' },
    open: { type: 'array', items: FINDING, description: 'every finding still open, known or new' },
    resolved: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['id', 'evidence'],
      properties: { id: { type: 'string' }, evidence: { type: 'string' } } } },
    summary: { type: 'string' },
  } }
const LUNA = { type: 'object', additionalProperties: false, required: ['ran', 'error'],
  properties: { ran: { type: 'boolean' }, error: { type: 'string' }, verdict: VERDICT } }

phase('Implement')
// Freeze the verification sources digest ONCE before any implementer/fixer runs; every L0 round checks against this frozen baseline.
let frozenSourcesDigest = ''
if (SOURCES_HASH) {
  const base = await agent(
    `In repo ${repo}: freeze the verification sources digest BEFORE implementation. Do not edit any file. Run \`${SOURCES_HASH}\`; return rc = its exit code and sources_baseline = its verbatim output.`,
    { label: 'freeze-sources', phase: 'Implement', model: 'sonnet', effort: 'low', agentType, schema: { type: 'object', additionalProperties: false, required: ['rc', 'sources_baseline'], properties: { rc: { type: 'integer' }, sources_baseline: { type: 'string' } } } }
  )
  if (!base || base.rc !== 0 || !String(base.sources_baseline || '').trim()) {
    return { aborted: true, stage: 'implement', reason: 'failed to freeze verification sources digest before implementation' }
  }
  frozenSourcesDigest = String(base.sources_baseline).trim()
}
const impl = await agent(
  `You are implementing per the spec below. Use the Write/Edit tools to make the change in the repo, then make any produced script executable if applicable. Finish the whole spec; do not add features beyond it and do not modify unrelated files. Do NOT commit: the review ladder reviews the uncommitted change.\n${SPEC}`,
  { label: 'implement', phase: 'Implement', model, effort, agentType }
)
if (!impl) return { aborted: true, stage: 'implement', reason: 'implementation agent failed (returned null) — nothing to review' }
log('implementation done, starting the review ladder')

phase('Review')
// Each layer loops to convergence before the next starts (owner 2026-11-06: 「l0 l0 l0 l1 l1 l1」). The toolkit seats review in
// L1 round 1 beside code-reviewer, so one fix answers both. L2 is opt-in (owner 2026-11-06: 「他是選填 不是必須」).
const useL2 = a.l2 === true
const LADDER = [
  { tier: 'L1', max: 2, freezes: !useL2 },
  ...(useL2 ? [{ tier: 'L2', max: maxRounds, freezes: true }] : []),   // last layer: no L3 (user ruling 2026-10-16)
]
const BLOCKING = f => f.severity !== 'Minor'
const runL0 = (n, withNeg) => agent(
  `In repo ${repo}: deterministic L0 before a review round. Do not edit any file.\n` +
  `0. ${SOURCES_HASH ? `Record sources_before = the verbatim output of \`${SOURCES_HASH}\`. It must match the pre-implementation frozen baseline:\n${frozenSourcesDigest}` : 'No sources were given: set sources_before = "".'}\n` +
  `1. ${verifyCommands.length ? `Run each wrapped verify command below in order, stopping at the first non-zero exit (each command is wrapped with a process-group perl alarm ${timeout}s; exit 142 = TIMEOUT):\n${verifyCommands.map(c => `  - ${wrapTimeout(c)}`).join('\n')}\nIf any command exits 142, set timed_out = true, rc = 142, and prepend "TIMEOUT (exit 142)" to output. Otherwise timed_out = false and rc = the first non-zero exit code, or 0; output = the last 40 lines verbatim.` : `No verifyCommands were given: choose and run the narrowest relevant checks wrapped with \`${PERL_TIMEOUT} ${timeout} bash -c '<cmd>'\` that write nothing into the repo; exit 142 = TIMEOUT (set timed_out = true, rc = 142); otherwise timed_out = false, rc = the first non-zero exit code, or 0.`}\n` +
  `2. ${withNeg ? `Run each wrapped negativeCases command below and record its actual exit code in negative_exits[] in order:\n${normNeg.map(n => `  - [${n.name}] (expectedExit=${n.expectedExit}): ${n.wrapped}`).join('\n')}\nFor each entry: exit 142 = TIMEOUT (set timed_out = true, negative_ok = false, rc = 142); exit 126 or 127 or any exit != expectedExit = ERROR (set negative_ok = false, rc = 1). Set negative_ok = true ONLY if every entry exited with its exact expectedExit.` : 'No negativeCases were given: set negative_exits = [] and negative_ok = true.'}\n` +
  `3. ${SOURCES_HASH ? `Record sources_after = the verbatim output of \`${SOURCES_HASH}\`. If sources_before or sources_after differs from the frozen baseline above, set rc = 1 (changed digest voids PASS).` : 'Set sources_after = "".'}\n` +
  `4. Then run \`${MANIFEST}\`; manifest = its output.`,
  { label: `L0#${n}`, phase: 'Review', model: 'sonnet', effort: 'medium', agentType, schema: L0 })   // manifest AFTER verify: checks that rewrite files must not void the round
// No isolation (rejected above), so the prompt is the only guard: a reviewer that runs a check writes into the tree under review.
const reviewPrompt = (tier, r, max, ledger, prev, l0) =>
  `${tier} REVIEW, round ${r}/${max}, of the change just implemented (you did not write it). Repo ${repo}. First run \`${MANIFEST}\`; manifest_start = its output. ` +
  `L0 output for this tree (the check evidence; do not rerun checks):\n${l0}\n` +
  `The change = the output of \`${CHANGE}\`. Review it against the spec below. Focus: ${tier === 'TK' ? 'your own review area only; give the full report — every suggestion, each with its severity' : focus}. Verify against the real code, not the implementer's claims. ` +
  `Every new concept or abstraction (type, layer, option, config surface, helper used once) must name the spec line or reproduced failure that requires it; one that cannot is an issue. Never flag the change for covering the full requested scope.\n${REVIEWER_CONTRACT}\n` +
  (ledger.length ? `FINDING LEDGER (open findings from earlier rounds and layers, with fixer actions):\n${JSON.stringify(ledger, null, 2)}\n` : 'No earlier findings: this is round 1 for this change.\n') +
  (prev ? `Before/after diff of the last fix: run \`${CHANGE} | diff -u ${prev} -\` (writes nothing).\n` : '') +
  `Last step: run the manifest command again; manifest_end = its output. Do not edit any file.\n${SPEC}`
let seat = 0
const seatFailed = (who, why) => { log(`${who} reviewer did not run (${why})`); return { seatFailed: `${who}: ${why}` } }
const review = (tier, who, r, max, ledger, prev, l0) => {
  const prompt = reviewPrompt(tier, r, max, ledger, prev, l0)
  const label = `${tier}${who ? `:${who}` : ''}#${r}`
  if (who === 'luna') {
    const f = `${snapDir}/luna-${++seat}`
    return agent(
      `Run a gpt-6-luna review with codex, read-only, and return its verdict. Steps:\n1. mkdir -p ${snapDir}; write the review request between <<< >>> below verbatim to ${f}.in\n` +
      `2. Run: codex exec -m gpt-6-luna -c model_reasoning_effort=xhigh -s read-only -C ${R} -o ${f}.out - < ${f}.in   (timeout ${timeout}s)\n` +
      `3. ran=true and verdict = Luna's verdict mapped onto the schema fields exactly as Luna wrote them (do not add, drop or soften findings). If codex exits non-zero or writes no verdict: ran=false, error = the exit code and last stderr lines.\n` +
      `<<<\n${prompt}\nReturn the verdict as JSON with fields manifest_start, manifest_end, open[], resolved[], summary.\n>>>`,
      { label, phase: 'Review', model: 'sonnet', effort: 'medium', agentType, schema: LUNA }).then(x => {
      if (x && x.ran && x.verdict) return x.verdict
      return seatFailed('luna', !x ? 'agent null' : x.ran ? 'ran=true, no verdict' : x.error)
    }, e => seatFailed('luna', `threw: ${e}`))
  }
  // An L1/TK seat that fails (null, or a throw such as a missing toolkit agent type) is a logged warning.
  if (tier === 'L1' || tier === 'TK') return agent(prompt, { label, phase: 'Review', schema: VERDICT, model: 'sonnet', effort: 'high', agentType: `pr-review-toolkit:${who}` })
    .then(x => x || seatFailed(who, 'agent null'), e => seatFailed(who, `threw: ${e}`))
  // L2: opus by default; fable medium first only on args.l2Model (a best-tier seat needs the user's approval). If opus fails, the gate stops (null).
  const l2 = (model, effort) => agent(prompt, { label, phase: 'Review', schema: VERDICT, model, effort, agentType: 'pr-review-toolkit:code-reviewer' })
  if (a.l2Model !== 'fable') return l2('opus', reviewEffort)
  return l2('fable', 'medium')
    .catch(e => { log(`L2 fable threw (${e}); falling back to opus`); return null })
    .then(x => x || (log(`L2 fable gave no verdict; opus ${reviewEffort} reviews`), l2('opus', reviewEffort)))
}
let calls = 0, prev = null, nid = 0, rounds = 0, frozen = false, lastL0 = null, dirty = true, negDone = false
const ledger = new Map()   // id → finding (+ tier, + fixer action); survives layer changes
const warnings = []
const fix = async (task, n) => {
  calls++
  const f = await agent(
    `In repo ${repo}: FIX the change you implemented. Before editing, run \`mkdir -p ${snapDir} && ${CHANGE} > ${snapDir}/r${n}.prev.diff\`. Do NOT commit.\n${FIXER_CONTRACT}\n${task}\n${SPEC}\nReturn ok=true once the edits are made; summary; actions = one entry per finding id.`,
    { label: `fix#${n}`, phase: 'Review', model, effort, agentType, schema: FIX })
  if (!f || f.ok !== true) return false
  prev = `${snapDir}/r${n}.prev.diff`; dirty = true
  for (const act of f.actions || []) { const e = ledger.get(act.id); if (e) e.fixer = { action: act.action, evidence: act.evidence } }
  return true
}
const stop = (reason, blockers) => ({ aborted: true, stage: 'review', reason, blockers, impl, rounds, calls, warnings, ledger: [...ledger.values()] })
ladder: for (const [li, L] of LADDER.entries()) {
  let r = 0, voids = 0, l0Fails = 0
  while (r < L.max) {
    // L0 runs only when the tree changed since the last green L0; the negative cases need the old code only, so they run once
    const negNow = normNeg.length > 0 && !negDone
    if (dirty) calls++
    const pre = dirty ? await runL0(rounds + 1, negNow) : lastL0
    if (!pre) return stop('L0 agent failed (returned null)', [])
    const norm = s => String(s || '').trim()
    const digestChanged = SOURCES_HASH
      ? (norm(pre.sources_before) !== frozenSourcesDigest || norm(pre.sources_after) !== frozenSourcesDigest)
      : false
    const timedOut = pre.timed_out === true || pre.rc === 142 || (pre.negative_exits || []).includes(142)
    const negExitError = dirty && negNow && (
      !Array.isArray(pre.negative_exits) ||
      pre.negative_exits.length !== normNeg.length ||
      normNeg.some((n, i) => {
        const code = pre.negative_exits[i]
        return code === 126 || code === 127 || code === 142 || code !== n.expectedExit
      })
    )
    const negFailed = (dirty && negNow && pre.negative_ok === false) || negExitError
    if (pre.rc !== 0 || digestChanged || timedOut || negFailed) {   // deterministic failure: fix first, the review round has not started
      const why = timedOut ? `TIMEOUT (exit 142 after ${timeout}s)` : digestChanged ? 'sources sha256 drifted from pre-implementation frozen baseline (voids PASS)' : negFailed ? `negativeCases ERROR/mismatch (exits=${JSON.stringify(pre.negative_exits || [])}, expected=${JSON.stringify(normNeg.map(n => n.expectedExit))})` : `rc=${pre.rc}`
      if (++l0Fails >= 2) return stop(`L0 failed twice in a row (${why})`, [`${why}: ${pre.output.slice(-400)}`])
      if (!(await fix(`L0 FAILED (${why}). Output:\n${pre.output}\nFix the cause; also keep every open ledger finding in mind:\n${JSON.stringify([...ledger.values()], null, 2)}`, rounds + 1))) return stop('fixer failed on an L0 fix', [])
      continue
    }
    l0Fails = 0; lastL0 = pre; dirty = false; if (negNow) negDone = true
    const known = [...ledger.values()]
    const seats = L.tier === 'L1' ? ['code-reviewer', ...(a.luna ? ['luna'] : []), ...(r === 0 ? toolkit : [])] : ['']   // Claude by default; Luna is a substitute seat
    calls += seats.length
    const verdicts = await parallel(seats.map(w => () => review(toolkit.includes(w) ? 'TK' : L.tier, w, r + 1, L.max, known, prev, pre.output)))
    verdicts.filter(v => v && v.seatFailed).forEach(v => warnings.push(`${L.tier} ${v.seatFailed}`))
    const ran = verdicts.filter(v => v && !v.seatFailed)
    // L1 (with its toolkit seats) tolerates a failed seat; L2 does not
    if (!ran.length || (L.tier === 'L2' && ran.length !== seats.length)) return stop(`${L.tier} reviewer failed (returned null) — no silent degradation`, [])
    if (ran.some(v => hex(v.manifest_start) !== hex(pre.manifest) || hex(v.manifest_end) !== hex(pre.manifest))) {   // the change moved during the round
      if (++voids >= 2) return stop('the change moved during review twice', ['void round: manifest drifted during review'])
      log(`${L.tier} round ${r + 1} void (the change moved during review); rerun`)
      continue
    }
    voids = 0; r++; rounds++
    // Resolutions first, then open findings: when two L1 reviewers disagree, the finding stays open.
    const before = new Map(ledger)
    for (const v of ran) for (const x of v.resolved || []) ledger.delete(x.id)
    for (const v of ran) {
      for (const f of v.open || []) {
        const id = before.has(f.id) ? f.id : `${L.tier}-${++nid}`
        const old = ledger.get(id) || before.get(id)
        ledger.set(id, { ...old, ...f, id, tier: old?.tier || L.tier })
      }
    }
    if (![...ledger.values()].some(BLOCKING)) {
      if (L.freezes) { frozen = true; log(`${L.tier} verdict: 0 Critical / 0 Major`); break ladder }
      // the toolkit report is suggestions too: the fixer answers its Minors (fixed | deferred) before L2
      if (useL2 && ledger.size && !(await fix(`Findings (ledger, every open one):\n${JSON.stringify([...ledger.values()], null, 2)}`, rounds))) return stop('fixer failed on a fix', [])
      break
    }
    if (li === LADDER.length - 1 && r === L.max) break   // last round of the top layer: no reviewer left for a fix
    if (!(await fix(`Findings (ledger, every open one):\n${JSON.stringify([...ledger.values()], null, 2)}`, rounds))) return stop('fixer failed on a fix', [])
  }
}
if (!frozen) {
  const open = [...ledger.values()].filter(BLOCKING)
  const top = LADDER[LADDER.length - 1]
  return { ...stop(`review ladder exhausted (${top.tier} still blocks after ${top.max} rounds) with ${open.length} Critical/Major open — stop and ask the user`, open.map(f => `${f.id} ${f.severity}: ${f.issue}`)), needsUser: true }
}
const minors = [...ledger.values()].map(f => `${f.id}: ${f.issue}`)

phase('Finalize')
// P7 deviation→amendment gate: the finalizer must classify any change that touches the spec's
// EXPLICIT frozen claims (SC-x / ADR Decision lines). within-spec = elaborates (ok); deviation =
// small/reversible (log it, keep going); amendment-needed = CONTRADICTS a frozen line → HARD STOP,
// escalate to an ADR amendment (re-freeze via plan-pipeline) instead of silently editing through.
const FINALIZE_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['summary', 'manifest', 'verified', 'amendment_needed', 'deviations'],
  properties: {
    summary: { type: 'string' },
    manifest: { type: 'string', description: 'the manifest command output' },
    verified: { type: 'boolean', description: 'the L0 evidence shows every check passed' },
    amendment_needed: { type: 'boolean', description: 'true iff any change contradicts a frozen spec/ADR line' },
    deviations: { type: 'array', items: {
      type: 'object', additionalProperties: false, required: ['what', 'classification'],
      properties: {
        what: { type: 'string' },
        classification: { type: 'string', enum: ['within-spec', 'deviation', 'amendment-needed'] },
        frozen_ref: { type: 'string', description: 'the frozen SC-x / ADR Decision line it touches, if any' },
        rationale: { type: 'string' },
      },
    } },
  },
}
const fixed = await agent(
  `You are finalizing the change in ${repo}. The review ladder already passed it; do NOT edit any file — an edit now would be unreviewed. First run \`${MANIFEST}\`; manifest = its output.\n` +
  `Do not run build, test or verify commands: the last L0 run on the reviewed tree is the check evidence (rc=${lastL0.rc}):\n${lastL0.output}\n` +
  `DEVIATION GATE: list every change that touches an EXPLICIT frozen claim in the spec (an SC-x success criterion or an ADR Decision/Consequence line). Classify each as ` +
  `"within-spec" (only elaborates what the frozen line left open), "deviation" (small/reversible departure — record it), or "amendment-needed" (CONTRADICTS a frozen line). ` +
  `If ANY item is amendment-needed, set amendment_needed=true.\n` +
  `Return the deviations honestly. verified=true only if the L0 evidence above shows every check passed.\n\n` +
  `The change: run \`${CHANGE}\`.\n\n${SPEC}`,
  { label: 'verify-and-classify', phase: 'Finalize', model: 'opus', effort: reviewEffort, agentType, schema: FINALIZE_SCHEMA }
)
if (!fixed) return { aborted: true, stage: 'finalize', reason: 'finalize agent failed (returned null) — implementation not verified', impl, rounds, warnings }
if (hex(fixed.manifest) !== hex(lastL0.manifest)) return { aborted: true, stage: 'finalize', reason: 'the tree changed after the last reviewed L0 — the review and check evidence no longer cover it', needsUser: true, impl, rounds, warnings }
// Gate on BOTH the boolean AND any amendment-needed deviation — a finalizer that sets the flag false
// while classifying a deviation as amendment-needed must NOT slip through (fail closed).
const amendmentNeeded = fixed.amendment_needed === true || (fixed.deviations || []).some(d => d && d.classification === 'amendment-needed')
if (amendmentNeeded) return { aborted: true, stage: 'finalize', reason: 'build contradicts a frozen spec/ADR line — escalate to an ADR amendment (re-freeze the plan) before continuing; do not edit through', needsUser: true, deviations: fixed.deviations, impl, rounds, warnings }
// Fail closed on verification: a finalizer that did not get verify passing is not a success.
if (fixed.verified !== true) return { aborted: true, stage: 'finalize', reason: 'verification did not pass (verified!=true) — not finalizing as success', needsUser: true, fixed, impl, rounds, warnings }

return { impl, rounds, calls, minors, warnings, fixed, deviations: fixed.deviations, amendment_needed: false, verified: true,
  nextStep: 'if an audit produced this spec: re-run the ORIGINATING audit with the SAME args — zero confirmed AND zero unverified/unaudited = loop converged (connector 2). No audit: defect-first-review on the diff.' }
