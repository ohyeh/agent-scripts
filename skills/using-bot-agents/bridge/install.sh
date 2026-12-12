#!/bin/zsh
# Deploy the bot-watch bridge and extension to ~/.claude/bot-agent-watch/ on this Mac.
set -euo pipefail
SRC=${0:A:h}
DEST=$HOME/.claude/bot-agent-watch
LABEL=com.ohyeh.bot-watch-bridge
PLIST=$HOME/Library/LaunchAgents/$LABEL.plist
die() { print -u2 "install: $*"; exit 1 }
NODE=${BOT_WATCH_NODE:-$(command -v node || true)}
[[ -n $NODE && -x $NODE ]] || die "node not found (set BOT_WATCH_NODE)"
NODE=${NODE:a}
WANT=$($NODE -p "require('$SRC/extension/manifest.json').version")

drift() {
  local d=0 f
  for f in $SRC/bin/*.mjs $SRC/extension/*(.); do cmp -s $f $DEST/${f#$SRC/} || { print "drift: ${f#$SRC/}"; d=1 }; done
  for f in $DEST/bin/*.mjs(N) $DEST/extension/*(.N); do [[ -e $SRC/${f#$DEST/} ]] || { print "drift: extra ${f#$DEST/}"; d=1 }; done
  return $d
}
health() { $NODE $SRC/bin/bawctl.mjs health }

$NODE $SRC/bin/poll-core.mjs --self-test >/dev/null || die "poll-core --self-test failed"

if [[ ${1:-} == --check ]]; then
  bad=0
  drift && print "deployed copy matches $SRC" || bad=1
  launchctl print gui/$(id -u)/$LABEL 2>/dev/null | grep -E '^\s*(state|pid) =' || { print "LaunchAgent $LABEL not loaded"; bad=1 }
  pnode=$(/usr/libexec/PlistBuddy -c 'Print :ProgramArguments:0' $PLIST 2>/dev/null || true)
  [[ -n $pnode && -x $pnode ]] || { print "LaunchAgent node missing: ${pnode:-no plist}"; bad=1 }
  h=$(health) || bad=1; print -r -- $h
  [[ $h == *"\"version\":\"$WANT\""* ]] || { print "extension: not linked on version $WANT"; bad=1 }
  exit $bad
fi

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
  <key>RunAtLoad</key><true/><key>KeepAlive</key><true/><key>ThrottleInterval</key><integer>10</integer>
  <key>StandardOutPath</key><string>$DEST/logs/bridge.out.log</string>
  <key>StandardErrorPath</key><string>$DEST/logs/bridge.err.log</string>
</dict></plist>
EOF

launchctl bootout gui/$(id -u)/$LABEL 2>/dev/null || true
for i in {1..10}; do launchctl bootstrap gui/$(id -u) $PLIST 2>/dev/null && break; (( i == 10 )) && die "launchctl bootstrap $PLIST failed"; sleep 1; done
for i in {1..40}; do health >/dev/null 2>&1 && break; sleep 0.25; done
health >/dev/null || die "bridge did not answer /health"
for i in {1..80}; do [[ $(health) == *'"ext":"connected"'* ]] && break; sleep 0.5; done
if [[ $(health) != *'"ext":"connected"'* ]]; then
  [[ -f $DEST/bridge.jsonl ]] && grep -q '"ext-hello"' $DEST/bridge.jsonl && die "extension did not reconnect within 40 s"
  print "bridge running, extension not linked yet (load $DEST/extension in chrome://extensions)"
  exit 0
fi
gen() { [[ $1 =~ '"generation":([0-9]+)' ]] && print $match[1] || print 0 }
lpid=$(launchctl print gui/$(id -u)/$LABEL 2>/dev/null | awk '$1=="pid"{print $3}') || lpid=
fresh() { [[ -n $lpid && $1 == *"\"version\":\"$WANT\""* && $1 == *"\"pid\":$lpid}" ]] && (( $(gen $1) > g0 )) }
g0=$(gen "$(health)")
$NODE $SRC/bin/bawctl.mjs reload >/dev/null || die "extension reload failed"
sleep 2
for i in {1..80}; do h=$(health) || h=; fresh "$h" && break; sleep 0.5; done
print -r -- $h
fresh "$h" || die "extension did not return on version $WANT within 40 s"
drift >/dev/null || die "deployed copy differs from $SRC"
print "installed: $DEST, LaunchAgent $LABEL, node $NODE, extension $WANT"
