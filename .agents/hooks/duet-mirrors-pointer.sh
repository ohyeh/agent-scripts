#!/usr/bin/env bash
# SessionStart hook: point the model at the Duet A-zone mirror, so a local session
# can follow the owner's Duet preferences. stdout from SessionStart becomes context.
# Prints nothing on a host without the agent_automation clone.
set -u
idx="$HOME/github/agent_automation/duet-mirrors/INDEX.md"
[ -r "$idx" ] || exit 0
cat <<EOF
Duet A-zone mirror (owner's Duet preferences): read $idx first, then the files it routes to.
The kernel (global/AGENTS.md) wins on conflict; quote both lines to the owner.
EOF
exit 0
