# Visible-colour Fill — early artist checkpoint

Date: 2026-10-28. **Prototype interaction feedback pending, not feature completion.**

## Current checkpoint — approved 14-partial replacement (2026-10-29)

**Latest checkpoint: safely fill and skip impossible cells.** The user approved
this after the real demo2 still refused due to original labels and protected
blocks, not the added grey strip. Restart and retry **the same user file**:

```text
/home/me/repo/moeB5ius/.superpowers/sdd/2026-10-28-visible-colour-fill/proof-green/visible-fill-demo2.mb5
```

Click the black background with Fill/bright-green foreground. Safe parts and all
five added grey blocks should fill; label letters, isolated label spaces and
protected existing blocks remain unchanged. A notice says how many cells were
left unchanged. Undo/Redo applies to the whole changed result as one operation.
No-change/skipped-only clicks preserve history and report that nothing changed.
This is deliberately not a uniform pixel flood fill: impossible black gaps remain.

Configured actual-pointer proof exercised that exact file at SHA256
`3c21a754c27fac47205917d3a512bcb8ee751bf278befb0a70c54cea3f454b27`, verified
the five grey blocks, protected labels/spaces, warning, full-context Undo/Redo,
genuine save/reopen, exported PNG and continued editing. Original bytes unchanged.
Filled copy/PNG are under `skip-proof/user-demo2-filled.{mb5,png}` in the evidence
root; no user file was overwritten. Focused59/59; public1013 passed/one optional
skip/zero failures. Scoped independent review found no issues. Desktop feedback
and the remaining controls/full authentic matrix/final feature acceptance are
still pending. All earlier refusal descriptions/counts below are historical.

**Odd-column fix:** the user reproduced refusal after drawing grey half-blocks.
The previous demo's even-column alignment missed it. Approved matching now crosses
spaces and already-selected partials' old boundaries, covering both partial cells
without changing original connectivity or consuming text/unselected glyphs.
The current demo mixes odd/even grey blocks and is here:

```text
/home/me/repo/moeB5ius/.superpowers/sdd/2026-10-28-visible-colour-fill/pairing-proof/block-fill-demo.mb5
```

Restart and retry the user's own grey-block drawing as well as this demo: choose
Fill/bright-green foreground and click black, then Undo/Redo. Automated proof
passes for all14 odd/even placements, exact context/history, genuine editable
save/reopen, continued editing and PNG equality. Focused52/52; public1006 passed,
one optional skip, zero failures. Independent scoped Sol/medium review found no
issues and separately ran focused52/52. Logs are `pairing-*` in the existing evidence
root. This is not yet revised desktop acceptance. Older counts/paths below are
historical. Unpairable spaces against protected text/full blocks may still refuse;
the fix does not authorize arbitrary glyph replacement or bright BG storage.

The user approved turning touched `▁ ▂ ▃ ▄ ▅ ▆ ▇ ▏ ▎ ▍ ▌ ▋ ▊ ▉`
into whole two-cell `█`, intentionally overwriting their other visible colour.
Original-state connectivity, same-colour no-op and unsupported visible barriers
remain. This supersedes the partial-preservation/refusal descriptions below.

Restart the app and open this **label-free** demo:

```text
/home/me/repo/moeB5ius/.superpowers/sdd/2026-10-28-visible-colour-fill/partial-demo-verified/block-fill-demo.mb5
```

Choose Fill and a bright foreground. Click the black background to test all14
partial replacements together, then Undo/Redo. Undo should restore the original
partial shapes and split green/blue colours. To test one block in isolation,
Undo and click its coloured portion. This is a request for early scoped feedback,
not a claim of desktop acceptance.

The labelled A–E demo is alongside it as `visible-fill-demo.mb5`. C/E now become
full blocks; D remains originally disconnected. Its surrounding black can still
refuse because single spaces embedded in labels lack a legal blank partner.
The label-free demo isolates the newly supported black-background behavior;
it does not remove that real limitation from arbitrary artwork.

Revision verification:47/47 focused tests; public1001 passed/one optional skip,
zero failed; configured production pointer proof verifies all14 on black,
whole-partial bright/normal replacement, disconnected D, exact Undo/Redo, genuine
partial save/reopen and exported PNG pixel equality. Scoped independent
Sol/medium review reported no findings. Full authentic Fill matrix, remaining
mouse controls and final whole-feature review/acceptance remain pending.
Logs/artifacts are under the evidence root's `partial-*` paths. No Windows/macOS,
BBS, full-feature acceptance or publication claims. Changes stay unstaged.

## Latest update — bright Fill conversion

Task2a is now implemented: bright foreground Fill can convert ASCII-space pairs
to exact-profile Big5 full blocks without iCE or bright BG. A necessary blank
helper retains identical visible pixels. Bytes/unused attributes/owners change
only under the [approved conversion amendment](2026-10-28-bright-fill-conversion-design.md);
Undo restores them exactly, including cursor/selected-half context.

**Quit and restart the app before retrying bright Fill on A in the same demo.**
It should now recolour the joined space/block region without the former error.
The updated demo is also retained at
`.superpowers/sdd/2026-10-28-visible-colour-fill/task2a/proof-green/visible-fill-demo.mb5`.
Actual bright proof and unchanged helper pixels passed under trusted input.
Normal A–E checks remain. Bright fill requiring a partial-block BG conversion
still refuses the whole click, now with the accurate representation message.

Task2a automation:10/10 new conversion tests,41/41 focused Fill tests; public
995passed/one existing optional skip/zero failures. Source-loaded Node/production
RED preceded conversion code; public suite and configured proof passed afterward.
Full logs/baselines are in the existing evidence root's `task2a/` directory.
The sections below describe the earlier checkpoint where noted; its blanket
bright-space refusal and no-byte-change claim are superseded by this update.
Final authentic converted save/reopen/PNG checks, remaining controls and independent
whole-feature review are still pending; no final desktop acceptance is inferred.

Authority: [approved design](2026-10-28-visible-colour-fill-design.md) and
[implementation plan](2026-10-28-visible-colour-fill-implementation.md).

## Implemented slice

The pure visible-region graph handles supported blocks, spaces, split attributes
and whole-hidden non-block content without changing bytes. A narrow production
path now uses left-click Typing FG and a native-pixel seed. Bright fills that need
BG writes refuse atomically with explicit feedback. Ordinary visible text and
unsupported shapes remain barriers. No geometry/font/model/project changes.

**Right-click/Ctrl/Shift controls remain pending** for Task3. Alt sampling and
Escape chooser are deferred. Do not infer the full Moebius-style interaction set
from this prototype. Existing artist-guide descriptions are not yet final for
this in-progress slice; the toolbar guidance identifies the prototype explicitly.

## How to try the focused example

1. Launch normally with `npm start`; the agent has not launched on the desktop.
2. Open the generated, local-only editable project:
   `.superpowers/sdd/2026-10-28-visible-colour-fill/proof-green/visible-fill-demo.mb5`.
   It uses the shipped full-UAO profile and current UMing face0/runtime. If exact
   resources are unavailable, use the existing resource recovery, not substitution.
3. Select **Fill** and a normal foreground colour, such as dark red. Left click:
   - **A:** green spaces/full block should recolour together from either end.
   - **B:** green portion should recolour; blue right half stays blue.
   - **C/D:** left connected green should fill; the green square beyond the black
     gap should stay separate. Clicking that right square fills only that square.
   - **E:** the lower green part should fill without changing the blue upper area.
4. Undo/Redo should restore/reapply each complete click. No need to save over the
   fixture; close without saving if you want to retry the unchanged example.

Report whether these boundaries feel right. This is early feedback before the
remaining controls and final authentic-workflow matrix, not final acceptance.

## Verified evidence and limits

- Initial baseline focused Node:18/18 passed.
- Task1 expected RED: missing surface API/new strict request; GREEN28/28.
- Task2 Node RED: missing native-point helper and incorrect refusal diagnostic.
- Task2 focused Node GREEN:31/31 passed, no skips/cancellations.
- Production trusted-pointer proof RED at the mixed space/full-block assertion;
  GREEN passes A from all physical seeds, B/C/D/E, exact native pixels and Undo/
  Redo, plus bright-BG refusal/checkpoint preservation. Explicit completion marker.
- Fresh public suite:985 passed, one existing optional local-fixture skip,
  zero failures/cancellations (986tests total).
- Test screenshot and fixture retained in `proof-green/`; synthetic artwork is
  labelled as such. No authentic visible-block/full-workflow proof claimed yet.

Exact proof command (with `MOEB5_FILL_ARTIFACTS` selecting the retained directory):

```bash
MOEB5_FILL_PROOF=1 MOEB5_FILL_ARTIFACTS=.superpowers/sdd/2026-10-28-visible-colour-fill/proof-green timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/fill-process-tests.js --config app/big5/data/default-config.json
```

Full logs and baseline/source/config/artifact identities are under ignored
`.superpowers/sdd/2026-10-28-visible-colour-fill/`. Recovery ledger:
`.superpowers/sdd/2026-10-28-visible-colour-fill-implementation/progress.md`.

No full configured aggregate, adapted complete Fill suites, authentic save/reopen/
PNG matrix or independent final review claimed for this checkpoint. Old Electron
Fill interaction assertions still describe the previous BG-only contract and are
to be deliberately adapted in Tasks3/4, not weakened or counted as passing here.
Windows/macOS/BBS/release and performance parity remain unclaimed. All changes
remain unstaged; no commits, staging, resets, cleanup or asset acquisition.
