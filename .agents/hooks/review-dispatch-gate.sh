#!/usr/bin/env bash
# PreToolUse gate for review dispatch through the tmux-agent mod (W43, owner 2026-10-16:
# 「目前的確有審查氾濫＋reviewer shopping」, 「能多檢查一個 是否可以累積多一點有效率一起審 … 讓他們反問自己」).
# Rules it enforces already exist: judgment-rubrics §4 (no reviewer shopping: a fix re-check
# goes back to the same reviewer) and model-dispatch §Review ladder (L2 cap 3 rounds; the full
# ladder runs once per push checkpoint on the accumulated diff). W42 local data (review = brief names
# both verdicts): 45 review workers, 35 ran one round; replayed in dispatch order, 16 of 45
# dispatches followed a BLOCK reviewer with a fresh one and 5 followed a reviewer with no verdict (one target went astra → sol → fable → astra → fable).
# Known limit: every tell counts as a round, a clarifying tell included.
#
# A review brief = a brief that names both `VERDICT: PASS` and `VERDICT: BLOCK` (delegation-templates §5).
# Scope: workers this session dispatched (worker.json .owner == session_id) into the same dir.
#   assign, previous reviewer BLOCK, no `LAYER:` / `NEW SCOPE:` / `SEAT:` line -> deny (shopping)
#   (`SEAT:` quotes the owner changing that seat: model-dispatch.md seats.json)
#   assign, previous reviewer has no verdict, no `REDISPATCH:` / `PARALLEL:` (or the two above) -> deny
#   assign, previous reviewer PASS, commits still unpushed, no `BATCH:`  -> deny (batch question)
#   tell to a review worker with >= 3 rounds and no PASS                 -> deny (round cap)
# Every deny is a question the agent answers; the answer line is what lets the call through.
#   Agent, previous Agent reviewer (same cwd, this transcript) BLOCK / no verdict -> deny, same answers (W43-22)
#   either dispatch: the previous reviewer is the newer of the two sources (W44-13)
#   either dispatch, an hc reviewer's BLOCK that still stands -> as above; an hc PASS lifts only an hc BLOCK
# An hc worker leaves no .v3 record and hc drops its status when it ends, so the receipt and the verdict come from
# this session's transcript. Not seen, only the rule text covers them: an hc reviewer without a VERDICT in its
# `hc send` report (17 of 24 in 30 days: most were read on screen, so no verdict is not a stop here), a reviewer
# started by hand with `hc run`, and `hc send` rounds for the round cap.
# Not covered: reviewers across sessions, whether a review is needed.
set -u

IN="$(cat)"
command -v jq >/dev/null 2>&1 || exit 0
TOOL="$(printf '%s' "$IN" | jq -r '.tool_name // empty')"
case "$TOOL" in mcp__tmux-agent__assign|mcp__tmux-agent__tell|Agent) ;; *) exit 0;; esac
# Settings hooks never fire for mod tools (TAT v0.46.16), so the host load and worker cap check
# for mod assign runs here, before the mod picks hc or tmux.
if [ "$TOOL" = mcp__tmux-agent__assign ]; then
  load="$(bash "${BASH_SOURCE[0]%/*}/host-load-gate.sh" <<< "$IN")" || exit "$?"
  # The mod reads stderr for notes. A settings hook sends warnings as JSON on stdout.
  [ -z "$load" ] || jq -r '.hookSpecificOutput.additionalContext // empty' <<< "$load" >&2
fi
SESSION_ID="$(printf '%s' "$IN" | jq -r '.session_id // empty')"
[ -n "$SESSION_ID" ] || exit 0

V3="${TMUX_AGENT_STATE_V3:-$HOME/.local/state/tmux-agent-tools/.v3}"
CAP="${REVIEW_ROUND_CAP:-3}"
DATA_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/agent-hooks"
mkdir -p "$DATA_DIR"
STATS_FILE="$DATA_DIR/review-dispatch-stats.jsonl"

# both outcomes named: a builder brief that only relays "the review returned VERDICT: BLOCK" is not
# a review (W42 replay: two builders matched a one-word pattern)
is_review() { local b; b="$(cat)"; printf '%s' "$b" | grep -Eq 'VERDICT:[[:space:]]*`?PASS' && printf '%s' "$b" | grep -Eq 'VERDICT:[[:space:]]*`?BLOCK'; }
# rounds = highest episode number; episode 1 keeps its result at the worker root
rounds() {
  local n=1 e
  for e in "$1"/episodes/*; do
    e="${e##*/}"; case "$e" in ''|*[!0-9]*) continue;; esac
    [ "$e" -gt "$n" ] && n="$e"
  done
  echo "$n"
}
# verdict of round $2: PASS | BLOCK | NONE (round still running or no verdict) | ERR (unreadable)
vof() {
  local n="$2" r out; r="$1/episodes/$n/result.json"
  # only round 1 may fall back to the root result; a later round without a result is still running
  [ -f "$r" ] || { [ "$n" = 1 ] && r="$1/result.json"; }
  [ -f "$r" ] || { echo NONE; return; }
  # capture first: jq can print a verdict for a valid prefix and then fail on a truncated tail
  out="$(jq -r '(.verdict // "" | tostring | ascii_upcase) as $v
    | if $v == "PASS" or $v == "BLOCK" then $v
      else ((.summary // "" | tostring) | capture("VERDICT:\\s*(?<v>PASS|BLOCK)").v // "NONE") end' "$r" 2>/dev/null)" || { echo ERR; return; }
  case "$out" in PASS|BLOCK|NONE) echo "$out";; *) echo ERR;; esac   # several JSON values = not one result
}
verdict() { vof "$1" "$(rounds "$1")"; }   # the CURRENT round
# Rounds since the last earlier PASS: a reviewer reused after a PASS starts a new count
# (W44 10-22: 6 episodes with 3 PASS were capped as "6 rounds without PASS").
open_rounds() {
  local n i p=0; n="$(rounds "$1")"
  for ((i = 1; i < n; i++)); do [ "$(vof "$1" "$i")" = PASS ] && p=$i; done
  echo $((n - p))
}
log() {
  jq -cn --arg ts "$(date -u '+%Y-%m-%dT%H:%M:%SZ')" --arg tool "$TOOL" --arg result "$1" \
    --arg dir "$2" --arg worker "$3" --argjson round "${4:-0}" --arg answer "${5:-}" \
    '{timestamp:$ts, tool:$tool, result:$result, dir:$dir, worker:$worker, round:$round, answer:$answer}' >> "$STATS_FILE"
}
line() { printf '%s' "$BRIEF" | grep -E -m1 "^[[:space:]]*$1:[[:space:]]*[^[:space:]]" | sed -E "s/^[[:space:]]*$1:[[:space:]]*//"; }

# W43-22: in-process Agent reviewers (W42: 71, 27 shopping). State is this session's transcript: the
# previous Agent review brief from the same cwd, and its verdict in the tool_result (foreground) or
# the task-notification that names its tool-use id (background). A fix re-check is `SendMessage`
# to that agent, which this gate never sees.
# prints "<epoch ms> <tool-use id> <PASS|BLOCK|NONE>" for the last one, or nothing
agent_prev() {
  local row id nm v denied
  [ -f "$1" ] || return 0
  # an errored Agent dispatch (a hook denial, a launch error) never ran a review: skip it
  denied=" $(jq -r 'select(.type == "user") | .message.content | arrays | .[]
    | select(.type == "tool_result" and .is_error == true) | .tool_use_id' "$1" 2>/dev/null | tr '\n' ' ')"
  row="$(jq -r --arg cwd "$2" --arg denied "$denied" 'select(.type == "assistant" and ((.cwd // "") | rtrimstr("/")) == $cwd)
    | (.timestamp // "") as $t
    | (($t | sub("\\.[0-9]+"; "") | try fromdate catch 0) * 1000
       + ($t | (capture("\\.(?<f>[0-9]+)").f // "0") | . + "00" | .[0:3] | tonumber)) as $ms
    | .message.content[]? | select(.type == "tool_use" and .name == "Agent")
    | .id as $i | select($denied | contains(" " + $i + " ") | not)
    | select((.input.prompt // "") | test("VERDICT:\\s*`?PASS") and test("VERDICT:\\s*`?BLOCK"))
    | "\($ms) \(.id) \(.input.name // "-")"' "$1" 2>/dev/null | tail -1)"
  [ -n "$row" ] || return 0
  nm="${row##* }"; row="${row% *}"; id="${row#* }"
  # the verdict comes only from the reviewer's own reply: its tool_result, the task-notification that
  # names its id, or the teammate message from its name; never from rows that echo a brief
  v="$(jq -r --arg id "$id" --arg nm "$nm" 'select(.type == "user") | .message.content
    | if type == "string" then select(contains($id) or ($nm != "-" and contains("teammate_id=\"" + $nm + "\"")))
      else (.[]? | select(.type == "tool_result" and .tool_use_id == $id) | .content
        | if type == "string" then . else ([.[]? | .text? // empty] | join("\n")) end) end' "$1" 2>/dev/null \
    | grep -oE 'VERDICT:[[:space:]]*`?(PASS|BLOCK)' | tail -1 | grep -oE 'PASS|BLOCK')"
  echo "$row ${v:-NONE}"
}
# prints "<epoch ms of the BLOCK> <hc address>" for the latest hc BLOCK that still stands in dir $2, or nothing.
# Every seat counts, parallel ones too: a BLOCK stands until that reviewer, or one launched after the BLOCK, reports
# PASS; a later BLOCK by the same reviewer stands again. hc types a report into this session as a line that starts
# with `<hc from="<address> <name>">`: a user row, or a queued one while the session works.
hc_prev() {
  [ -f "$1" ] || return 0
  grep -aF -e mcp__tmux-agent__assign -e ' as hc ' -e '<hc from=' "$1" | jq -Rnr --arg dir "$2" '
    def ms: (.timestamp // "") as $t | (($t | sub("\\.[0-9]+"; "") | try fromdate catch 0) * 1000
      + ($t | (capture("\\.(?<f>[0-9]+)").f // "0") | . + "00" | .[0:3] | tonumber));
    def txt: if type == "string" then . else ([.[]? | .text? // empty] | join("\n")) end;
    reduce (inputs | fromjson?) as $r ({};
      if $r.type == "assistant" then
        reduce ($r.message.content[]? | select(.type == "tool_use" and .name == "mcp__tmux-agent__assign"
          and ((.input.dir // "") | rtrimstr("/")) == $dir
          and ((.input.brief // "") | test("VERDICT:\\s*`?PASS") and test("VERDICT:\\s*`?BLOCK")))) as $u (.; .calls[$u.id] = true)
      elif $r.type == "user" and ($r.message.content | type == "array" and any(.[]; .type == "tool_result")) then
        .calls as $c | reduce ($r.message.content[] | select(.type == "tool_result" and $c[.tool_use_id // ""])
          | .content | txt | capture("^launched .* as hc (?<a>[^ ]+) \\(").a) as $a (.; .n += 1 | .r[$a] = {ms: ($r | ms), n: .n})
      elif .r and ($r.isCompactSummary | not) then
        reduce (if $r.type == "user" then $r.message.content elif $r.type == "attachment" then $r.attachment.prompt else empty end
          | txt | "\n" + . | split("\n<hc from=\"")[1:][] | split("</hc>")[0]
          | {a: split(" ")[0], v: ([scan("VERDICT:\\s*`?(PASS|BLOCK)")[0]] | last)}) as $m (.;
          if $m.v and .r[$m.a] then
            .n += 1 | .r[$m.a] += {v: $m.v, at: .n, vms: ($r | ms)} | .r[$m.a].n as $n
            | if $m.v == "PASS" then .r |= map_values(if .v == "BLOCK" and .at <= $n then .v = null else . end) else . end
          else . end)
      else . end)
    | [.r // {} | to_entries[] | select(.value.v == "BLOCK")] | sort_by(.value.vms) | last
    | select(.) | "\(.value.vms) \(.key)"' 2>/dev/null
}
# prints "<last dispatch ms> <worker dir>" for the latest review worker this session sent into dir $1, or nothing
tmux_prev() {
  local wj w t best=0 prev=""
  for wj in $(grep -lF "$SESSION_ID" "$V3"/*/worker.json 2>/dev/null); do
    w="${wj%/worker.json}"
    jq -e --arg s "$SESSION_ID" --arg d "$1" '.owner == $s and ((.dir // "") | rtrimstr("/")) == $d' "$wj" >/dev/null 2>&1 || continue
    [ -f "$w/brief.md" ] && is_review < "$w/brief.md" || continue
    # each tell writes episodes/<seq>/dispatch.json with its own since; the latest one is the reviewer's time
    # one file at a time: an unreadable episode must not hide the worker
    t="$(for f in "$wj" "$w"/episodes/*/dispatch.json; do jq -r '.since // 0 | numbers' "$f" 2>/dev/null; done | sort -n | tail -1)"; t="${t:-0}"
    [ "$t" -gt "$best" ] && { best="$t"; prev="$w"; }
  done
  [ -n "$prev" ] && echo "$best $prev"
}

if [ "$TOOL" = "mcp__tmux-agent__tell" ]; then
  NAME="$(printf '%s' "$IN" | jq -r '.tool_input.name // empty')"
  W="$V3/$NAME"
  [ -n "$NAME" ] && [ -f "$W/brief.md" ] && is_review < "$W/brief.md" || exit 0
  [ "$(jq -r '.owner // empty' "$W/worker.json" 2>/dev/null)" = "$SESSION_ID" ] || exit 0
  D="$(jq -r '.dir // empty' "$W/worker.json" 2>/dev/null)"; D="${D%/}"
  CWD="$(printf '%s' "$IN" | jq -r '.cwd // empty')"; CWD="${CWD%/}"
  [ -z "$CWD" ] || [ "$CWD" = "$D" ] || exit 0   # same dir only
  R="$(open_rounds "$W")"; V="$(verdict "$W")"
  [ "$V" = ERR ] && { log error "$D" "$NAME" "$R"; exit 0; }   # unreadable result: never deny on it
  if [ "$R" -ge "$CAP" ] && [ "$V" != "PASS" ]; then
    log round-cap "$D" "$NAME" "$R"
    echo "BLOCKED (review round cap): $NAME has run $R review rounds without PASS; the cap is $CAP (model-dispatch.md §Review ladder). Ask yourself: why does this not converge? Is the brief missing the owner-accepted risk or the scope contract? Consult the advisor unless the owner chose none, then stop and report the open disagreement to the owner. There is no L3." >&2
    exit 2
  fi
  log allow "$D" "$NAME" "$R"
  exit 0
fi

# Dispatch of a new reviewer (assign or Agent). W44-13: the previous reviewer is a standing
# hc BLOCK, else the newer of the Agent reviewer in this transcript and the tmux review worker, so a BLOCK on one side
# also stops shopping on the other. The mod's gate payload has no transcript_path: find it by session id.
if [ "$TOOL" = Agent ]; then
  BRIEF="$(printf '%s' "$IN" | jq -r '.tool_input.prompt // empty')"
  DIR="$(printf '%s' "$IN" | jq -r '.cwd // empty')"
else
  BRIEF="$(printf '%s' "$IN" | jq -r '.tool_input.brief // empty')"
  DIR="$(printf '%s' "$IN" | jq -r '.tool_input.dir // empty')"
fi
DIR="${DIR%/}"
printf '%s' "$BRIEF" | is_review || exit 0
TR="$(printf '%s' "$IN" | jq -r '.transcript_path // empty')"
[ -n "$TR" ] || TR="$(ls "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/projects/*/"$SESSION_ID".jsonl 2>/dev/null | head -1)"
read -r ATS AID AV <<< "$(agent_prev "$TR" "$DIR")"
read -r PSINCE PREV <<< "$(tmux_prev "$DIR")"
read -r HTS HID <<< "$(hc_prev "$TR" "$DIR")"
# An hc BLOCK gives way only to an Agent or tmux reviewer launched after it, which is then judged below.
if [ -n "${HID:-}" ] && [ "$HTS" -ge "${ATS:-0}" ] && [ "$HTS" -ge "${PSINCE:-0}" ]; then
  PN="hc $HID"; PV=BLOCK; PR=1
  RECHECK="\`hc send $HID\`"
elif [ -n "${PREV:-}" ] && [ "$PSINCE" -ge "${ATS:-0}" ]; then
  PN="${PREV##*/}"; PV="$(verdict "$PREV")"; PR="$(rounds "$PREV")"
  RECHECK="\`tell $PN\`"; WAIT="wait for it or \`peek $PN\`"
  [ "$PV" = ERR ] && { log error "$DIR" "$PN" 0; exit 0; }   # unreadable result: never deny on it
elif [ -n "${AID:-}" ]; then
  PN="agent ${AID: -8}"; PV="$AV"; PR=1
  RECHECK="\`SendMessage\` to that agent"; WAIT="wait for its notification"
else
  log allow "$DIR" "" 0; exit 0
fi

if [ "$PV" = "NONE" ]; then
  # no verdict: still running, or exited without a report (2026-10-15: Sol r3 worker vanished)
  ANS="$(line REDISPATCH)"; [ -n "$ANS" ] || ANS="$(line PARALLEL)"
  [ -n "$ANS" ] || ANS="$(line LAYER)"; [ -n "$ANS" ] || ANS="$(line 'NEW SCOPE')"; [ -n "$ANS" ] || ANS="$(line SEAT)"
  if [ -z "$ANS" ]; then
    log no-verdict "$DIR" "$PN" "$PR"
    echo "BLOCKED (reviewer without a verdict): $PN reviewed this dir and has no verdict yet. Ask yourself: is it still working? Then $WAIT. Did it exit without a report? Then add a line \`REDISPATCH: <why $PN did not finish>\`. Is this a planned parallel seat? Then add \`PARALLEL: <layer or role>\`. An unrelated scope takes \`NEW SCOPE: <what>\`. An owner seat change takes \`SEAT: <layer> → <agent> — \"<owner's words>\"\`." >&2
    exit 2
  fi
  log allow-answered "$DIR" "$PN" "$PR" "$ANS"
  exit 0
fi
if [ "$PV" != "PASS" ]; then
  ANS="$(line LAYER)"; [ -n "$ANS" ] || ANS="$(line 'NEW SCOPE')"; [ -n "$ANS" ] || ANS="$(line SEAT)"
  if [ -z "$ANS" ]; then
    log shopping "$DIR" "$PN" "$PR"
    echo "BLOCKED (reviewer shopping): $PN reviewed this dir and has not returned PASS (last verdict: $PV). Ask yourself: why a new reviewer? A fix re-check goes back to the same reviewer: $RECHECK (judgment-rubrics §4). For an authorized move from L1 to L2, add a line \`LAYER: L2 — <reason>\`; if this is a new, unrelated scope, add \`NEW SCOPE: <what>\`; if the owner changed this seat, add \`SEAT: <layer> → <agent> — \"<owner's words>\"\`." >&2
    exit 2
  fi
  log allow-answered "$DIR" "$PN" "$PR" "$ANS"
  exit 0
fi
[ "$TOOL" = Agent ] && { log allow "$DIR" "$PN" 0; exit 0; }   # no batch question for in-process reviewers

# previous reviewer passed: could this wait and go with the next checkpoint?
UNPUSHED="$(git -C "$DIR" rev-list --count '@{u}..HEAD' 2>/dev/null || echo 0)"
if [ "${UNPUSHED:-0}" -gt 0 ]; then
  ANS="$(line BATCH)"
  if [ -z "$ANS" ]; then
    log batch-question "$DIR" "$PN" 0
    echo "BLOCKED (batch question): $PN already passed work in this dir and $UNPUSHED commit(s) are not pushed yet. The ladder runs once per push checkpoint on the accumulated diff (model-dispatch.md §Review ladder). Ask yourself: can this change wait and be reviewed with the next checkpoint? Which similar unreviewed changes can go in the same review? If it cannot wait, why? Answer in one brief line \`BATCH: <what this review includes | why it cannot wait>\`." >&2
    exit 2
  fi
  log allow-answered "$DIR" "$PN" 0 "$ANS"
  exit 0
fi
log allow "$DIR" "$PN" 0
exit 0
