# P4a Eyedropper execution ledger

Date: 2026-10-11. Approved bounded chat design; Build authorized in the current
checkout. Baseline rechecked: clean `P4a`, HEAD `5fd362f` (`colorizor accepted`).
Implementer: explicitly resolved `openai/gpt-6.1-sol#medium`; independent reviewer:
`openai/gpt-6.1-sol#medium`; status-documentation worker: `openai/gpt-6-luna#low`.
No helpers, Git write actions, staging, commits or pushes. Coordinator owns final
aggregate verification.

## Approved contract

- Add **Eyedropper (sample once)** to the existing Artwork tool dropdown. Remember
  the previous non-eyedropper tool. A successful primary click samples then returns;
  Escape cancels/returns without sampling. A failed sample does not return.
- Either physical half resolves the owning unit's exact encoded bytes, never a
  Unicode/CP437 reencoding. Typing FG/BG come from the literal clicked physical cell.
  Update both Stamp/Freehand brush choice and legacy Stamp into spaces/Replace unit
  choice. Do not alter banks/navigation, Split/Apply controls, cursor/selection,
  artwork/source/resources, dirty state, Undo or Redo.
- Retain drawing safeguards: rectangle, preview, chooser, composition/quarantine,
  blocked/closed and pending replacement states reject sampling. Finish an existing
  stroke first. No drag sampling, duplicate legacy mouse edit, or drawing after
  automatic return in the same held gesture. Guard epoch/resource/panel/input
  ownership and stale async preview results. Activation retains the existing
  Select/Text/default-brush reset. Accepted tools otherwise retain their semantics.

## Implementation

`app/big5/session.js`: local `sampleArtwork` API, deliberately not a menu/native
command. Own-data request capture and ingress/execution validation precede owner
lookup/glyph availability. It joins the existing edit queue and synchronously
accepts the current input/panel owner before publishing Typing colours; it does not
render artwork or move/commit history. The synchronous acceptance callback updates
only transient panel choices; arbitrary callbacks are not admitted through IPC.

`app/big5/controller.js`: captures panel, active resources and epoch; rejects
replacement/quarantine/retired-panel ownership at actual acceptance.

`app/big5/input.js`: guarded pointer-only one-shot sampling, Escape cancellation,
existing-stroke drain, and gesture consumption through release. Legacy `mousedown`
is consumed rather than selecting or editing. `app/big5/panel.js`: previous-tool
memory, atomic exact-byte choices/Typing swatches, cancellation and generation/epoch
checks; existing brush-preview generation protects against older async results.

Tests added: `test/big5/session-eyedropper.test.js` and
`test/electron/eyedropper-{process-tests,harness,tests}.js`.

## RED / GREEN evidence

All logs below are retained under `/tmp/opencode/`. All Electron invocations were
sequential on isolated authenticated Xvfb via the tracked wrapper, with the unchanged
120s outer limit and pinned software runtime; no desktop display or full aggregate
was used. Process-test child bound: 115s inside the outer 120s invocation.

| Exact command | Result | Log |
| --- | --- | --- |
| `node --test test/big5/session-eyedropper.test.js` (before production edits) | exit 1; two missing-sampling-API assertions | `eyedropper-session-red.log` |
| `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/eyedropper-process-tests.js` (before production edits) | exit 1; production dropdown lacks Eyedropper, after successful pinned-resource startup | `eyedropper-ui-red.log` |
| `node --test test/big5/session-eyedropper.test.js` | exit 0; 3/3 | `eyedropper-session-green2.log` |
| `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/eyedropper-process-tests.js --config app/big5/data/default-config.json` | exit 0; 11 PASS groups | `eyedropper-ui-default-final2.log` |
| `timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/eyedropper-process-tests.js` | exit 0; 10 PASS groups | `eyedropper-ui-original-final.log` |
| `npm run test:big5` | exit 0; 770 pass, one optional local-resource skip, zero failures/cancellations (771 tests) | `eyedropper-big5-final.log` |

Intermediate failures were test-fixture issues, not passing evidence:
`eyedropper-ui-green-attempt1.log` used unsupported A451 in the narrower original
profile; repaired to supported A265 without weakening the replacement assertion.
`eyedropper-ui-default-final.log` supplied an incomplete glyph-availability double;
repaired to `{available:true, reason:null}` and identified pending previews by their
literal byte identities. Both failure logs are retained. Subsequent passing logs
above cover the corrected tests and final production state.

Fresh checks cover complete snapshot preservation (except intended Typing colours),
Undo and retained Redo, exact byte choices through actual pointer Stamp/Freehand and
legacy Stamp/Replace, all four return tools, trusted Escape, held movement, nonprimary
and modifier rejection, rectangle/preview/chooser guards, gated stroke drain,
Escape/tool staleness and queued/fresh rejection during a native failed replacement.
Isolated real session/input/panel tests additionally cover missing glyph, blocked,
refused, composition/quarantine, disposal, stale epoch/panel and old-preview failure;
these simulated lifecycle checks are not native desktop acceptance.

Authentic original files are manifest-hash checked before/after. Literal assertions:
503/B5-0021 `(2,0)` has owner bytes `[249,221]`, both halves FG8/BG0;
376/B5-0012 `(11,1)` has `[162,171]`, owner FG15/BG0 and continuation FG8/BG7.
Both halves are sampled without state/source/history edits. The default-profile run
also asserts noncanonical A2CC `[162,204]` (not A451) through both-half sampling and
subsequent actual Freehand. The original profile lacks those aliases and does not
claim that configured alias check; the pure synthetic test checks A2CC too.

Resource identities: default profile
`c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`;
wrapper default `.local-corpus/moebius-experiment/profile-v1/config.json`, profile
`d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`.
Both enforce UMing face0/font
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`, runtime
`linux-electron-28.0.0-chrome-120.0.6099.56-software` and the existing rendering settings.

Final log SHA256s: default `d0e82d5756a5715a7ad3435aca5e4a78d5399985c67d5eb5d87c35aaadbc472c`;
original `2110e52941afcd4ef5ec02476648048d12769e687193b4fdff9549a65855bec9`;
public Node `a84e10041ff067bf38bdef674cdfcb08ed60b4eea0921edc9cb66c19c770bca2`.
`git diff --check` passed. Changes remain unstaged.

## Final coordinator verification and user-reported acceptance

Independent Sol spec/quality review passed with no findings. Reviewer independently
ran the three pure sampling tests and `git diff --check`; there was no concurrent
Electron execution. Coordinator final verification passed all 13 sequential commands
(exit 0); this matrix includes the prior 11-command Colorize final matrix plus the two
Eyedropper process profiles. Public `test:big5`: 771 total, 770 pass, one optional
skip; configured `test:big5-all`: 771/771, no skips. Eyedropper UI: default profile
11 PASS groups, original profile 10 PASS groups. Existing aggregate: 86 native PASS
groups; banks: 26 PASS groups; six bounded workflow stages passed. Corpus status is
`pass-reviewed-outcomes`: retain 31 reviewed outcomes, comprising 28 supported renders
and three exclusions.

The exact 13 commands, sequential exits, durations, and log SHA256s are recorded in
`/tmp/opencode/eyedropper-final-results.json`; logs are
`/tmp/opencode/eyedropper-final-00.log` through `eyedropper-final-12.log`. All 13 log
hashes were independently recomputed and matched. Full identity recheck covered 1,161
files with zero changes, recorded in
`/tmp/opencode/eyedropper-final-identity-recheck.json`. The matrix includes two
separate unchanged 240s groups, focused checks at 120s each, and banks at 120s/stage.
No concurrent Electron runs occurred. Independent review and final verification are
complete. The user subsequently reported on 2026-10-11, “it works.” This records
scoped Linux functional acceptance of the Eyedropper slice, not per-case attestation,
screenshot evidence, or independent native-platform proof. These headless checks do
not establish Windows/macOS readiness or BBS fidelity.
No new editable-save/PNG semantics were added or claimed. With prior Stamp, Freehand
and Colorize acceptance, this completes scoped Linux P4a, not all P4. Eyedropper cursor
styling remains a P6 polish idea only; no implementation
is authorized by recording that idea.
