#!/usr/bin/env bash
# PreToolUse · Artifact — publish 的 <title> 必須是「[<TAG>] [<TAG>]… <主題>」，至少一個 TAG，每個都要在白名單。
# 只查 .html 頁面；沒有 <title> 時看 title 參數。asset 上傳、帶 root 且路徑含 /project/ 的檔（型別 Artifact 資料）不查。
# TAG 白名單只在下面一行；新專案改這行即可。
# ponytail: 只掃 file_path 前 8KB（Artifact 也只掃這麼多找 <title>）
set -euo pipefail
IN=$(cat)
ACT=$(jq -r '.tool_input.action // "publish"' <<<"$IN")
[ "$ACT" = publish ] || exit 0
F=$(jq -r '.tool_input.file_path // empty' <<<"$IN")
[ -n "$F" ] && [ -f "$F" ] || exit 0
R=$(jq -r '.tool_input.root // empty' <<<"$IN")
[ -n "$R" ] && case "$F" in */project/*) exit 0 ;; esac   # typed data (Slides, Design, Design System) sits in project/; root may be relative, so no anchor
case "$F" in *.html|*.htm) ;; *) exit 0 ;; esac   # pages only; asset and data files carry no <title>
T=$(head -c 8192 "$F" | grep -o '<title>[^<]*</title>' | head -1 | sed 's/<[^>]*>//g' || true)
[ -n "$T" ] || T=$(jq -r '.tool_input.title // empty' <<<"$IN")   # Artifact falls back to the title input
TAGS='agent-scripts|healthgo|parking|ttpush|trading|ohyeh|citycoin'
grep -Eq "^(\[($TAGS)\] )+[^[].+" <<<"$T" && exit 0
echo "BLOCKED: artifact <title> 須為「[<TAG>] [<TAG>]… <主題>」，TAG ∈ {$TAGS}；目前：「${T:-<無 title>}」" >&2
exit 2
