# Handoff prompt: P5.11 visual acceptance

Continue LunaGlyph's P5.11 visual acceptance in the existing `p5.11` worktree
for `/home/me/repo/moeB5ius`. Start with `git worktree list`, `git status
--short --branch`, and `git log -4 --oneline`. At handoff, `p5.11` was at
`8e27059`, with unstaged updates to the replay notes and P5 backlog. Preserve
those updates and any other existing work. Do not stage, commit, or push.

Read the worktree's `AGENTS.md`, the [latest replay and visual review][replay],
the [three verified editable-copy exceptions][copies], and the
[P5.11 backlog][backlog]. Use the current notes as the source of truth if
further decisions were recorded after this handoff.

## What is settled

- The full pinned offline run replayed 5,168 distinct text originals. Of
  the 5,165 successful saves, all reopened with the same editor artwork and
  dimensions; pinned playback was exact for 4,667, cursor-only for 89,
  and different in other ways for 409. There were no unexpected failures.
- The user accepted CRLF for 15 files individually and then explicitly
  approved the 371 remaining files at most 80 columns wide whose pinned
  replay matches the save exactly after converting only lone LF to CRLF.
  This is 386 of the 408 lone-LF cases. The 371 were approved by rule,
  not individually viewed. Strict original-byte replay counts did not
  change. The user also judged the orphan `¢` in `2754.ans` not artwork.
- Keep `3853.ans` and `5769.ans` (row overflow) and `5822.ans` (malformed
  Big5 pair) as refused, unchanged originals with verified editable
  `.ans` and `.mb5` preview copies. Their hashes and preview checks are
  documented; do not reopen those decisions.

## Where to resume

Start with a small batch of three wide files, e.g. `1606.ans`, `23.ans`,
and `474.ans`. The seven outstanding wide files are `1606`, `210`, `222`,
`23`, `4300`, `474`, and `5616`. The user chose small batches with a separate
decision for each file and requested full-width views before accepting
`75.ans` and `4260.ans`. Show original LF and saved CRLF at the same full
width and height, with enough rows to show the whole piece. Label the
standard 80×24 PTT result separately. Record each decision and keep
offering batches while the user wants to continue.

After the wide cases, review the 15 lone-LF files whose normalized replay
still differs in final cursor position: `1175`, `1427`, `1466`, `1863`,
`3824`, `600`, `610`, `611`, `612`, `625`, `628`, `890`, `892`, `894`,
and `960`. Separately ask whether the 89 baseline cursor-only differences
are acceptable. Get user approval before changing playback semantics or
accepting new exceptions. The named desktop BBS client and live PTT checks
remain open; offline visuals do not close them.

## Reproduce evidence if needed

Use `/home/me/repo/moeB5ius/.local-corpus/` in the original checkout.
The full report and `files.jsonl` are in `p511-final-row-verified.BiDBGG/full/`;
the copy hashes and previews are in `p511-editable-preview-copies.JRIOnH/`.
The ledger and approved-group hashes are in the [replay notes][replay].
Use the tracked headless wrapper, the pinned upstream asset manifest, and
the replay guide's `--collection … --only NAME` command for standard
screenshots. Compare fresh source/save hashes and parser results with the
full ledger before showing them.

For full-width diagnostics, the last session copied the existing replay
harness to `/tmp/opencode`, adjusted only that copy's viewport constants and
expected PNG dimensions (13×26 pixels per cell), and used `--file` for the
original and verified save. It ran under the same Xvfb/software-rendering
setup and checked input hashes and feed equivalence. Recreate those captures
as needed; prior `/tmp/opencode/ptt-visual-*` files are disposable. Do not
change the tracked 80×24 harness for this purpose.

Record approvals in the replay notes and update the P5 backlog. Keep
user visual approval separate from automated diagnostic evidence and strict
replay totals. The handoff adds no new approvals and changes no product code.

[replay]: ../../development/ptt-term-replay.md#latest-replay-triage--crlf-diagnostic
[copies]: ../../development/ptt-term-replay.md#editable-copies-of-the-three-remaining-previews
[backlog]: ../../final-polish.md#p511--big5-ansi-and-pttbbs-acceptance
