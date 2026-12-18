#!/usr/bin/env python3
"""Canonical, line-exact W-retro candidate extractor for Claude, Codex, Grok, and agy.

Fixes the 41/534 wrong-line defect in ad-hoc ex.py by using jq's `input_line_number`
instead of second-truncated timestamp + substring guessing.
"""
import calendar
import glob
import json
import os
import re
import sqlite3
import subprocess
import sys
import time

CLAUDE_USER = r'''def txt: if type=="string" then . else (map(if .type=="text" then .text elif .type=="image" then "[image]" else empty end)|join(" ")) end;
     def slash: ((capture("<command-name>(?<c>[^<]*)</command-name>") // {}) | .c // "") + " " + ((capture("<command-args>(?<a>[^<]*)</command-args>") // {}) | .a // "");
     select(.origin.kind!="plugin" and .isMeta!=true) | .timestamp as $ts
     | (if (.toolUseResult|type)=="object" and (.toolUseResult|has("answers")) then (.toolUseResult as $r | [$r.answers|to_entries[] | "Q: \(.key[0:60])… → A: \(.value|tostring)\(($r.annotations[.key].notes? // "") as $n | if $n!="" then " (note: \($n))" else "" end)"] | join("  ||  "))
        elif .type=="user" and ((.message.content|type)=="string" or (.message.content|map(.type)|index("tool_result"))==null) then .message.content|txt
        elif .type=="attachment" and .attachment.type=="queued_command" then .attachment.prompt|txt
        else empty end) as $t
     | select($t|test("^\\s*<(?!pasted_content|command-|!-- attach|!-- reply)|^Base directory for this skill|^Stop hook feedback|^This session is being continued|^Another Claude session sent a message|^The .+ plugin sent a message")|not)
     | "\(input_line_number)\t\($ts[0:19])\t\(if ($t|test("^\\s*<command-")) then ($t|slash) else $t end | gsub("[\\r\\n\\t]+";" "))"'''

CODEX_USER = r'''select(.type=="response_item" and .payload.type=="message" and .payload.role=="user")
     | ([.payload.content[]? | if .type=="input_text" then .text elif .type=="input_image" then "[image]" else empty end] | join(" ")) as $t
     | select($t|test("^\\s*(# AGENTS\\.md instructions|<(?!image)[a-z_]+[ >])")|not)
     | "\(input_line_number)\t\(.timestamp[0:19])\t\($t|gsub("[\\r\\n\\t]+";" "))"'''

GROK_USER = r'''select(.params.update.sessionUpdate=="user_message_chunk") | (.timestamp|todate) as $ts | .params.update
     | (.content | if type=="string" then ((fromjson? | objects) // {type: "text", text: .}) else . end) as $c
     | select(($c|type)=="object" and $c.type=="text") | ($c.text|tostring) as $t
     | select($t|test("^\\s*<system-reminder>")|not)
     | "\(input_line_number)\t\($ts[0:19])\t\((($t|capture("^The user sent a message while you were working:\\s*<user_query>\\n?(?<q>[\\s\\S]*?)\\n?</user_query>\\s*If the user is asking") // {}) | .q // $t) | gsub("[\\r\\n\\t]+";" "))"'''


def run_jq(filt, path):
    with open(path, "rb") as fh:
        r = subprocess.run(["jq", "-r", filt], stdin=fh, capture_output=True)
    return [l for l in r.stdout.decode("utf-8", "replace").split("\n") if l]


def pb(b):
    i = 0
    r = {}
    while i < len(b):
        k = 0
        s = 0
        while True:
            c = b[i]
            i += 1
            k |= (c & 0x7F) << s
            s += 7
            if c < 0x80:
                break
        f, w = k >> 3, k & 7
        if w == 0:
            v = 0
            s = 0
            while True:
                c = b[i]
                i += 1
                v |= (c & 0x7F) << s
                s += 7
                if c < 0x80:
                    break
        elif w == 2:
            n = 0
            s = 0
            while True:
                c = b[i]
                i += 1
                n |= (c & 0x7F) << s
                s += 7
                if c < 0x80:
                    break
            v = b[i : i + n]
            i += n
        elif w == 1:
            v = b[i : i + 8]
            i += 8
        elif w == 5:
            v = b[i : i + 4]
            i += 4
        else:
            break
        r.setdefault(f, []).append(v)
    return r


def main():
    if len(sys.argv) < 4:
        print("usage: extract-candidates.py <machine_key> <W0_UTC> <W1_UTC>", file=sys.stderr)
        sys.exit(2)
    machine, w0, w1 = sys.argv[1], sys.argv[2], sys.argv[3]
    home = os.path.expanduser("~")
    t0 = calendar.timegm(time.strptime(w0, "%Y-%m-%dT%H:%M:%S")) - 86400
    out = []
    stat = {}

    def add(cli, sid, lines):
        for l in lines:
            ln_s, _, rest = l.partition("\t")
            ts, _, text = rest.partition("\t")
            if not (w0 <= ts <= w1):
                continue
            out.append([machine, ts + "Z", cli, sid[:8], int(ln_s), text[:400], ""])
            stat[cli] = stat.get(cli, 0) + 1

    def recent(pat):
        return [f for f in glob.glob(os.path.join(home, pat), recursive=True) if os.path.getmtime(f) >= t0]

    for f in recent(".claude/projects/*/*.jsonl"):
        add("claude", os.path.basename(f), run_jq(CLAUDE_USER, f))
    for f in recent(".codex/sessions/2026/*/*/*.jsonl"):
        add("codex", os.path.basename(f)[-42:-6], run_jq(CODEX_USER, f))
    for f in recent(".grok/**/updates.jsonl"):
        add("grok", os.path.basename(os.path.dirname(f)), run_jq(GROK_USER, f))

    agy_dir = os.path.join(home, ".gemini/antigravity-cli/conversations")
    for i in sorted({os.path.basename(f).split(".")[0] for f in recent(".gemini/antigravity-cli/conversations/*")}):
        db_path = os.path.join(agy_dir, i + ".db")
        if not os.path.exists(db_path):
            continue
        try:
            con = sqlite3.connect("file:" + db_path + "?mode=ro", uri=True)
            rows = con.execute("select idx,metadata,step_payload from steps where step_type=14 order by idx").fetchall()
            con.close()
        except Exception:
            stat["agy_err"] = stat.get("agy_err", 0) + 1
            continue
        for idx, m, p in rows:
            try:
                sec = pb(pb(m)[1][0])[1][0]
                ts = time.strftime("%Y-%m-%dT%H:%M:%S", time.gmtime(sec))
                u = pb(pb(p)[19][0])
                t = u.get(2, [b""])[0].decode("utf-8", "replace")
            except Exception:
                stat["agy_parse"] = stat.get("agy_parse", 0) + 1
                continue
            if not (w0 <= ts <= w1):
                continue
            t = re.sub(r"^<USER_REQUEST>\n?|\n?</USER_REQUEST>[\s\S]*$", "", t)
            out.append([machine, ts + "Z", "agy", i[:8], idx, " ".join(t.split())[:400], ""])
            stat["agy"] = stat.get("agy", 0) + 1

    for r in sorted(out, key=lambda r: r[1]):
        print(json.dumps(r, ensure_ascii=False))
    print(json.dumps(["STAT", machine, stat]), file=sys.stderr)


if __name__ == "__main__":
    main()
