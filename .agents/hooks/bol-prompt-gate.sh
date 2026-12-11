#!/usr/bin/env bash
# PreToolUse hook for the Agent tool (A2, blocking): a delegated-agent prompt
# missing any of GOAL/ACCEPTANCE/REPORT, or a build-shaped brief with no
# runnable check, is denied (exit 2, reason fed back to the model). The
# concurrency cap lives in subagent-concurrency-gate.sh (split 2026-08-27).
#
# History: shipped 2026-08 as bol-prompt-warn.sh (warn-only). In session
# c42d1927 (2026-08-25) it detected 13/13 malformed prompts and changed
# nothing — a detector with no actuator. Codex adversarial review
# (.workflow/202608251105-negative-claim-symmetry/) ruled: mechanical gates
# with full action-surface coverage beat non-blocking warnings for the exact
# action they cover. This is that gate.
#
# Validator: scripts/check-bol-prompt.sh (installed next to this hook).
# Stats: one JSONL line per invocation under the user data dir, same shape as
# before plus `blocked`.
set -u

IN="$(cat)"
command -v jq >/dev/null 2>&1 || exit 0

TOOL_NAME="$(printf '%s' "$IN" | jq -r '.tool_name // empty')"
[ "$TOOL_NAME" = "Agent" ] || exit 0

PROMPT="$(printf '%s' "$IN" | jq -r '.tool_input.prompt // empty')"
SUBAGENT_TYPE="$(printf '%s' "$IN" | jq -r '.tool_input.subagent_type // empty')"
SESSION_ID="$(printf '%s' "$IN" | jq -r '.session_id // empty')"

DATA_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/agent-hooks"
mkdir -p "$DATA_DIR"
STATS_FILE="$DATA_DIR/bol-prompt-stats.jsonl"
VALIDATOR="$HOME/.agents/hooks/check-bol-prompt.sh"
[ -x "$VALIDATOR" ] || VALIDATOR="$(dirname "$0")/../../scripts/check-bol-prompt.sh"

ts="$(date -u '+%Y-%m-%dT%H:%M:%SZ')"
log_stat() { # $1 result, $2 missing_json, $3 blocked(true|false)
  jq -cn --arg ts "$ts" --arg result "$1" --argjson missing "$2" \
    --argjson blocked "$3" --arg st "$SUBAGENT_TYPE" \
    '{timestamp: $ts, result: $result, missing: $missing, blocked: $blocked, live_subagents: 0, subagent_type: $st}' \
    >> "$STATS_FILE"
}

# --- bill of lading -----------------------------------------------------------
# Search-shaped subagents (Explore/Plan) and the web-fetch page reader are read-only lookups whose prompts are
# a question, not a work order — GOAL/ACCEPTANCE/REPORT does not apply.
case "$SUBAGENT_TYPE" in
  Explore|Plan|web-fetch)
    log_stat "exempt" "[]" false
    ;;
  *)
    output="$(printf '%s' "$PROMPT" | bash "$VALIDATOR" 2>&1)"
    if [ $? -eq 0 ]; then
      log_stat "pass" "[]" false
    else
      missing_csv="$(printf '%s' "$output" | sed -n 's/^FAIL: missing sections: //p')"
      if [ -n "$missing_csv" ]; then
        missing_json="$(printf '%s' "$missing_csv" | tr ',' '\n' | jq -R . | jq -s -c .)"
        log_stat "fail" "$missing_json" true
        echo "BLOCKED: delegated Agent prompt is missing sections: ${missing_csv}. Every delegation brief carries GOAL, ACCEPTANCE and REPORT (model-dispatch.md §3). Rewrite using this skeleton and dispatch again:

<TASK / SLICE> | <COMMANDER> -> <WORKER / SID> | protocol v1.3
DELIVER: <one artifact or result, its destination, and the success condition>
FIRST: 1. <read the baseline> 2. <reproduce the issue> 3. <run the agreed check>

GOAL: <observable problem and required result>
MODEL: <system-model.json path, inline Mermaid with transitions and invariants, or none + type>
LIMITS: <specified worker model and effort, or none + reason>
BASE: <repo, full SHA, branch, run directory, and prior artifact with its source>
DEPENDS / PARALLEL: <upstream gate and proof>; <independent work, write files, interface owner>
SCOPE: <entry points and files; for multiple sources, matrix, depth, search order, decision window>
  OUT OF SCOPE: <excluded work or owner-approved cut with quote>
  AUTH: <permitted actions>
OWNER ROUTING: <latest exact direction for the host, device, or tool, or none + reason>
ACCEPTANCE:
  A. <fixed input, real entry point and command or repeatable read steps> -> <expected result>
     <source of expected result, evidence level, and raw evidence path>
  B. <same trigger or read-only counterexample> -> <before failure or rejection rule>
     <required result, exit code if applicable, source, and evidence path>
  C. <existing behavior and rollback check> -> <expected result, source, and evidence path>
  ORDER: Run A first. Passing A alone is not a pass. If a limit stops the work, report partial
         delivery and mark unfinished checks UNVERIFIED. An expected value without a source is
         UNVERIFIED and cannot pass or fail a check.
DELIVERY / ROLLBACK: <artifact and SHA, raw output path, verifier, recovery method or none + reason>
REPORT: <verified channel, carrier instructions, checkpoint, applicable limit, stop rule, fallback>
NEXT: <who takes which artifact and when, or none + reason>
TYPE: <copy one full line from Task types>
PRECHECK: <citations opened n/n; acceptance ranked; sources checked n/n; privacy control hit>

Fuller templates per work shape (SEARCH/IMPLEMENT/REFACTOR/RESEARCH/REVIEW): ~/.agents/skills/delegation-templates/SKILL.md" >&2
      else
        log_stat "fail" '["SCHEMA"]' true
        echo "BLOCKED: ${output#FAIL: }" >&2
      fi
      exit 2
    fi
    ;;
esac

exit 0
