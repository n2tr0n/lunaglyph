# P2d desktop feedback refinement

Approved in chat after the first HITL checkpoint; Build execution authorized.
Starting branch `p2d---traditional-chinese-support`, clean HEAD `4537d00`.
The user committed the prior work; no agent Git writes are authorized.
Execution paused on the user's `stop` and resumed on their `continue`.
The branch/HEAD were rechecked: still `4537d00`; refinement changes are unstaged.
The same Luna session was resumed, not replaced or duplicated.

## User feedback and contract

Historical checkpoint: the user reported all other desktop checks passed;
script filters within All, horizontal/vertical Blocks banks, and black glyph
surrounds were then pending separate acceptance. The user has since explicitly
accepted all three refinements on Linux. This is reported manual acceptance only,
not new automation or screenshot evidence.

- All remains the exact complete catalogue, including encoded aliases and
  unavailable entries. Its chooser adds All scripts, Han characters, Hiragana,
  Katakana, Bopomofo and Other filters. Han identifies a script shared by Chinese
  and Japanese, not inferred language. Filters are ephemeral chooser browsing;
  choosing navigates to the original complete All bank/slot without insertion.
  Cancel restores prior navigation. Existing stored bank numbers and seven-group
  preference contracts remain unchanged.
- Rename Blocks/shading to Blocks. Page 1 contains horizontal increasing-height
  blocks and top-edge items; page 2 contains vertical increasing-width blocks and
  right-edge items. Full block may appear on each page. Keep unused F-key slots
  empty, never mix orientations just to fill them. The chooser omits padding and
  selects the corresponding fixed orientation bank slot.
- No shading page or invented mapping. The existing profile-specific F9FE → U+2593
  remains accessible in All; it is not asserted to be a universal Big5 shading set.
- Make the outer glyph-button background black in the bar/grid. Preserve actual
  preview Typing colours, selection outlines and keyboard focus visibility.
- No profile/font change, IME work, custom banks, BBS claim or storage migration.

## Execution checklist

- [x] Scoped Luna/medium catalogue/view/CSS implementation with focused RED/GREEN
- [x] Coordinator Sol review and RED/GREEN correction of orientation ordering and sparse-profile chooser mapping
- [x] Final scoped fresh Sol review of padding, exact-byte selection, chooser and colours
- [x] Fix Important hidden-filter keyboard focus trap with native RED/GREEN
- [x] Affected public/configured core, focused native bank and regression checks
- [x] Record evidence and new desktop refinement checks; leave changes unstaged
- [x] User explicitly accepted all three desktop refinements on Linux (reported; no new automation/screenshots)

Worker `openai/gpt-6-luna#medium`, session `ses_ed8ef7cb9ffeaU7lzNaBqkw70N`;
no helpers. Files: character-banks.js, character-bank-view.js, big5.css and their
focused unit/native tests. Sol owns docs, integration verification and final review.
New logs use `refinement-*` in the existing ignored evidence directory, retaining
the previous implementation's once-only accounting unchanged. No second collection
for the completed implementation task is authorized or performed.

Verification commands (repository root):

```bash
node --test test/big5/character-banks.test.js
timeout --kill-after=5s 120s bash scripts/headless-run.sh node_modules/.bin/electron test/electron/character-banks-harness.js --view --config .superpowers/sdd/2026-10-10-p2d-character-banks-implementation/uao-config.json
npm run test:big5
timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5-all
```

Final focused native input/persistence/authentic/process and diagnostic commands
use the same 120-second headless wrapper and explicit full config documented in
the acceptance handoff. No timeout increases, refreshed baselines or user desktop
automation. Verification is not new human acceptance.

## Review gates

Sol's scoped independent review of the Luna delta must check:

1. Every script filter retains original byte aliases and unavailable statuses;
   filter choice only browses, filtered selection maps to complete All indices.
2. Padded block slots cannot type spaces or throw; grid omits padding and maps
   vertical selections back to page 2. Full-block duplication does not change
   immutable byte identity or chooser cancellation behavior.
3. Empty/unavailable profiles retain honest initial-category fallback. Unsupported
   layout capacity refuses explicitly rather than silently losing aliases.
4. Black surrounds leave canvas content/Typing colours unchanged and selected/
   focus states visible. Detached labels/stale asynchronous previews stay guarded.
5. No change to profile hashes, persisted schema, exact All bank numbering,
   session edits/history, resources or accepted corpus baselines.

Desktop follow-up after automated verification:

- All → Choose character → try Han/Hiragana/Katakana/Bopomofo/Other; selection
  locates the correct fixed complete bank without inserting, Cancel restores it.
  Tab/Shift+Tab stays usable within both All and non-All choosers.
- Blocks page 1 horizontal/page 2 vertical; unused slots do nothing.
- Glyph bar and chooser surrounds are black and comfortable; coloured previews
  and cyan selection/focus remain clear.

The user's prior “all others passed” is retained; do not ask to repeat every
accepted desktop check without a newly observed regression.

## Execution evidence

- Luna handoff: focused unit9/9 and native view pass; no helpers or Git writes.
- Coordinator review found Important orientation ordering/index defects: entries
  were byte-sorted despite point-order membership, total bank count used compacted
  grid entries, and choosing vertical glyphs used compacted indices instead of
  padded page positions. Added independently authored pinned-profile increasing-
  fill literals and sparse-profile native two-page/vertical/shared-full-block tests.
- Pure RED:10 tests/8pass/2fail for ordering. Native initial RED fixture violated
  the existing ten-pair picker contract; retained and corrected only the fixture.
  Native RED-02 reproduced sparse bank count failure. Fix preserves point order,
  counts the two actual block pages and maps chooser selection to orientation
  banks (retaining current page for a shared full-block identity).
- Native GREEN exit0. Pure GREEN attempt had9/10 because a pre-refinement assertion
  still expected byte-sorted aliases across different edge types; corrected to
  grouped same-glyph aliases, without changing encoding expectations. All attempts
  retained as `refinement-review-*`; final full matrix running for the corrected state.
- Final fresh scoped review: `openai/gpt-6.1-sol#low`, session
  `ses_ed8e4c360ffeV3JJifQ26U5I4i`, read-only, no test/native concurrency or helpers.
- The full final verification matrix is `verify-refinement.py` in the ignored
  evidence directory; nine sequential commands, unchanged120/240-second bounds.
  Each log/metadata records argv, exit/time/counts, source/test/config/resource
  hashes. Prior implementation's once-only usage record is unchanged.

Ruling: chooser script filters are ephemeral and selection returns to complete
All numbering — avoids changing established per-profile saved navigation for a
browsing-only refinement — cost if unsuitable: a separate approved persistence
design for saved filters, not an implicit schema migration.

Final review: no Critical, one Important — non-All chooser's hidden script select
was included in the Tab focus boundary, trapping focus on Cancel instead of
wrapping to the first visible control. Correct with native focus RED/GREEN after
the current unchanged-state matrix completes; do not change source/test identity
mid-invocation. No Minor findings. Review did not judge running matrix results,
desktop comfort/interaction or unchanged profile/persistence/resource internals.
Ruling: desktop comfort remains human acceptance; matrix outcomes require actual
exit/identity evidence; unchanged storage/profile/resource contracts remain covered
by the final regression matrix — no additional scope or inferred acceptance — cost
if wrong: revisit the specific failing desktop/regression check before sign-off.

## Final outcome and verification

Final review's Important focus finding is fixed: focusable chooser controls now
exclude hidden controls/ancestors. The native non-All Cancel→Tab and first-visible
control→Shift+Tab test reproduced the failure (`refinement-focus-red`, exit1)
and passed after correction (`refinement-focus-green`, exit0). No Critical or
Minor findings remain in this refinement. No second review seat was dispatched.

The pre-focus-fix matrix passed but is retained as earlier-state evidence only.
The first corrected-state aggregate timed out at240seconds after the UI harness's
last startup assertion, before subsequent stages: exit124, not a passing aggregate.
All689 core tests had passed. Focused diagnosis found no remaining owned UI/Xvfb
process and reran the unchanged UI harness under its120second bound; exit0 in35.32s.
The shutdown/aggregate timing cause is unresolved, not called a product fix.
A subsequent full corrected-state matrix passed within all original bounds.
No timeout increases, assertion changes, baseline refreshes or discarded attempts.

Final commands are the nine sequential invocations in `verify-refinement.py`,
using prefix `refinement-verified`; all source/test/config/resource hashes reconcile
across the nine records and remain identical after documentation updates.

| Check | Result | Full-log SHA-256 |
|---|---|---|
| Public `npm run test:big5` | Exit0;689 total/688pass/one existing optional-local skip | `34c1ae729a18553fc7b66bf591a66e94d729130af50097b6f2817e5c1af7f9b9` |
| Configured `test:big5-all` under240s headless bound | Exit0;689/689 core,zero skips/failures,136 completion markers;230.41s | `8ef83b8c8826fd5bbc42095c2d0dd248560b9550a018ff9cc5c16afb0d877b2f` |
| Bank renderer | Exit0 | `1d0c8de26a67bcdc55b9569c8430804cae91e6caaab64b1f13e7ce7fd8b1c414` |
| Bank view incl filters/orientation/focus | Exit0 | `15ff0294461fca55285ce7af84173da260558ff563d4d7a53b967d89b3e5d5ea` |
| Trusted bank input | Exit0 | `cc7c5d91c584665e98a75c48662c81a18dfb3f440a0be8155fec9bbd4837cad9` |
| Bank persistence incl immediate Close | Exit0 | `59829530aba3496f0b5dd3f05b0b1cab92159df532601919ec1220f33a8c6611` |
| Six original/UAO authentic workflows | Exit0 | `2f64ff97c97ffc56cf93dadf7d205e6c16b9e7250956f17de7966fa2c08b498b` |
| Real process restart | Exit0 | `46227aa5b59db86a4cf282b25f034bbd6e8b1da8934ea3dc16d7c00fe740efbf` |
| Selection diagnostic | Exit0 | `2df316a992aba549431218a2bed30b89f879d0bcaaa18858d1724bfd14f29b5d` |

Local full logs and `.json` metadata under the existing evidence directory record
each exact argv, exit/count/time/configuration/source/test/resource identity.
Mandatory original resource config remains
`.local-corpus/moebius-experiment/profile-v1/config.json`; focused bank stages use
the explicit full UAO config documented above. All789 prior resources and full
config remain exact. No font/profile data, accepted baseline, preference schema,
encoded byte identity or artwork/history subsystem was modified by this refinement.
The original corpus's earlier reviewed31/28/3 result is not claimed as a new run.

Changed product/test files: `app/big5/character-banks.js`,
`app/big5/character-bank-view.js`, `app/css/big5.css`,
`test/big5/character-banks.test.js`, `test/electron/character-bank-view-tests.js`.
Changed docs: this refinement record, design, acceptance handoff, development
guide and project specification. All remain unstaged at HEAD4537d00.
The two post-collection seats/resumes, inline repairs and reruns belong to unknown
post-collection consumption; original once-only implementation totals are not
retroactively relabelled as covering them. No new usage collection or savings claim.

Historical next action (superseded): launch the full UAO configuration and check
the three refinements. The user has now explicitly accepted the filters,
horizontal/vertical Blocks banks, and black glyph surrounds on Linux, in addition
to the earlier reported desktop passes. P2e acceptance, OS IME, Windows/macOS,
BBS/ANSI work and prior unrelated config-publication minor follow-ups remain
separate and open; this does not mean full P2 or P2e is complete.
