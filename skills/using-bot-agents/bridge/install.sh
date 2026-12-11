#!/bin/zsh
# Deploy the bot-watch bridge and extension on this Mac, and run the bridge as a LaunchAgent.
#   install.sh           copy bin/ and extension/ to ~/.claude/bot-agent-watch/, (re)start the LaunchAgent,
#                        wait for /health, reload the extension so Chrome runs the new code
#   install.sh --check   compare the deployed copy with this checkout and print /health; changes nothing
# The extension itself is installed once by hand (chrome://extensions → Load unpacked →
# ~/.claude/bot-agent-watch/extension); its pinned key keeps the id ookgljfkcljjcingkggiidnkkmmpknfm.
set -euo pipefail
SRC=${0:A:h}
DEST=$HOME/.claude/bot-agent-watch
LABEL=com.ohyeh.bot-watch-bridge
PLIST=$HOME/Library/LaunchAgents/$LABEL.plist
die() { print -u2 "install: $*"; exit 1 }
NODE=${BOT_WATCH_NODE:-$(command -v node || true)}
[[ -n $NODE && -x $NODE ]] || die "node not found (set BOT_WATCH_NODE)"
# Keep package-manager symlinks so the LaunchAgent can use Node after an upgrade.
NODE=${NODE:a}
WANT=$($NODE -p "require('$SRC/extension/manifest.json').version")

drift() {
  local d=0 f
  for f in $SRC/bin/*.mjs $SRC/extension/*(.); do
    cmp -s $f $DEST/${f#$SRC/} || { print "drift: ${f#$SRC/}"; d=1 }
  done
  for f in $DEST/bin/*.mjs(N) $DEST/extension/*(.N); do
    [[ -e $SRC/${f#$DEST/} ]] || { print "drift: extra ${f#$DEST/}"; d=1 }
  done
  return $d
}

health() { $NODE $SRC/bin/bawctl.mjs health }

if [[ ${1:-} == --check ]]; then
  bad=0
  drift && print "deployed copy matches $SRC" || bad=1
  launchctl print gui/$(id -u)/$LABEL 2>/dev/null | grep -E '^\s*(state|pid) =' || { print "LaunchAgent $LABEL not loaded"; bad=1 }
  pnode=$(/usr/libexec/PlistBuddy -c 'Print :ProgramArguments:0' $PLIST 2>/dev/null || true)
  [[ -n $pnode && -x $pnode ]] || { print "LaunchAgent node missing: ${pnode:-no plist}"; bad=1 }
  h=$(health) || bad=1
  print -r -- $h
  [[ $h == *"\"version\":\"$WANT\""* ]] || { print "extension: not linked on version $WANT (Chrome closed, or not reloaded)"; bad=1 }
  exit $bad
fi

# The bridge runs only when started as a script (import.meta.main), which needs Node 24+.
(( ${$($NODE -p 'process.versions.node')%%.*} >= 24 )) || die "node $($NODE -v) is older than 24"
mkdir -p $DEST/bin $DEST/extension $DEST/logs ${PLIST:h}
for f in $DEST/bin/*.mjs(N) $DEST/extension/*(.N); do [[ -e $SRC/${f#$DEST/} ]] || rm -f $f; done
cp $SRC/bin/*.mjs $DEST/bin/
cp $SRC/extension/*(.) $DEST/extension/

cat > $PLIST <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key><array><string>$NODE</string><string>$DEST/bin/bridge.mjs</string></array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>10</integer>
  <key>StandardOutPath</key><string>$DEST/logs/bridge.out.log</string>
  <key>StandardErrorPath</key><string>$DEST/logs/bridge.err.log</string>
</dict></plist>
EOF

launchctl bootout gui/$(id -u)/$LABEL 2>/dev/null || true
for i in {1..10}; do launchctl bootstrap gui/$(id -u) $PLIST 2>/dev/null && break; (( i == 10 )) && die "launchctl bootstrap $PLIST failed"; sleep 1; done
for i in {1..40}; do health >/dev/null 2>&1 && break; sleep 0.25; done
health >/dev/null || die "bridge did not answer /health; see $DEST/logs/bridge.err.log"
# The extension reconnects within 30 s (its alarm); then reload it so it runs the code just copied.
for i in {1..80}; do [[ $(health) == *'"ext":"connected"'* ]] && break; sleep 0.5; done
if [[ $(health) != *'"ext":"connected"'* ]]; then
  [[ -f $DEST/bridge.jsonl ]] && grep -q '"ext-hello"' $DEST/bridge.jsonl && die "the extension did not reconnect within 40 s (Chrome closed, or the extension off)"
  # First install on a Mac: Chrome has not loaded the extension yet. The bridge runs; that is the next step.
  print "bridge running (LaunchAgent $LABEL), extension not linked yet. Next, once, in Google Chrome:"
  print "  chrome://extensions → Developer mode on → Load unpacked → $DEST/extension"
  print "then check: node $SRC/bin/bawctl.mjs health   (expect \"ext\":\"connected\" within 30 s)"
  exit 0
fi
# One health answer per check: version, generation and pid from the same snapshot (review: sol r4 B02).
gen() { [[ $1 =~ '"generation":([0-9]+)' ]] && print $match[1] || print 0 }
lpid=$(launchctl print gui/$(id -u)/$LABEL 2>/dev/null | awk '$1=="pid"{print $3}') || lpid=
fresh() { [[ -n $lpid && $1 == *"\"version\":\"$WANT\""* && $1 == *"\"pid\":$lpid}" ]] && (( $(gen $1) > g0 )) }
g0=$(gen "$(health)")
$NODE $SRC/bin/bawctl.mjs reload >/dev/null || die "the extension did not take the reload"
sleep 2
for i in {1..80}; do h=$(health) || h=; fresh "$h" && break; sleep 0.5; done
print -r -- $h
fresh "$h" || die "the extension did not come back on version $WANT within 40 s; see chrome://extensions (Errors)"
drift >/dev/null || die "deployed copy differs from $SRC after the copy"
print "installed: $DEST, LaunchAgent $LABEL, node $NODE, extension $WANT"
