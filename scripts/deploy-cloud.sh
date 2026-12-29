#!/usr/bin/env bash
# Cloud edition of deploy.sh: puts the runtime layers that make sense in a Claude Code
# cloud container into ~. Made for an environment setup script, where a failure must not
# stop the session: each layer is isolated, and the exit code is 0 unless --strict is given.
#
# Usage: scripts/deploy-cloud.sh [--strict] [--src DIR]
#          --strict   exit 1 when a layer failed
#          --src DIR  deploy from a local tree instead of the release tarball
#        AGENT_SCRIPTS_REF     branch, tag or 40-character SHA (default: main)
#        CLOUD_SKILLS          names from skills-lock.json, or `all` (default: the list below)
#
# Differences from deploy.sh:
#   - no Codex, Cursor, Grok, agy, Chrome policy, tmux or codex-cu layer
#   - installs a chosen part of skills-lock.json, at its pins
#   - never upgrades a pin, never commits, never pushes; needs no gh and no rsync
#   - links skills one by one: ~/.claude/skills holds the built-in and synced skills there
#   - registers only the hooks that have a use without tmux and a shared host
#   - appends a short cloud section to ~/.claude/CLAUDE.md (the kernel text itself is unchanged)
#   - leaves context-mode alone: the environment installs its own pinned version
set -uo pipefail

REPO="ohyeh/agent-scripts"
REF="${AGENT_SCRIPTS_REF:-main}"
SKILLS="${CLOUD_SKILLS:-session-handoff stop-slop match-my-writing-style writing-artifacts diagram-design unknowns-discovery using-decision-tree delegation-templates}"
# Scripts to install. The second list is registered; the first is called by those.
HOOK_LIBS="check-bol-prompt subagent-lock catchup-recall evidence-tokens"
HOOKS="rm-home-gate pr-create-gate bol-prompt-gate subagent-concurrency-gate subagent-ledger workflow-agent-cap skill-router-nudge compaction-recall precompact-instructions"

STRICT=0 SRC="" SHA="local" FAILED=""
while [ $# -gt 0 ]; do
  case "$1" in
    --strict) STRICT=1 ;;
    --src) SRC="${2:?--src needs a directory}"; shift ;;
    *) echo "usage: scripts/deploy-cloud.sh [--strict] [--src DIR]" >&2; exit 2 ;;
  esac
  shift
done

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

fail() { echo "FAIL [$1] $2" >&2; exit 1; }
layer() {
  local name="$1"; shift
  ( set -e; "$@" )
  local rc=$?
  [ "$rc" = 0 ] || FAILED="$FAILED $name"
}
finish() {
  if [ -n "$FAILED" ]; then
    echo "==> CLOUD DEPLOY INCOMPLETE @ $SHA — failed:$FAILED" >&2
    [ "$STRICT" = 1 ] && exit 1
  else
    echo "==> CLOUD DEPLOY OK @ $SHA"
  fi
  exit 0
}
# Replace a directory that this script owns with a copy of the source.
put_dir() { rm -rf "$2"; mkdir -p "$(dirname "$2")"; cp -R "$1" "$2"; diff -rq "$1" "$2" >/dev/null; }

if [ -z "$SRC" ]; then
  if [[ "$REF" =~ ^[0-9a-f]{40}$ ]]; then SHA="$REF"
  else SHA="$(git ls-remote "https://github.com/$REPO.git" "$REF" | head -1 | cut -f1)"; fi
  SRC="$WORK/agent-scripts-$SHA"
  if ! [[ "$SHA" =~ ^[0-9a-f]{40}$ ]] ||
     ! curl -fsSL --retry 2 "https://github.com/$REPO/archive/$SHA.tar.gz" | tar xz -C "$WORK" || [ ! -d "$SRC" ]; then
    echo "FAIL [download] $REPO @ $REF" >&2
    SHA="$REF" FAILED=" download"; finish
  fi
fi
[ -f "$SRC/global/CLAUDE.md" ] || { echo "FAIL [source] $SRC is not an agent-scripts tree" >&2; FAILED=" source"; finish; }

kernel() {
  mkdir -p ~/.claude
  { cat "$SRC/global/CLAUDE.md"; cat <<'EOF'

## Cloud container (added by deploy-cloud.sh)
- context-mode here is v2: `ctx_batch_execute` is `ctx_batch`, `ctx_fetch_and_index` is `ctx_index` with a URL, `ctx_execute_file` is `ctx_execute` with `file`. Do not run `ctx_upgrade`; the version is pinned.
- Not present: tmux, `hc`, `agent-chat` CLI, Codex, agy, `advisor`, `~/.codex/memories`, other hosts. Delegate with the built-in Agent tool only. Report a missing seat; do not imitate it.
- `scripts/deploy.sh` is for the owner's own machines. Here use `scripts/deploy-cloud.sh`.
- The container stops when idle and is temporary: background timers do not survive, and work that is not pushed can be lost.
EOF
  } > ~/.claude/CLAUDE.md
  cmp -s "$SRC/global/CLAUDE.md" <(head -c "$(wc -c < "$SRC/global/CLAUDE.md")" ~/.claude/CLAUDE.md) || fail kernel "kernel text differs from the source"
  echo "PASS [kernel] ~/.claude/CLAUDE.md"
}

rules() {
  put_dir "$SRC/.agents/rules" ~/.agents/rules || fail rules "copy differs from the source"
  echo "PASS [rules] $(find ~/.agents/rules -name '*.md' | wc -l | tr -d ' ') files"
}

workflows() {
  local manifest=~/.claude/workflows/.using-workflows-managed-files
  mkdir -p ~/.claude/workflows
  [ -f "$manifest" ] || : > "$manifest"   # empty on a fresh container, as deploy.sh does
  bash "$SRC/skills/using-workflows/scripts/install.sh" --previous-manifest "$manifest" --force >"$WORK/workflows.log" 2>&1 ||
    { tail -5 "$WORK/workflows.log" >&2; fail workflows "install.sh failed"; }
  echo "PASS [workflows] $(find ~/.claude/workflows -name '*.workflow.js' | wc -l | tr -d ' ') recipes"
}

# skills-lock.json is the only source: it gives the repo, the path and the pin of each skill.
# A source repo is cloned once; this repo is already here as $SRC. Content that is not at its
# pin is not installed (the lock pins the folder tree, or the commit for a root-level skill).
source_dir() {
  [ "$1" != "$REPO" ] || { echo "$SRC"; return; }
  local dir="$WORK/src/$1"
  [ -d "$dir" ] || GIT_TERMINAL_PROMPT=0 git clone -q --depth 1 "https://github.com/$1.git" "$dir" || return 1
  echo "$dir"
}
# Only for $SRC: a tarball has no git data. A clone gives the hash itself, whatever eol rules its checkout used.
tree_hash() {
  local g; g="$(mktemp -d -p "$WORK")"
  git init -q "$g" && git --git-dir="$g/.git" --work-tree="$1" -c core.autocrlf=false add -Af . && git --git-dir="$g/.git" write-tree
}
skills() {
  local want name from path pin dir got link ok="" bad=""
  mkdir -p ~/.agents/skills ~/.claude/skills
  if [ "$SKILLS" = all ]; then want="$(jq -r '.skills | keys[]' "$SRC/skills-lock.json")"; else want="$SKILLS"; fi
  for name in $want; do
    link=~/.claude/skills/"$name"; from=""; bad="$bad $name"   # taken off the list at the end
    IFS=$'\t' read -r from path pin < <(jq -r --arg n "$name" '.skills[$n] // empty | [.source, .skillPath, .skillFolderHash] | @tsv' "$SRC/skills-lock.json") || true
    [ -n "$from" ] || { echo "WARN [skills] $name is not in skills-lock.json" >&2; continue; }
    [ ! -e "$link" ] || [ -L "$link" ] || { echo "WARN [skills] $link belongs to another owner; not replaced" >&2; continue; }
    dir="$(source_dir "$from")" || { echo "WARN [skills] $name: cannot clone $from" >&2; continue; }
    path="$(dirname "$path")"
    if [ "$path" = . ]; then got="$(git -C "$dir" rev-parse HEAD)"; elif [ "$dir" = "$SRC" ]; then got="$(tree_hash "$dir/$path")"
    else got="$(git -C "$dir" rev-parse "HEAD:$path")"; fi
    [ "$got" = "$pin" ] || { echo "WARN [skills] $name: $from is not at the pin (${got:0:7}, lock ${pin:0:7}); not installed" >&2; continue; }
    rm -rf ~/.agents/skills/"$name"; cp -R "$dir/$path" ~/.agents/skills/"$name"; rm -rf ~/.agents/skills/"$name"/.git
    ln -sfn "../../.agents/skills/$name" "$link"
    [ -f "$link/SKILL.md" ] || { echo "WARN [skills] $name has no SKILL.md" >&2; continue; }
    ok="$ok $name"; bad="${bad% $name}"
  done
  [ -z "$bad" ] || fail skills "installed:${ok:- none}; not installed:$bad"
  echo "PASS [skills] at the lock pin:$ok"
}

hooks() {
  local h from settings=~/.claude/settings.json
  mkdir -p ~/.agents/hooks
  for h in $HOOK_LIBS $HOOKS; do
    from="$SRC/.agents/hooks/$h.sh"; [ -f "$from" ] || from="$SRC/scripts/$h.sh"
    install -m 0755 "$from" ~/.agents/hooks/
  done
  # Keep only the router rows whose skill or recipe is installed: a nudge to a missing one is noise.
  while IFS= read -r row; do
    case "$row" in '#'*|'') printf '%s\n' "$row"; continue ;; esac
    local kind owner; kind="$(cut -f2 <<<"$row")"; owner="$(cut -f3 <<<"$row")"
    if { [ "$kind" = skill ] && [ -f ~/.agents/skills/"$owner"/SKILL.md ]; } ||
       { [ "$kind" = recipe ] && [ -f ~/.claude/workflows/"$owner".workflow.js ]; }; then printf '%s\n' "$row"; fi
  done < "$SRC/.agents/hooks/skill-router-table.tsv" > ~/.agents/hooks/skill-router-table.tsv

  [ -s "$settings" ] || echo '{}' > "$settings"
  jq '
    def put(ev; matcher; name): ("bash \"$HOME/.agents/hooks/" + name + ".sh\"") as $cmd
      | .hooks[ev] = ((.hooks[ev] // []) | map(select(any(.hooks[]?; .command == $cmd) | not))
          + [(if matcher == "" then {} else {matcher: matcher} end) + {hooks: [{type: "command", command: $cmd}]}]);
    put("PreToolUse"; "Bash|EnterWorktree|Agent"; "rm-home-gate")
    | put("PreToolUse"; "Bash"; "pr-create-gate")
    | put("PreToolUse"; "Agent"; "bol-prompt-gate")
    | put("PreToolUse"; "Agent"; "subagent-concurrency-gate")
    | put("PreToolUse"; "Workflow"; "workflow-agent-cap")
    | put("SubagentStart"; ""; "subagent-ledger")
    | put("SubagentStop"; ""; "subagent-ledger")
    | put("SessionStart"; ""; "subagent-ledger")
    | put("UserPromptSubmit"; ""; "skill-router-nudge")
    | put("SessionStart"; "compact"; "compaction-recall")
    | put("PreCompact"; ""; "precompact-instructions")
  ' "$settings" > "$WORK/settings.json" || fail hooks "cannot rewrite settings.json"
  cp "$WORK/settings.json" "$settings"

  # A mounted hook is not a working hook: run the gate once on a command it must deny. The
  # payload is only text on stdin; nothing runs it.
  local probe='{"session_id":"probe","cwd":"/","hook_event_name":"PreToolUse","tool_name":"Bash","tool_input":{"command":"git worktree add ../probe"}}'
  local rc=0; bash ~/.agents/hooks/rm-home-gate.sh <<<"$probe" >/dev/null 2>&1 || rc=$?
  [ "$rc" = 2 ] || fail hooks "rm-home-gate did not deny the probe (exit $rc, expected 2)"
  echo "PASS [hooks] $(wc -w <<<"$HOOKS" | tr -d ' ') registered; the gate denies the probe"
}

echo "==> agent-scripts cloud deploy @ $SHA"
layer kernel kernel
layer rules rules
layer workflows workflows
layer skills skills
layer hooks hooks
finish
