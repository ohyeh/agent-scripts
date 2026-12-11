#!/usr/bin/env bash
# claude-only.sh <hook> — run a ~/.claude/settings.json hook on Claude Code only.
# Cursor's Third-Party Imports also runs settings.json hooks, with the raw Cursor
# payload, next to the adapted ~/.cursor/hooks.json copies (live dump 2026-09-26):
# every gate ran twice and the extra ledger line had no evidence. A raw Cursor
# payload carries top-level cursor_version; the adapter output does not. There,
# print nothing at all so the native copy's reply is the only one.
payload="$(cat)"
if command -v jq >/dev/null 2>&1; then
  # An escaped JSON key can also decode to cursor_version.
  case "$payload" in
    *cursor_version*|*\\*)
      if jq -e 'type == "object" and has("cursor_version")' >/dev/null 2>&1 <<<"$payload"; then
        exit 0
      fi ;;
  esac
else
  sid=''
  if test -x /usr/bin/python3; then
  # Do not skip jq-independent hooks. The Python fallback is only for missing jq.
  sid="$(/usr/bin/python3 -c '
import json, re, sys
try:
    data = json.load(sys.stdin)
except ValueError:
    data = {}
if isinstance(data, dict):
    if "cursor_version" in data:
        print("!cursor")
    elif isinstance(data.get("session_id"), str) and re.fullmatch(r"[A-Za-z0-9_-]{1,128}", data["session_id"]):
        print(data["session_id"])
' <<<"$payload" 2>/dev/null)"
  fi
  [ "$sid" != '!cursor' ] || exit 0
  # Leave jq-dependent hooks to their own guards; do not change hook output.
  state="${XDG_CACHE_HOME:-$HOME/.cache}/agent-hooks-jq"
  marker="$state/jq-missing-${sid:-!unknown}"
  # An atomic mkdir warns once when hooks run together. Warn each time if the cache cannot record it.
  if ! { (umask 077; mkdir -p -- "$state") 2>/dev/null &&
         [ -d "$state" ] && [ ! -L "$state" ] && [ -O "$state" ]; } ||
     (umask 077; mkdir -- "$marker") 2>/dev/null || [ ! -d "$marker" ]; then
    printf '%s\n' 'agent-hooks: jq is missing; hooks that require jq are disabled.' >&2
  fi
fi
# bash <hook>, not a shebang exec: on macOS a #! script that execs another #!
# script leaks ~1 KB of kernel memory (data.kalloc.1024) per launch until reboot.
# Claude Code shows a prompt for a hook's permissionDecision "ask" (rm-home-gate reads this).
printf '%s' "$payload" | AGENT_HOOK_ASK_OK=1 bash "$@"
