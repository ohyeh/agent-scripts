#!/usr/bin/env bash
# UserPromptSubmit hook: route the prompt to its owning skill or workflow
# recipe mechanically, and log the hit for the weekly trigger-vs-read metric.
#
# Why: W37 retro (2026-09-11) — 55 typed sessions, 4 read `using-skills`, 0 of
# the router-owned tasks (8 conflict/rebase, 4 deps, 3 architecture) reached
# it; recipes ran 2× while inline Workflow scripts ran 30×. Three kernel
# revisions of "task type not named above → using-skills" changed nothing:
# the model does not route itself. The table (skill-router-table.tsv, next to
# this file) does the match; the model only has to read the named file.
#
# Contract: silent on no match, silent on a false hit (the injected line says
# to ignore, never to explain — kernel 4.29.0 forbids process narration).
# Matches the first 2000 chars of the owner's own words: <pasted_content>
# blocks are cut out first, so a long or pasted prompt still routes (since
# 10-15 consensus-gate matched 46 times but ran 12; owner prompts are long).
# Skips teammate messages, other-session text and system/tool echoes, and
# never names a file that is absent on this host.
set -u
IN="$(cat)"
command -v jq >/dev/null 2>&1 || exit 0
P="$(printf '%s' "$IN" | jq -r '(.prompt // "") | gsub("<pasted_content[^>]*>[\\s\\S]*?</pasted_content[^>]*>"; "")')"
P="${P:0:2000}"
[ -n "${P//[[:space:]]/}" ] || exit 0
# The hook receives a plugin notice without the "The <name> plugin sent a message:" line the transcript shows.
[[ "$P" == 'The '*' plugin sent a message:'* || "$P" == 'tmux-agent: '*' worker(s) '* ]] && exit 0
printf '%s' "$P" | grep -Eq 'teammate-message|^<hc from=|^Another Claude session|Ran [0-9]+ shell|^\[skill-router\]|^<(task-notification|system-reminder|command-|local-command)' && exit 0

TABLE="${SKILL_ROUTER_TABLE:-$(dirname "$0")/skill-router-table.tsv}"
[ -r "$TABLE" ] || exit 0
# Compile each expression independently so a row's backreferences keep their original meaning.
printf '%s' "$P" | grep -Eiq -f <(
  while IFS=$'\t' read -r re _; do
    [[ -n "$re" && "$re" != '#'* ]] && printf '%s\n' "$re"
  done < "$TABLE"
) 2>/dev/null
[ "$?" -eq 1 ] && exit 0
kind=""; owner=""; path=""; ctx=""
# First matching row whose owner file exists on THIS host wins; an absent
# owner does not shadow a later valid row (Codex review 2026-09-11 #4).
while IFS=$'\t' read -r re k o; do
  case "$re" in ''|'#'*) continue;; esac
  printf '%s' "$P" | grep -Eiq -- "$re" 2>/dev/null || continue
  case "$k" in
    skill)  p="$HOME/.agents/skills/$o/SKILL.md"
            c="this prompt is owned by skill $o — read $p before doing the task by hand (Skill() or Read).";;
    recipe) p="$HOME/.claude/workflows/$o.workflow.js"
            c="this prompt matches workflow recipe $o — run it with the Workflow tool, scriptPath $p, when workflows are enabled for this session; otherwise state in one line that the recipe exists and proceed."
            [ "$o" = consensus-gate ] && c="$c It requires a \`cli\` arg (any agent-tmux profile).";;
    *) continue;;
  esac
  [ -e "$p" ] || continue
  kind="$k"; owner="$o"; path="$p"; ctx="$c"; break
done < "$TABLE"
[ -n "$owner" ] || exit 0

DATA_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/agent-hooks"; mkdir -p "$DATA_DIR"
jq -cn --arg ts "$(date -u '+%Y-%m-%dT%H:%M:%SZ')" --arg kind "$kind" --arg owner "$owner" \
  --arg sid "$(printf '%s' "$IN" | jq -r '.session_id // empty')" \
  '{timestamp:$ts, kind:$kind, owner:$owner, session_id:$sid}' >> "$DATA_DIR/skill-router-stats.jsonl"

jq -cn --arg c "[skill-router] $ctx If it does not apply, ignore this line silently." \
  '{hookSpecificOutput:{hookEventName:"UserPromptSubmit", additionalContext:$c}}'
