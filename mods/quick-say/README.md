# quick-say

Eight combos for 前情提要 → 調查 → 規劃期 → 指揮 → 審查 → 驗收 → 收工, with three modes.
Digits fill the full combo into the prompt box. Read or edit it, then press Enter to send.

## Modes

| Mode | Header button | At the end of a main-agent answer |
|---|---|---|
| 手動 | ○ 手動 | Send nothing. |
| 半自動 | ◐ 半自動 | Check the git gate, then the closing “shall I?” gate; otherwise nothing. The dim combo suggestion was removed in 0.6.2 (0 of 45 were taken). |
| 自動 | ⚡ 自動 | Run the same gates first; otherwise send 續跑 or 驗收, or stop. |

The button cycles 手動 → 半自動 → 自動 → 手動.
Use `/quick-say mode 手動|半自動|自動` or `manual|semi|auto` to set the mode.
Use `/quick-say mode` to read it. The choice uses store key `quick-say.mode`.
A new session keeps 手動; every other stored value starts 半自動. Auto never carries over.
The old `quick-say.auto` key is ignored.

The git gate checks files this session edited but did not commit, and its commits absent from
the upstream. Its once-per-state key is the dirty files only, so the commit the gate asked for
does not fire it again. The “shall I?” gate reminds the agent to act within scope, or ask once and stop.
Each gate fires once per state. Gates and auto sends share a cap of four consecutive mod prompts.
A composer or bridge prompt from the owner, or a mode change, resets the count and clears the stop reason.

Auto stops if the last non-✈ line ends in `？` or `?`, if four mod prompts were sent,
or if the small model picks `none`. Its stop reasons are `agent 在問問題`,
`連續送滿 4 句`, and `猜不到下一句`. While 自動 is stopped, its gates also pause until the owner types.
半自動 keeps the gates active.
The model chooses only 續跑, 驗收 (combo 9), or none. 續跑 uses the mod's short continuation
text, not a digit combo. Every mod-sent prompt uses plugin origin, never `asUser`, and ends
with `APPROVES_NOTHING`: it grants no new approval.

## Combos

| Key | Name | Purpose |
|---|---|---|
| 3 | 審查 | Second-model review: freeze the input, dispatch an independent reviewer on a different model from the author, selected by the review ladder, with the REVIEW/VERIFY template, return a BLOCK to the same reviewer after the fix, quote each VERDICT. Approves no push, deploy or remote write. |
| 4 | 更深的問題 | Find the deeper question behind repeated discussion. |
| 5 | 前情提要 | Read in full the handoff, the one it continues from, its artifacts, Working Methods records and run dirs, the project's rules, notes, tools and its own memory (found first, wherever the project keeps it), the global rules the handoff cites, shared memory by tool and topic as a lead, and the previous session (older sessions only through footprints, unless the owner asks); list which methods worked or failed with records, and the handoff's cautions; check the checkpoint live (read-only); report each source read or not, then stop. |
| 6 | 規劃期 | Show a state model first; add code signatures for cross-module or interface work; write the plan after agreement. |
| 7 | 調查 | Investigate before changing anything: route with using-decision-tree, then reproduce and isolate breakage, or use unknowns-discovery for unclear asks; report root cause and evidence. |
| 8 | 指揮＋loop | Direct workers through implementation, review and acceptance until the recorded end conditions hold; check each worker on dispatch, wake on products, errors, idleness and stalls, and check a worker right after changing its instructions. |
| 9 | 驗收 | Check model transitions and tasks against real product evidence; reviewers take objective issues, then a scope／direction card for the owner. |
| 0 | 收工 | Check delivery, write the handoff (Working Methods with run records carried forward; a class correction routed through maintenance §2) and memory submission, and record the next checkpoint. |

`/quick-say` shows or hides the band and lists all full texts.
The owner's texts and the model's `when` hints live in `hooks/phrases.ts` (data only; `{{<hotkey>}}` embeds another combo's text). `register.ts` checks the list once on load.

## Band and log

```
▌quick say v0.8.12 · 8 combos · 半自動 [ ◐ 半自動 ][ ▸ open ][ hide ]
```

The band starts folded. Open/fold and hide choices persist across sessions.
Use `/quick-say` to show it after hide. Narrow headers use ○, ◐ or ⚡, plus fold and hide
icons. Labels use display cells and cut with …; short row budgets remove combo rows first.
A stopped auto header adds `· 停：<原因>` without dim text.

Each shown combo, sent prompt, gate and stop appends one JSON row to
`~/.local/state/quick-say/<YYYY-MM-DD>-<sid8>.log`.
Rows contain `at` (ISO), `mode`, `event` (shown/sent/stopped/gate), `combo`, and `reason`.
A log write error goes to the debug log and does not hold the prompt.

## Changes from 0.4.0

- Replace the auto on/off button with the three-mode button.
- Remove `/quick-say auto`; use `/quick-say mode` instead.
- Replace 5 接手, 6 審過再做, 7 離席照做, 8 進度續跑, and 9 做完推送 with the new combos.
- Keep 0 收工 and append the checkpoint sentence. Add key 4; remove no digit hotkey.
- Keep fold, open, hide and the bare `/quick-say` command.

## Limits

- Key 3 can be taken by the workers band with three or more workers, and key 4 with four or
  more; the band drawn later wins.
- Auto acts only at turn completion. It cannot act while the agent runs mid-turn.
- Slash-prefixed combos: whether Enter treats the filled text as a slash command is
  **UNCONFIRMED**, pending a real engine check.
- The git gate tracks Edit, Write and NotebookEdit, not edits through Bash scripts.
- Commit paths use `git -C <dir>`, a leading `cd <dir> &&`, or the session folder.
  Quoted paths and `pushd` can be missed. A branch without an upstream has no unpushed check.
- Each main-agent answer can use one small-model call in semi-auto or auto mode.
- Digit buttons need an empty prompt and a band that fits `maxRows`. To type a prompt that
  starts with 3–9 or 0 while the band is open, put a space first.

## Install

```
/plugin install quick-say@agent-scripts
```
