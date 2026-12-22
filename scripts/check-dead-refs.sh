#!/usr/bin/env bash
# Fail when live guidance names a retired skill, agent, or command.
# Scope: kernel (global/*.md), routed rules,
# skills/*/SKILL.md and skills/*/references/*.md. Blockquote lines (`>`) are
# evidence quotes and are skipped.
# ponytail: static name list; when a skill/agent/command is retired, add its
# name here in the same change (git history is absent in tarball deploys).
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# Retired from skills-lock.json (git history, 2026-10-01) + names the
# 2026-10-01 remote-44 audit found referenced but never defined.
RETIRED='using-design-skills brainstorming canary-source-proof git-commit web-design-guidelines data-report hallmark writing-beats writing-fragments writing-shape research ask-nova using-skills
high-end-visual-design image-to-code imagegen-frontend-mobile
imagegen-frontend-web karpathy-guidelines migrate-to-shoehorn pierre-guard
refactor release-plannotator resolving-merge-conflicts review-renovate simplify
update-deps wait-what edit-article tmux-delegate diagnose bro
design-consensus qa-test-planner verification-before-completion html-diagram html-plan
gemini-deep-research grok-bot-watch defuddle diagnosing-bugs
archify wizard documentation-writing improve-codebase-architecture codebase-design'
# using-grok-bot-app is the owner's frozen legacy fallback, kept byte-identical to 51f75b8 (1.1.0).
files=$(ls "$ROOT"/global/*.md "$ROOT"/.agents/rules/*.md "$ROOT"/skills/*/SKILL.md \
  "$ROOT"/skills/*/references/*.md 2>/dev/null | grep -v '/skills/using-grok-bot-app/')
fail=0
for n in $RETIRED; do
  case "$n" in
    *-*) re="(^|[^[:alnum:]_-])${n}([^[:alnum:]_-]|\$)" ;;  # hyphenated: whole token
    *)   re="(\`/?${n}\`|(^|[[:space:](])/${n}\b)" ;;      # single word: backticked, or a /command
  esac
  hits=$(grep -nE "$re" $files | grep -vE '^[^:]+:[0-9]+:[[:space:]]*>' || true)
  [ -n "$hits" ] && { printf '%s\n' "$hits" | sed "s|$ROOT/||; s|^|dead-ref $n: |"; fail=1; }
done
# AGENTS.md: prose must not hard-code a roster count; the count drifts from skills/ and workflows/.
hits=$(grep -nE '\b[0-9]+ (canonical |live )?(recipes|skills|routers|workflows)\b' "$ROOT"/README.md "$ROOT"/global/README.md "$ROOT"/skills/*/SKILL.md || true)
[ -n "$hits" ] && { printf '%s\n' "$hits" | sed "s|$ROOT/||; s|^|hard-coded count: |"; fail=1; }
[ $fail -eq 0 ] && echo "dead-refs OK ($(echo $RETIRED | wc -w | tr -d ' ') retired names)"
exit $fail
