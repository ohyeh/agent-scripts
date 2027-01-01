#!/usr/bin/env bash
# PreToolUse hook for the Agent tool: who may be dispatched (model, effort, a seat in the
# standing team) and how many run at once.
# Split out of bol-prompt-gate.sh on 2026-08-27 so each gate owns one rule
# (bol = the brief's content; this = how many workers are live).
#
# User ruling 2026-08-21: soft warning at 3 live subagents, hard deny at 5.
# Live count = marker files kept by subagent-ledger.sh (SubagentStart touches,
# SubagentStop removes), independent of foreground/background and of how the
# Agent call returns. Sessions without a session_id skip the count.
#
# Owner 2026-12-31 (「固定隊友都比你濫開好」「Opus low 1h 有啥障礙」「我要的啥強制力 必定遵守」): a session has
# WORKER_SEATS standing workers (opus low) and REVIEW_SEATS reviewer (sonnet high). A seat is
# taken at SubagentStart and stays taken: SendMessage resumes a finished or a stopped teammate
# with its history (live 2.1.358, 2026-12-31). Only a new process or /clear empties the team.
# Any other model or effort needs the owner's own words, checked against the transcript.
# Cursor calls this at SubagentStart and has no effort field, so only the live cap applies there.
set -u
WORKER_SEATS=3
REVIEW_SEATS=1

IN="$(cat)"
command -v jq >/dev/null 2>&1 || exit 0
[ "$(printf '%s' "$IN" | jq -r '.tool_name // empty')" = "Agent" ] || exit 0
SESSION_ID="$(printf '%s' "$IN" | jq -r '.session_id // empty')"
[ -n "$SESSION_ID" ] || exit 0

SOFT_CAP="${BOL_CONCURRENCY_SOFT:-3}"
HARD_CAP="${BOL_CONCURRENCY_HARD:-5}"
DATA_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/agent-hooks"
mkdir -p "$DATA_DIR"
STATS_FILE="$DATA_DIR/bol-prompt-stats.jsonl"   # same stream as bol, result=concurrency

# Check and reserve in ONE locked step (W42-1). Six Agent calls in one message
# all passed the old check: none had reached SubagentStart, so none was counted.
# The gate now writes a pending marker under the lock; subagent-ledger.sh turns
# one pending into a live marker on SubagentStart. A pending marker that never
# starts (call denied by a later hook, launch failure) expires after PENDING_TTL.
STATE="${XDG_STATE_HOME:-$HOME/.local/state}/agent-hooks/$SESSION_ID"
LEDGER="$STATE/subagents"
PENDING="$STATE/pending"
PENDING_TTL="${BOL_CONCURRENCY_PENDING_TTL:-20}"   # was 120: calls that another hook had refused held the cap (12-31)
mkdir -p "$LEDGER" "$PENDING"
ST="$(printf '%s' "$IN" | jq -r '.tool_input.subagent_type // empty')"; ST="${ST:-general-purpose}"

# W42-12: a subagent may dispatch its own subagent only when its dispatcher's brief
# carries the line `NESTED: allowed`. The gate records that flag in the pending
# marker; subagent-ledger.sh turns it into nested/<agent_id>.
# A call is nested when it carries agent_id outside a SubagentStart event (Cursor
# runs this gate AT subagentStart, where agent_id names the subagent being started).
AGENT_ID="$(printf '%s' "$IN" | jq -r '.agent_id // empty')"
EVENT="$(printf '%s' "$IN" | jq -r '.hook_event_name // empty')"
if [ -n "$AGENT_ID" ] && [ "$EVENT" != "SubagentStart" ] && [ ! -e "$STATE/nested/$AGENT_ID" ]; then
  jq -cn --arg ts "$(date -u '+%Y-%m-%dT%H:%M:%SZ')" --arg st "$ST" \
    '{timestamp: $ts, result: "nested", missing: [], blocked: true, subagent_type: $st}' >> "$STATS_FILE"
  echo "BLOCKED: this subagent may not dispatch subagents. Nested dispatch needs the line \`NESTED: allowed\` in the brief that started this subagent (W42-12). Do this work yourself, or report back and let your dispatcher delegate it." >&2
  exit 2
fi
deny() { # $1 stats result, $2 text for the model
  jq -cn --arg ts "$(date -u '+%Y-%m-%dT%H:%M:%SZ')" --arg r "$1" --arg st "$ST" \
    '{timestamp: $ts, result: $r, missing: [], blocked: true, subagent_type: $st}' >> "$STATS_FILE"
  echo "BLOCKED: $2 Do this yourself now; do not ask the owner." >&2
  exit 2
}
SEAT=other   # not counted: the built-in page and docs readers, the haiku catch-up child, and Cursor
case "$EVENT/$ST" in SubagentStart/*|*/web-fetch|*/claude-code-guide) ;; *)
  MODEL="$(printf '%s' "$IN" | jq -r '.tool_input.model // "none"')"
  EFFORT="$(printf '%s' "$IN" | jq -r '.tool_input.effort // "none"')"
  case "$MODEL/$EFFORT" in
    opus/low) SEAT=worker ;;
    # session-handoff's one catch-up child runs on a cheap model (owner 2026-11-28)
    haiku/*) printf '%s' "$IN" | jq -r '.tool_input.prompt // ""' | grep -q 'catchup\.md' \
      || deny model "haiku is only for the session-handoff catch-up child. Use model: \"opus\", effort: \"low\"." ;;
    sonnet/high) SEAT=review ;;
    *)
      SEAT=worker
      QUOTE="$(printf '%s' "$IN" | jq -r '.tool_input.prompt // ""' | sed -n 's/^[[:space:]]*OWNER MODEL:[[:space:]]*「\(.*\)」.*/\1/p' | head -1)"
      # the quote must name this model (and an effort other than low), and the owner must have typed it here
      printf '%s' "$QUOTE" | grep -iF -- "$MODEL" | grep -qiF -- "${EFFORT/#low/$MODEL}" \
        && grep -F '"type":"user"' "$(printf '%s' "$IN" | jq -r '.transcript_path // "/dev/null"')" 2>/dev/null \
          | jq -e -n --arg q "$QUOTE" 'any(inputs | select(.type == "user" and (.isMeta | not)) | .message.content
              | if type == "string" then . else (.[]? | select(.type == "text") | .text) end; (startswith("<") | not) and contains($q))' >/dev/null 2>&1 \
        || deny model "this Agent call has model=$MODEL effort=$EFFORT. Send the same call again with model: \"opus\" and effort: \"low\", or model: \"sonnet\" and effort: \"high\" for the L1 reviewer. Another model is possible only when the owner named it in this session: then add the line OWNER MODEL: 「<the owner's exact words, with model and effort>」 to the brief."
      ;;
  esac ;;
esac
NESTED_OK=""
printf '%s' "$IN" | jq -r '.tool_input.prompt // empty' | grep -Eq '^[[:space:]]*NESTED:[[:space:]]*allowed' && NESTED_OK=" nested"
. "$(dirname "$0")/subagent-lock.sh"
ledger_lock "$STATE" || { echo "subagent-concurrency-gate: lock busy; not counted" >&2; exit 0; }
now="$(date +%s)"
# W51 L53: an interrupted subagent sends no SubagentStop. Drop a live marker whose
# transcript has not been written for 60 minutes (one tool call is capped at 10).
SUBDIR="$(printf '%s' "$IN" | jq -r '.transcript_path // empty')"; SUBDIR="${SUBDIR%.jsonl}/subagents"
for m in "$LEDGER"/*; do
  t="$SUBDIR/agent-${m##*/}.jsonl"
  [ -f "$t" ] && [ -z "$(find "$t" -mmin -60)" ] && rm -f "$m"
done
for p in "$PENDING"/*; do
  [ -f "$p" ] || continue
  t=0; read -r t _ < "$p" 2>/dev/null
  [ $(( now - ${t:-0} )) -lt "$PENDING_TTL" ] || rm -f "$p"
done
# pending BEFORE live (W43-2 ckpt-a F1): the ledger writes live first, then removes the
# pending, so a reader that saw no pending is sure to see the live marker
live="$(find "$PENDING" "$LEDGER" -type f | wc -l | tr -d ' ')"
# The team: every subagent that started in this process, plus the calls that have not started yet.
# A marker without a seat comes from an older gate: a worker.
TEAM="$STATE/tool-agents"; mkdir -p "$TEAM"
case "$SEAT" in worker) seats="$WORKER_SEATS" ;; review) seats="$REVIEW_SEATS" ;; *) seats=999 ;; esac
mates="" taken=0
for m in $(ls -t "$TEAM"); do
  s="$(awk '{print $NF; exit}' "$TEAM/$m")"
  [ "${s:-worker}" = "$SEAT" ] || continue
  taken=$((taken + 1))
  # an id is a<name>-<16 hex>, or a<16 hex> for a subagent without a name
  [ "$taken" -gt 6 ] || mates="$mates $(printf '%s' "$m" | sed -E 's/^a(.+)-[0-9a-f]{16}$/\1/')"
done
for p in "$PENDING"/*; do
  [ -f "$p" ] || continue
  read -r _ rest < "$p"
  [ "${rest##* }" = "$SEAT" ] && taken=$((taken + 1))
done
[ "$live" -ge "$HARD_CAP" ] || [ "$taken" -ge "$seats" ] \
  || printf '%s %s%s %s\n' "$now" "$ST" "$NESTED_OK" "$SEAT" > "$PENDING/$now-$$-$RANDOM"
ledger_unlock "$STATE"

[ "$taken" -lt "$seats" ] || deny seats "the standing team is full: $taken of $seats $SEAT seat(s) taken. Give this job to a teammate you have: SendMessage(to: \"<name>\") with the same brief. Names, newest first:${mates:- the calls you sent just now}. A finished or stopped teammate wakes up with its history. If all are busy, send it anyway (it is read after the current turn) or do the work here."

if [ "$live" -ge "$HARD_CAP" ]; then
  jq -cn --arg ts "$(date -u '+%Y-%m-%dT%H:%M:%SZ')" --argjson live "$live" --arg st "$ST" \
    '{timestamp: $ts, result: "concurrency", missing: [], blocked: true, live_subagents: $live, subagent_type: $st}' >> "$STATS_FILE"
  echo "BLOCKED: $live subagents are already live in this session; hard cap is $HARD_CAP (user ruling 2026-08-21, model-dispatch.md §4). Wait for a running subagent to finish, or fold this work into one of them." >&2
  exit 2
fi
if [ "$live" -ge "$SOFT_CAP" ]; then
  # stderr with exit 0 never reaches the model (probe 2026-12-22, CLI 2.1.354)
  jq -cn --arg m "subagent-concurrency-gate: $live subagents live or pending (soft cap $SOFT_CAP, hard cap $HARD_CAP). Prefer a running worker over a new one." \
    '{hookSpecificOutput:{hookEventName:"PreToolUse",additionalContext:$m}}'
fi
exit 0
