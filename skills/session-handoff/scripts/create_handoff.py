#!/usr/bin/env python3
"""
Smart scaffold generator for handoff documents.

Creates a new handoff document with auto-detected metadata:
- Current timestamp
- Project path
- Git branch (if available)
- Recent git log
- Modified/staged files
- Handoff chain linking
- Working Methods rows and Standing Authorizations of the continued handoff
- Timeline `user` rows from this session's own log

Usage:
    python3 create_handoff.py [task-slug] [--continues-from <previous-handoff>]
    python3 create_handoff.py "implementing-auth"
    python3 create_handoff.py "auth-part-2" --continues-from 2024-01-15-auth.md
    python3 create_handoff.py  # auto-generates slug from timestamp
    python3 create_handoff.py --self-test
"""

import argparse
import hashlib
import os
import re
import socket
import subprocess
import sys
import tempfile
from datetime import datetime
from pathlib import Path

import resume_pack
from validate_handoff import (FENCE, NONE_ROW, PREV_ROW, RETIRED_ROW, chain_method_rows, check_timeline,
                              check_working_methods, norm, record, scan_for_secrets)

QUOTE = 200  # characters of a user message kept in its Timeline row; the log holds the rest


def run_cmd(cmd: list[str], cwd: str = None) -> tuple[bool, str]:
    """Run a command and return (success, output)."""
    try:
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            cwd=cwd,
            timeout=10
        )
        return result.returncode == 0, result.stdout.strip()
    except (subprocess.TimeoutExpired, FileNotFoundError):
        return False, ""


def writer() -> str:
    """Read the writer identity when exactly one CLI supplies it."""
    writers = [
        f"{cli} session {os.environ[var]}"
        for cli, var in (("claude-code", "CLAUDE_CODE_SESSION_ID"), ("codex", "CODEX_THREAD_ID"))
        if os.environ.get(var)
    ]
    if len(writers) == 1:
        return writers[0]
    return "UNCONFIRMED (expected exactly one of CLAUDE_CODE_SESSION_ID or CODEX_THREAD_ID)"


def carried_methods(prev: Path) -> tuple[list[str], list[str]]:
    """Method rows of the continued handoff's chain, once each, plus the rows that cite no run record."""
    rows, unrecorded = {}, []
    chain, errors = chain_method_rows(prev.read_text(), prev.parent)
    if errors:
        raise SystemExit("; ".join(errors))
    gone = {(norm(m["what"]), record(m["old"])) for m in map(RETIRED_ROW.fullmatch, chain) if m}
    for row in chain:
        if NONE_ROW.fullmatch(row) or RETIRED_ROW.fullmatch(row):
            continue
        m = PREV_ROW.fullmatch(row)
        if not m or not record(m["rec"]):
            unrecorded.append(row)
            continue
        if (norm(m["what"]), record(m["rec"])) in gone:
            continue
        rows.setdefault(norm(row), row if m["cond"] else f"{row} · unknown")
    return [f"- {r}" for r in rows.values()], unrecorded


def write_ledger(prev: Path, rows: list[str]) -> str:
    """Write an immutable methods snapshot and return its link."""
    if not rows:
        return ""
    data = ("# Methods ledger\n\n## Working Methods\n\n" + "\n".join(rows) + "\n").encode()
    name = f"methods/{hashlib.sha256(data).hexdigest()}.md"
    ledger = prev.parent / name
    ledger.parent.mkdir(exist_ok=True)
    try:
        with ledger.open("xb") as out:
            out.write(data)
    except FileExistsError:
        if ledger.read_bytes() != data:
            raise SystemExit(f"Damaged methods ledger: {ledger}")
    return f"Methods ledger: [{ledger.name[:12]}](./{name}) · {len(rows)} rows\n\n"


def carried_authorizations(prev: Path) -> str:
    """Standing Authorizations of the continued handoff, word for word, under one heading however long the chain is."""
    raw = prev.read_text()
    masked = re.sub(FENCE, lambda m: re.sub(r"[^\n]", " ", m[0]), raw)
    head = re.search(r"^(#{2,6})[ \t]*Standing Authorizations[ \t#]*$", masked, re.M | re.I)
    if not head:
        return ""
    end = re.search(rf"^#{{1,{len(head[1])}}}[ \t]", masked[head.end():], re.M)
    body = raw[head.end():head.end() + end.start() if end else None]
    return re.sub(r"^### Carried forward\n+", "", body.strip(), flags=re.M).strip()


def own_log():
    """This session's log, when exactly one CLI names the session and exactly one log matches."""
    claude, codex = os.environ.get("CLAUDE_CODE_SESSION_ID"), os.environ.get("CODEX_THREAD_ID")
    if bool(claude) == bool(codex):
        return None
    home = Path.home()
    logs = (list(home.glob(f".claude/projects/*/{claude}.jsonl")) if claude
            else list(home.glob(f".codex/sessions/*/*/*/rollout-*-{codex}.jsonl*")))
    return logs[0] if len(logs) == 1 else None


def user_rows(user_txt: str) -> tuple[str, list[str]]:
    """The COUNT line and one Timeline row per user message of a pack's user.txt."""
    *messages, count = user_txt.splitlines()
    rows = []
    for line in messages:
        when, _, text = line.partition("  ")
        if scan_for_secrets(text):
            rows.append(f"| {when} | user | [TODO: this message looks like it holds a secret; quote it by hand, redacted] |")
            continue
        text = text.strip().replace("|", "\\|")
        rows.append(f"| {when} | user | 「{text[:QUOTE]}{'…' if len(text) > QUOTE else ''}」 |")
    return count, rows


def get_git_info(project_path: str) -> dict:
    """Gather git information from the project."""
    info = {
        "is_git_repo": False,
        "branch": None,
        "recent_commits": [],
        "modified_files": [],
        "staged_files": [],
    }

    # Check if git repo
    success, _ = run_cmd(["git", "rev-parse", "--git-dir"], cwd=project_path)
    if not success:
        return info

    info["is_git_repo"] = True

    # Get current branch
    success, branch = run_cmd(["git", "branch", "--show-current"], cwd=project_path)
    if success and branch:
        info["branch"] = branch

    # Get recent commits (last 5)
    success, log = run_cmd(
        ["git", "log", "--oneline", "-5", "--no-decorate"],
        cwd=project_path
    )
    if success and log:
        info["recent_commits"] = log.split("\n")

    # Get modified files (unstaged)
    success, modified = run_cmd(
        ["git", "diff", "--name-only"],
        cwd=project_path
    )
    if success and modified:
        info["modified_files"] = modified.split("\n")

    # Get staged files
    success, staged = run_cmd(
        ["git", "diff", "--name-only", "--cached"],
        cwd=project_path
    )
    if success and staged:
        info["staged_files"] = staged.split("\n")

    return info


def find_previous_handoffs(project_path: str) -> list[dict]:
    """Find existing handoffs in the project."""
    handoffs_dir = Path(project_path) / ".claude" / "handoffs"
    if not handoffs_dir.exists():
        return []

    handoffs = []
    for filepath in handoffs_dir.glob("*.md"):
        # Extract title from file
        try:
            content = filepath.read_text()
            match = re.search(r'^#\s+(?:Handoff:\s*)?(.+)$', content, re.MULTILINE)
            title = match.group(1).strip() if match else filepath.stem
        except Exception:
            title = filepath.stem

        # Parse date from filename
        date_match = re.match(r'(\d{4}-\d{2}-\d{2})-(\d{6})', filepath.name)
        if date_match:
            try:
                date = datetime.strptime(
                    f"{date_match.group(1)} {date_match.group(2)}",
                    "%Y-%m-%d %H%M%S"
                )
            except ValueError:
                date = None
        else:
            date = None

        handoffs.append({
            "filename": filepath.name,
            "path": str(filepath),
            "title": title,
            "date": date,
        })

    # Sort by date, most recent first
    handoffs.sort(key=lambda x: x["date"] or datetime.min, reverse=True)
    return handoffs


def get_previous_handoff_info(project_path: str, continues_from: str = None) -> dict:
    """Get information about the previous handoff for chaining."""
    handoffs = find_previous_handoffs(project_path)

    if continues_from:
        # Find specific handoff
        for h in handoffs:
            if h["filename"] == Path(continues_from).name:
                return {
                    "exists": True,
                    "filename": h["filename"],
                    "path": h["path"],
                    "title": h["title"],
                }
        sys.exit(f"--continues-from {continues_from}: no such handoff in .claude/handoffs/")

    # No explicit link means a fresh start: the latest handoff may belong to another task.
    return {"exists": False}


def generate_handoff(
    project_path: str,
    slug: str = None,
    continues_from: str = None,
    model: str = None
) -> str:
    """Generate a handoff document with pre-filled metadata."""

    # Generate timestamp and filename
    now = datetime.now()
    timestamp = now.strftime("%Y-%m-%d %H:%M:%S")
    file_timestamp = now.strftime("%Y-%m-%d-%H%M%S")

    if not slug:
        slug = "handoff"

    # Sanitize slug
    slug = slug.lower().replace(" ", "-").replace("_", "-")
    slug = "".join(c for c in slug if c.isalnum() or c == "-")

    filename = f"{file_timestamp}-{slug}.md"

    # Create handoffs directory
    handoffs_dir = Path(project_path) / ".claude" / "handoffs"
    handoffs_dir.mkdir(parents=True, exist_ok=True)

    filepath = handoffs_dir / filename

    # Gather git info
    git_info = get_git_info(project_path)

    # Get previous handoff info for chaining
    prev_handoff = get_previous_handoff_info(project_path, continues_from)

    # Build pre-filled sections
    branch_line = git_info["branch"] if git_info["branch"] else "[not a git repo or detached HEAD]"

    # Recent commits section
    if git_info["recent_commits"]:
        commits_section = "\n".join(f"  - {c}" for c in git_info["recent_commits"])
    else:
        commits_section = "  - [no recent commits or not a git repo]"

    # Modified files section
    all_modified = list(set(git_info["modified_files"] + git_info["staged_files"]))
    if all_modified:
        modified_section = "\n".join(f"| {f} | [describe changes] | [why changed] |" for f in all_modified[:10])
        if len(all_modified) > 10:
            modified_section += f"\n| ... and {len(all_modified) - 10} more files | | |"
    else:
        modified_section = "| [no modified files detected] | | |"

    # Handoff chain section
    if prev_handoff.get("exists"):
        chain_section = f"""## Handoff Chain

- **Continues from**: [{prev_handoff['filename']}](./{prev_handoff['filename']})
  - Previous title: {prev_handoff.get('title', 'Unknown')}
- **Supersedes**: [list any older handoffs this replaces, or "None"]

> Review the previous handoff for full context before filling this one."""
    else:
        chain_section = """## Handoff Chain

- **Continues from**: None (fresh start)
- **Supersedes**: None

> This is the first handoff for this task."""

    methods, auth = "", ""
    if prev_handoff.get("exists"):
        rows, unrecorded = carried_methods(Path(prev_handoff["path"]))
        methods = write_ledger(Path(prev_handoff["path"]), rows)
        carried = carried_authorizations(Path(prev_handoff["path"]))
        auth = f"\n\n### Carried forward\n\n{carried}" if carried else ""
        print(f"Methods ledger holds {len(rows)} row(s); carried the Standing Authorizations of {prev_handoff['filename']}.")
        for r in unrecorded:
            print(f"NOT carried, cites no run record: {r[:160]}")

    count_line = "[TODO: the `COUNT <n>` line from `resume_pack.py` (SKILL.md RESUME Step 3b) run on this session's own log]"
    message_rows = "| [TODO: time] | user | [TODO: one row per line the filter printed, in order] |"
    log = own_log()
    if log:
        try:
            _, files, _ = resume_pack.prepare(log, None)
            count, rows = user_rows(files["user.txt"])
            count_line, message_rows = f"`{count}`", "\n".join(rows)
            print(f"Filled {len(rows)} Timeline user row(s) from {log}.")
        except (Exception, SystemExit) as e:
            print(f"Timeline user rows NOT filled ({type(e).__name__}: {e}); run resume_pack.py on this session's log.")
    else:
        print("Timeline user rows NOT filled (no single log for this session); run resume_pack.py on it.")

    # Generate the document
    content = f"""# Handoff: [TASK_TITLE - replace this]

## Session Metadata
- Created: {timestamp}
- Project: {project_path.replace(str(Path.home()), "~")}
- Written by: {writer()}
- Model: {model or "[TODO: model ID this session runs as; pass --model]"}
- Host: {socket.gethostname().split(".")[0]}
- Branch: {branch_line}
- Session duration: [estimate how long you worked]

### Recent Commits (for context)
{commits_section}

{chain_section}

## Current State Summary

[TODO: Write one paragraph describing what was being worked on, current status, and where things left off]

## Immediate Next Steps

1. [TODO: One next action checked against the latest user corrections and authorization] — Source: [TODO: user quote + date | user-reviewed work record, file:line or section]

[TODO: If there is no requested next step, state that none is recorded and that agent proposals are outside the approved scope.]

## Blockers/Open Questions

[TODO: Name any unverified item or anything likely to look settled. Write "None" if clear.]

- [ ] [TODO: List any blockers]
- [ ] Q-1: [TODO: open question] - Suggested: [TODO: default]
  - ans:

**Start here** — [TODO: List the artifact paths or URLs the next step needs first, or write "None". List every other required read in Artifacts.]

## Working Methods

{methods}- [TODO: what it does, on which device or env] · [TODO: worked | failed] · [TODO: YYYY-MM-DD] · [TODO: one run record: path:line or commit sha] · [TODO: conditions it held under, or unknown]

[TODO: Add this session's rows, and copy from the ledger the rows the next step uses; then delete this line. Do not copy the rest. Drop a ledger row only as `- retired: <what> · <old record> · <record that replaced it>`. Write `- none · <reason>` only when the task used no method worth repeating.]

## Standing Authorizations

[TODO: Each standing approval the user gave this session, quoted with its date and the scope it covers; revoked or used-up ones with the user's words; "None" if there are none]{auth}

## Timeline

### Nodes

| # | Time (UTC) | Asked (user quote) | Achieved (files, behavior) | Evidence | Status |
|---|------------|--------------------|----------------------------|----------|--------|
| 1 | [TODO: start–end] | [TODO: 「verbatim request」] | [TODO: what changed] | [TODO: sha / test output / page] | [TODO: verified / open / dropped] |

### Rows

`user.txt` of this session: {count_line}

| Time (UTC) | Who | Event (user quote verbatim, or the state change and its evidence) |
|------------|-----|------------------------------------------------------------------|
{message_rows}
| [TODO: time] | agent | [TODO: commit / push / deploy / worker start or stop, with its evidence] |

## Codebase Understanding

### Architecture Overview

[TODO: Document key architectural insights discovered during this session]

### Critical Files

| File | Purpose | Relevance |
|------|---------|-----------|
| [TODO: Add critical files] | | |

## Work Completed

### Tasks Finished

- [ ] [TODO: List completed tasks]

### Files Modified

| File | Changes | Rationale |
|------|---------|-----------|
{modified_section}

### Decisions Made

| Decision | Options Considered | Rationale |
|----------|-------------------|-----------|
| [TODO: Document key decisions] | | |

## Pending Work

### Agent Proposals (not requested)

- [TODO: an idea of this session with no Source, or "none". Never present a proposal as the user's scope]

### Mistakes and Corrections

- [TODO: What went wrong or what the user corrected, with evidence and the fix. Name an existing proposal by filename. Write "none" if there were none]
- [TODO: For a correction of a class of behavior: the user's words, the record they pointed at, the check the next session does first (also an Immediate Next Step), and where maintenance §2 put it]

### Ruled-Out Paths

- [TODO: if blocked — Path / Evidence / Cost per ruled-out approach; successors must not re-verify]

### Deferred Items

- [TODO: file or backlog row that holds each deferred item, and why. Name where it lives; do not copy a proposal's text here]

## Context for Resuming Agent

### Important Context

[TODO: This is the MOST IMPORTANT section - write critical information the next agent MUST know: project conventions the next step depends on (branch rules, file layout), each with its source file, and existing shared-memory submissions by filename]

### Assumptions Made

- [TODO: Claims not run yet. A method that ran goes in Working Methods, not here.]

### Potential Gotchas

- [TODO: Document things that might trip up a new agent]

## Environment State

- Remote hosts holding artifacts: [TODO: host:absolute-path, or none; do not infer absence from local disk]

### Tools/Services Used

- [TODO: List relevant tools and their configuration]

### Active Processes

- [TODO: Note any running processes, servers, etc.]

### Environment Variables

- [TODO: List relevant env var NAMES only - NEVER include actual values/secrets]

## Artifacts

- [TODO: one row per product of this session: `- <path or URL> · artifact|md|memory|run-dir|other · must-read: yes|no · <what it holds>`; `- none · <reason>` if there is none]

## Related Resources

- [TODO: Add links to relevant docs and files. Mark each: user-reviewed: <date> or no]

---

**Security Reminder**: Before finalizing, run `validate_handoff.py` to check for accidental secret exposure.
"""

    # Write the file
    filepath.write_text(content)

    return str(filepath)


def self_test():
    with tempfile.TemporaryDirectory() as tmp:
        hd = Path(tmp) / ".claude" / "handoffs"
        hd.mkdir(parents=True)
        link = "## Handoff Chain\n- **Continues from**: [prev.md](./prev.md)\n\n"
        full, old = "CDP · worked · 2026-11-23 · run/s.md:2 · Android", "adb · failed · 2026-11-20 · run/s.md:9"
        (hd / "prev.md").write_text(
            "## Handoff Chain\n- **Continues from**: None (fresh start)\n\n"
            f"## Working Methods\n### a\n- {full}\n### b\n- {full}\n- {old}\n- proxy · worked · 2026-11-20 · used before · x\n\n"
            "## Standing Authorizations\n\n「可以」 (12-01)\n\n### Carried forward\n\n「好」 (11-30)\n\n## Timeline\n")
        rows, unrecorded = carried_methods(hd / "prev.md")
        assert rows == [f"- {full}", f"- {old} · unknown"] and len(unrecorded) == 1
        # the validator accepts exactly what was carried, and refuses it with one row missing
        doc = lambda r: link + "## Working Methods\n" + "\n".join(r) + "\n\n## Next\n"
        assert check_working_methods(doc(rows), hd) == [] and check_working_methods(doc(rows[:1]), hd)
        # with the ledger the new handoff needs none of the rows, and the next one still gets them
        line = write_ledger(hd / "prev.md", rows)
        new = line + "- adb v2 · worked · 2026-12-01 · run/s.md:20 · Android\n- retired: adb · run/s.md:9 · run/s.md:20\n"
        assert check_working_methods(link + "## Working Methods\n\n" + new, hd) == []
        (hd / "next.md").write_text(link + "## Working Methods\n\n" + new)
        again, _ = carried_methods(hd / "next.md")
        assert again == ["- adb v2 · worked · 2026-12-01 · run/s.md:20 · Android", f"- {full}"], again
        assert "· 2 rows" in write_ledger(hd / "next.md", again)
        # another handoff that continues prev.md cannot change what next.md links
        write_ledger(hd / "prev.md", rows[:1])
        assert check_working_methods((hd / "next.md").read_text(), hd) == []
        # a missing snapshot stops the next handoff instead of shortening the chain
        snap = hd / re.search(r"methods/\w+\.md", line)[0]
        kept = snap.read_bytes()
        snap.unlink()
        try:
            carried_methods(hd / "next.md")
            raise AssertionError("missing ledger was accepted")
        except SystemExit:
            snap.write_bytes(kept)
        (hd / "n.md").write_text("## Working Methods\n- None fallback · worked · 2026-12-01 · run/s.md:5 · API\n\n"
                                 "## Standing Authorizations\n\n```\nDo not deploy.\n```\n\n## Next\n")
        assert len(carried_methods(hd / "n.md")[0]) == 1
        assert "Do not deploy." in carried_authorizations(hd / "n.md")
        secret = "password" + ' = "hunter2hunter2"'
        assert "hunter2" not in "".join(user_rows(f"2026-12-22T01:00:00  {secret}\nCOUNT 1\n")[1])
        assert carried_authorizations(hd / "prev.md") == "「可以」 (12-01)\n\n「好」 (11-30)"
        count, lines = user_rows("2026-12-22T01:00:00  a | b COUNT 9\n2026-12-22T01:01:00  " + "x" * 300 + "\nCOUNT 2\n")
        assert count == "COUNT 2" and len(lines) == 2 and lines[1].endswith("…」 |")
        assert check_timeline(f"## Timeline\n`{count}`\n" + "\n".join(lines) + "\n") == []
    print("self-test ok")


def main():
    if sys.argv[1:] == ["--self-test"]:
        return self_test()
    parser = argparse.ArgumentParser(
        description="Create a new handoff document with smart scaffolding"
    )
    parser.add_argument(
        "slug",
        nargs="?",
        default=None,
        help="Short identifier for the handoff (e.g., 'implementing-auth')"
    )
    parser.add_argument(
        "--continues-from",
        dest="continues_from",
        help="Filename of previous handoff this continues from"
    )
    parser.add_argument(
        "--model",
        help="Model ID this session runs as (no CLI exposes it in the environment)"
    )

    args = parser.parse_args()

    # Get project path (current working directory)
    project_path = os.getcwd()

    # Check for existing handoffs to suggest chaining
    if not args.continues_from:
        prev_handoffs = find_previous_handoffs(project_path)
        if prev_handoffs:
            print(f"Found {len(prev_handoffs)} existing handoff(s).")
            print(f"Most recent: {prev_handoffs[0]['filename']}")
            print(f"Use --continues-from <filename> to link handoffs.\n")

    # Generate handoff
    filepath = generate_handoff(project_path, args.slug, args.continues_from, args.model)

    print(f"Created handoff document: {filepath}")
    print(f"\nNext steps:")
    print(f"1. Open {filepath}")
    print(f"2. Replace [TODO: ...] placeholders with actual content")
    print(f"3. Focus especially on 'Important Context' and 'Immediate Next Steps'")
    print(f"4. Run: python3 ~/.agents/skills/session-handoff/scripts/validate_handoff.py {filepath}")
    print(f"   (Checks for completeness and accidental secrets)")

    return filepath


if __name__ == "__main__":
    main()
