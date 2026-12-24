#!/usr/bin/env bash
# Idempotent: register fleet hooks in ~/.cursor/hooks.json via the Cursor
# adapter. Commands use absolute $HOME/.cursor/hooks/fleet-*.sh wrapper paths
# because the hook runner's cwd is not always ~/.cursor (a relative ./hooks path
# failed with exit 127 / empty output and fail-closed blocked tools, 2026-10-17).
# Does not touch plugin-declared
# hooks (context-mode lives in the plugin, not this file).
#
# Usage: scripts/install-cursor-hooks.sh
# Then:  scripts/check-cursor-hooks.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ADAPT_SRC="${ROOT}/.agents/hooks/cursor-adapt.sh"
ADAPT_DST="${HOME}/.agents/hooks/cursor-adapt.sh"
CURSOR_DIR="${HOME}/.cursor"
HOOK_DIR="${CURSOR_DIR}/hooks"
JSON="${CURSOR_DIR}/hooks.json"

if [ ! -f "$ADAPT_SRC" ]; then
  echo "FAIL [cursor-hooks] missing adapter: $ADAPT_SRC" >&2
  exit 1
fi

mkdir -p "${HOME}/.agents/hooks" "$HOOK_DIR"
[ "$ADAPT_SRC" -ef "$ADAPT_DST" ] || install -m 0755 "$ADAPT_SRC" "$ADAPT_DST"   # same file on the clone-tracked layout

wrapper_body=$'#!/usr/bin/env bash\nexec bash "$HOME/.agents/hooks/cursor-adapt.sh" "$(basename "$0" .sh | sed "s/^fleet-//")"\n'

# name|event|matcher|failClosed
# matcher empty = all tools / no filter
REGISTRY=$'
bol-prompt-gate|subagentStart||true
bol-prompt-gate|preToolUse||false
subagent-concurrency-gate|subagentStart||true
host-load-gate|subagentStart||false
host-load-gate|preToolUse||false
subagent-ledger|subagentStart||false
subagent-ledger|subagentStop||false
bash-read-audit|preToolUse|Shell|false
tmux-assign-host-gate|preToolUse|Shell|true
rm-home-gate|preToolUse|Shell|true
deny-replay-gate|preToolUse||true
context-ledger|postToolUse||false
'

while IFS='|' read -r name event matcher fail_closed; do
  [ -n "${name:-}" ] || continue
  wrap="${HOOK_DIR}/fleet-${name}.sh"
  printf '%s' "$wrapper_body" > "$wrap"
  chmod 0755 "$wrap"
done <<< "$(printf '%s' "$REGISTRY" | sed '/^[[:space:]]*$/d')"

[ -f "$JSON" ] || printf '%s\n' '{"version":1,"hooks":{}}' > "$JSON"

tmp="$(mktemp)"
python3 - "$JSON" "$tmp" "$REGISTRY" "$HOOK_DIR" <<'PY'
import json, sys
path, dest, registry = sys.argv[1], sys.argv[2], sys.argv[3]
hook_dir = sys.argv[4]
data = json.loads(open(path).read() or "{}")
if not isinstance(data, dict):
    data = {}
data["version"] = 1
hooks = data.setdefault("hooks", {})
if not isinstance(hooks, dict):
    hooks = {}
    data["hooks"] = hooks

wanted = []
for line in registry.splitlines():
    line = line.strip()
    if not line:
        continue
    name, event, matcher, fail_closed = line.split("|")
    # bash, never a #! exec: cursor-agent is itself a #! script, so each #! exec under
    # it leaks ~1 KB of kernel memory until reboot (live 2026-10-03)
    cmd = f"bash {hook_dir}/fleet-{name}.sh"
    entry = {
        "command": cmd,
        "timeout": 10,
        "failClosed": fail_closed == "true",
    }
    if matcher:
        entry["matcher"] = matcher
    wanted.append((event, name, cmd, entry))

for event, name, cmd, entry in wanted:
    arr = hooks.get(event) or []
    if not isinstance(arr, list):
        arr = []
    replaced = False
    new_arr = []
    for item in arr:
        if isinstance(item, dict) and item.get("command") in (cmd, cmd[len("bash "):], f"bash ./hooks/fleet-{name}.sh", f"./hooks/fleet-{name}.sh"):
            if not replaced:  # old and new forms of one hook collapse to one entry
                new_arr.append(entry)
            replaced = True
        else:
            new_arr.append(item)
    if not replaced:
        new_arr.append(entry)
    hooks[event] = new_arr

# retired 2026-12-11: claim-evidence-gate; 2026-12-24: agent-device-target-gate
for event in list(hooks):
    if isinstance(hooks[event], list):
        hooks[event] = [i for i in hooks[event] if not (isinstance(i, dict) and any(r in str(i.get("command", "")) for r in ("fleet-claim-evidence-gate.sh", "fleet-agent-device-target-gate.sh")))]

open(dest, "w").write(json.dumps(data, indent=2) + "\n")
PY
mv "$tmp" "$JSON"
rm -f "${HOOK_DIR}/fleet-claim-evidence-gate.sh" "${HOOK_DIR}/fleet-agent-device-target-gate.sh"

echo "PASS [cursor-hooks] $JSON"
