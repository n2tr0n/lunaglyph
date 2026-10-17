# P4f Artist Workflow Acceptance — Execution

Baseline: clean `P4f`, HEAD `2209f8f`. User approved design, implementation summary
and recommended mixed ownership, then enabled Build and requested execution.
Authoritative plans moved from the permitted external Plan-mode directory here.
No Git writes. Existing checkout is the approved execution location; no worktree,
branch creation, dependency installation or corpus acquisition is authorized/needed.

## Progress

- [x] Task 1: new-document combined drawing/rearrangement; focused checks pass.
- [x] Task 2: authentic rearrangement, continued save/reopen, delivered PNG;
  focused checks pass. Independent whole-change review found no blocking issues.
- [x] Task 3: comparison sheet and guide generated/reviewed; limited drawer feedback
  recorded below, exact twelve-case equivalence unverified and not claimed.
- [x] Task 4: final matrix passed; independent review complete with no blocking
  findings; five-step Linux desktop acceptance reported. User requested P4 closeout;
  [final gate inventory/handoff](2026-10-17-p4-accepted-p5-handoff.md) reconciles scope.

Evidence: `.superpowers/sdd/2026-10-17-p4f-artist-workflow-implementation/`.
Scoped Linux P4f/P4 are closed as recorded in the final gate inventory. The final
regression matrix and manual gates remain
distinct from the focused development evidence below.

## Final automated matrix

`verify.py final final-1` completed all 31 sequential commands with exit 0.
The retained `final-1-results.json` records exact invocations, elapsed times,
log paths/hashes and counts. Electron checks used the authenticated headless
wrapper and pinned software rendering; explicit configuration paths are recorded
per command (full-UAO, original profile, and distinct accepted corpus profile).

Public core: 893 passed, one optional skip, zero failures (894 total).
Configured core: 894 passed, zero skips/failures. The matrix also covers all four
new workflow stages, personal banks/cross-profile lifecycle, split drawing,
authentic Freehand/Colorize, accepted corpus, shapes/Eyedropper/Fill under both
profiles, and whitespace checks. No inference of native desktop acceptance.

Fresh `check-evidence.py final-1` validation confirmed all 31 exit-zero results,
all log hashes, identical before/after manifests and all 1,226 current source/test/
config/resource identities. Retained artifact SHA-256 values:

- Results: `5f801ddf77f795d5394c2031f12bbc814d78420040028e28e718d9fa1deea896`
- Before/after identities: `81400ae68927dc526fe5d2c0c94d205f0f5b610c5f23b7b75d2ce6d2956a1879`
- Summary: `9af6d86c21668d0cca9b48c3156d862dbed2997beb698592af71211f27164837`

Integrated five-step normal-launch Linux desktop feedback is recorded below.

## Integrated Linux desktop acceptance — 2026-10-17

The user reported **“all five passed”** in response to the normal-launch checklist:

1. Create a motif with several tools, including a split-colour character.
2. Copy/Paste and overlapping Move, with correct Undo/Redo restoration.
3. Revise existing ordinary and split-colour artwork.
4. Save `.mb5`, close, reopen, and continue editing.
5. Export PNG matching the artwork without selection outlines or other UI.

This is user-reported integrated Linux workflow acceptance, not independently
observed desktop evidence, screenshots or another automated run. It supersedes
pending desktop-feedback wording. It does not establish exact twelve-character
drawer equivalence or expand the earlier tentative drawer feedback. Overall P4
gate reconciliation, cross-platform readiness, rights, bulk collection, optional
IME and BBS/ANSI fidelity remain separate.

Acceptance bookkeeping only: no source/test/config/resource changes. Fresh
`check-evidence.py final-1` passed again with all 31 log hashes and 1,226 current
identities unchanged; no product suites were rerun for this documentation update.

## Focused development evidence

Baseline public core: exit 0, 893 pass/one optional local-fixture skip (894 total).
No production changes were made; new tests exercise previously accepted operations.
Missing/altered expected-operation calibrations are not product RED/GREEN.

- New drawing: literal rectangle ring and eligible enclosed Fill, non-degenerate
  Line/Ellipse, personal bank/empty slot/preference isolation, Split Stamp/Freehand,
  physical-half Colorize/Eyedropper, ordinary Stamp/no-op Redo, Copy/Paste and
  overlapping Move, complete-context backward/forward history.
- Both authentic B5-0021/B5-0012: new split brush content, physical-half colour,
  line editing, continuation-crossing shaped clipped Paste/overlapping Move with
  retained new pair and omitted new pair recovery, exact history/source/resources.
- All three continue through two genuine window Close/reopen cycles and another
  saved edit. Actual native PNG destination files match committed-artwork RGBA
  with a visibly styled selection, populated floating-preview canvas and visible
  manager/nested chooser states (see the test-hardening limits below).
- `focused-1-results.json`: five sequential commands, all expected outcomes;
  normal ordinary/split/new exit 0; save and PNG calibration exit 1 at their
  intended assertions. All 1,226 captured source/test/script/package/corpus/config/
  font identities unchanged during this focused run.
- Draw calibration (`new-calibration-attempt-2.log`) and Move calibration
  (`move-calibration.log`) exit 1 at their intended expected-state assertions.
  Ordinary/split task completion checks and full new lifecycle also pass.
- Comparison generation (`comparison-1.log`) verifies all 12 encoded identities,
  widths, availability, literal cells and an actual delivered PNG. This is not
  user visual acceptance. Local outputs:
  `/tmp/opencode/p4f-artist-105Qmn/comparison.{mb5,png,json}`.

Initial test-authoring failures remain recorded: whole-snapshot Fill refusal
equality incorrectly disallowed legitimate `FILL_BARRIER` feedback; nested chooser
setup incorrectly assumed a personal bank existed in the authentic-only scratch
profile. Corrected test setup/assertions against existing production contracts,
not product behavior. Original failed logs remain; no resource/deadline/asserted
artwork invariants were relaxed.

## Ownership and rulings

- Sol owns integrated tests/lifecycle/clipboard oracles and coordination, effective
  effort not exposed. Luna/low (`openai/gpt-6-luna#low`,
  `ses_eb48355b2ffeGAcTLOQeZ7H86x`) authored the narrow guide/status draft; no helpers.
- Independent Sol/medium (`openai/gpt-6.1-sol#medium`,
  `ses_eb47afd5cffeXpSwBy3PMicm5i`) reviewed the complete unstaged change;
  no Electron tests or helper agents dispatched by the reviewer.
- Current feature checkout is the execution location; no new worktree/Git writes.
  Evidence is retained, overriding generic skill commit/cleanup instructions.
- Fill refusal may publish feedback while preserving artwork/context/history.
- Authentic-only overlay testing creates a scratch preference bank if needed;
  a complete session equality assertion proves that setup does not edit artwork.
- Test-only lifecycle functions accept explicit optional calibration arguments.

Full details/rationale and potential costs of rulings are retained in local
`progress.md`. This is not a pilot trial or a token/cost-savings claim.

## Independent review and deferred test-hardening notes

No Critical/Important findings. SPEC substantially aligned; QUALITY suitable to
continue final verification. Reviewer ran syntax checks and whitespace inspection,
not product tests. The coordinator retains two minor follow-ups rather than
expanding this pass:

1. Floating-preview content/intrinsic dimensions are checked, but its container's
   hidden/displayed bounds are not directly asserted before PNG export. Do not
   treat this as proof that the floating overlay was visibly displayed.
2. The new Colorize-return Eyedropper scenario checks one retained Split field;
   the separate existing Stamp-return Split test checks all four and the toggle.
   Broader same-return-path assertion coverage remains a nonblocking improvement.

Final matrix, human desktop/drawer checks, exhaustive repertoire and deferred
platform/BBS/ANSI/IME/bulk collection claims were not judged by the reviewer.
Native destination-dialog interaction is intentionally outside the automated
check; actual production writing is exercised and checked from disk. Pending
evidence/status bookkeeping remains coordinator-owned, not a passing result.

## Initial user sheet feedback — 2026-10-17

The user observed that the first row's two rightmost vertical lines looked equally
thin inline, but the right line looked perhaps twice as thick in the PNG viewer.
Do not infer that the drawer was compared or that all other examples were accepted.
Read-only decoded PNG inspection of the generated comparison sheet found:

- `a26a` ▏ at (140,40), 20×20 crop: only x-offset 0 nonblack, all 20 rows,
  RGB192 throughout (one solid column).
- `a279` ▕ at (200,40), 20×20 crop: offsets 17/18/19 nonblack across 20 rows;
  offset17 RGB87/17, offsets18/19 RGB192/39 (two principal columns plus faint edge).
- `geometry.js:12–14` draws U+258F geometrically with one inclusive column;
  U+2595 falls through to the pinned font via `renderer.js:32–37`.

The exported file therefore has a real glyph-coverage asymmetry; differing display
scaling may conceal it inline. This does not demonstrate that export differs from
the editor's committed pixels. No production/profile modification made. Web-drawer
appearance and whether this limit is acceptable still require user feedback.

Subsequent user feedback: the drawer is Chinese-language and lacks usable
instructions for them; identifying corresponding characters is difficult. They
observed thinner and thicker lines and said **“I *think* we are ok here.”** This is
tentative approval of the current appearance, not exact drawer character/byte
identification, full twelve-case comparison or overall Linux P4f acceptance.
Record the external comparison as limited/inconclusive; keep the thickness
asymmetry documented rather than inventing a matching/failing external oracle.
Do not require the user to decode the Chinese UI or reacquire research assets.
