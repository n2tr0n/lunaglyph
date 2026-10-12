# P4a — Overwriting freehand execution

Date: 2026-10-11
Status: Implemented and independently reviewed; final automated matrix passed. Scoped Linux Freehand functional acceptance reported by the user on 2026-10-11; remaining P4a scope and platform/BBS gates remain open.

## Authority and scope

The user approved the [design](2026-10-11-p4a-freehand-design.md),
[implementation plan](2026-10-11-p4a-freehand-implementation.md), mixed Luna/Sol
ownership, and Build execution in the current clean `P4a` checkout at `366f758`.
No staging, commits, branch changes or pushes were authorized or performed.
Approved temporary plans were moved into this repository; no competing external
copies remain.

Add Freehand (overwrite) beside Select/Text and the accepted spaces-only Stamp.
Capture exact brush bytes and Typing colours at press; fill intermediate anchored
grid positions, overwrite all intersected whole characters and preserve old
colours on uncovered cleared halves. Render live, keep interrupted strokes, and
commit one complete-context Undo transaction. Other edits/save/export/replacement
finish admitted drawing first. No project format, mapping, font or palette change.

Colour painting, eyedropper, shapes/fill, split-colour convenience, custom banks,
IME, half-block, ANSI serialization, full-collection validation, portability,
Windows/macOS and BBS fidelity remain out of scope. This does not complete P4a.

## Changes

- `app/big5/stroke-path.js`: captured-origin geometry, deduplicated bounded paths.
- `app/big5/stroke-edit.js`: physical-target whole-unit overwrite and context repair.
- `app/big5/freehand-command.js`: strict immutable bounded stroke command capture.
- `app/big5/session-freehand.js`: staged effective artwork, render-first publication,
  receipt-time deduplication, prefix retention and single history commit.
- `app/big5/{session,history,edit-history}.js`: effective dirty/history status and
  ordinary/lifecycle finalization barriers.
- `app/big5/{input,controller,panel,preview}.js`: trusted pointer input, bounded pump,
  primary-mouse fallback, owning-pointer termination, toolbar and live artwork.
- New `test/big5/{stroke-path,stroke-edit,freehand-command,freehand-history,session-freehand}.test.js`
  and `test/electron/freehand-{harness,input-tests,tests,faults,fault-preload}.js`.
- `package.json`: Freehand focused commands and bounded sequential aggregate groups.

## Evidence and failure history

Full logs, command JSON, hashes and source/test/config/resource/corpus identities
remain local under `.superpowers/sdd/2026-10-11-p4a-freehand-implementation/`.
The execution ledger is `progress.md`; final evidence uses `verified-*.log/json`
and `verified-identities.json`. Synthetic tests supplement authentic material.

- Baseline public: 721 tests, 720 pass, one optional local-resource skip.
- Geometry genuine behavioral RED/GREEN; independent literal paths include anchored
  width2, reverse/tie cases, bends, repeated anchors and maximum grid.
- Overwrite five behavioral RED failures against a no-op scaffold, then focused
  70/70 GREEN; literal complete-state partial-overlap expectations.
- Session/history RED/GREEN: initial unsupported begin assertions and dirty-query
  assertion; five dependent gated tests initially cancelled (not product RED).
- Core independent review identified queue deduplication occurring too late and
  mutable origin retention. Both regressions failed before correction; receipt-time
  filtering and captured origin passed review. ASCII x-1 admission was additionally
  rejected to retain the exact 24,000-anchor bound.
- Native UI/input RED: missing Freehand option and trusted held press still showing
  spaces. Native test delivery needed two rAF turns; injection completion was not
  DOM delivery. This was a harness scheduling correction, not relaxed assertions.
- Outside movement reached window/viewport rather than artwork despite capture.
  Active-stroke-only window/leave handling now ends on first observed departure;
  no clamping or held re-entry.
- Independent input review reproduced unrelated-pointer cancellation and a rapid
  fresh press replacing the terminal drain barrier before Save. Targeted native
  RED/GREEN verifies owning-pointer cancellation and admission blocked while the
  previous terminal work remains pending. Scoped correction review passed.
- Authentic split coverage initially selected ordinary pairs even in B5-0012.
  An explicit unequal-half assertion failed; fixture selection now requires an
  actual split pair. This is coverage correction evidence, not new product RED.
- Original monolithic aggregate timed out at240s during its last existing authentic
  workflow; earlier stages passed. That authentic runner independently passed its
  120s bound. The user explicitly approved splitting scheduling, not raising limits:
  `test:big5-all` now runs tools then workflows through separate authenticated Xvfb
  displays, each bounded by240s. All original and added checks remain included.

## Current verified state

Fresh results so far (all exit0; captured source/test/config/resource identities
unchanged):

| Check | Result |
| --- | --- |
| Public Node core | 745 total, 744 pass, one labelled optional skip |
| Expanded-profile isolated trusted input | Live/frozen alias/path/Undo/gated drain/cancellation/rapid-press Save |
| Original and expanded production interaction | Live pixels, physical overlap, sparse spacing, Undo, departure/re-entry, visible no-fit, Save, blur |
| Original and expanded authentic Freehand | Ordinary B5-0021 and genuinely split B5-0012, full-state Undo/Redo, two genuine Close/reopens, continued editing, artwork-only PNG, unchanged source/resources |

Final corrected-state matrix completed with all nine recorded invocations exiting
zero. Readback verified all nine log hashes and 418 unchanged source/test/script/
config/resource/corpus identities. Public core: 745 total, 744 pass, one labelled
optional local skip; configured core: 745/745, no skips or failures. The split
configured driver completed in 265.333s total with its two unchanged 240s group
bounds. All six bank stages passed (60.495s total). The original reviewed corpus
passed its explicit acceptance manifest (31 outcomes, 28 supported, three unchanged
exclusions; 4.242s). Both profile interaction/authentic runs passed, including
genuine split coverage, continued edits, Close/reopen and PNG. Exact argv, times,
configuration identities and hashes are in `verified-final-*.json` and the full
matching logs; previous `precoverage-*` records are historical, not final evidence.
Do not reuse historical click-stamp/P3 acceptance as Freehand evidence.

Independent whole-change review identified two Important integration-coverage gaps
(not confirmed product defects). Production-controller gated native Save/Undo/
cancelled Open and colour/tool/chooser/brush changes now exercise an actual bent
pending path without awaiting idle. A failing artwork batch with later input
pending now verifies retained state, displayed pixels, dirty status, PNG and Undo.
Test-only preload wrappers retain successful production renderer/I/O/history calls.
Temporary barrier-bypass and prefix-reset mutations each fail the new assertions;
restored code passes. This is mutation sensitivity, not retroactive product RED.
Scoped correction review passed with no Critical/Important findings. Native reverse
diagonal/odd-left and Escape checks, plus simulated window/capture/fallback events,
supplement those cases; simulations do not establish native desktop behavior.
The refreshed matrix includes these changed test files and passed. No unresolved
Critical/Important review finding remains. Subsequent drawing with changed controls
is not exhaustively covered; drain assertions establish frozen old-brush behavior,
not comprehensive native interaction acceptance.

## Linux feedback request and reported acceptance

After normal launch, select a character in the chooser and choose **Artwork tool →
Freehand (overwrite)**. Draw over ordinary and split-colour artwork, test left/right
and diagonal motion and two-cell spacing, release/leave/blur then use one Undo.
Save `.mb5`, close/reopen, continue drawing and export artwork-only PNG.

The user replied to the Linux testing request: “all works great, whats next?” and
then explicitly asked to “resolve the freehand acceptance first, and i will commit
then we can discuss that”. This is scoped user-reported Linux functional acceptance
of Freehand, dated 2026-10-11. It is not separate attestation of each checklist case,
nor screenshot/native event proof. The checklist above records what was requested,
not individually verified user cases.

Automated headless interaction/authentic checks and independent review are separate
evidence, recorded above; they do not establish native desktop compositor visibility.
Windows/macOS validation, BBS fidelity, remaining P4a colour painting and eyedropper,
and later polish remain outside this acceptance and unresolved. This does not complete
P4a. No product tests were rerun for this documentation status update.
