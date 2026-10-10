# P2d — Big5 character banks and selector grid

Approved subsequent desktop refinement: see
[P2d desktop feedback refinement](2026-10-10-p2d-desktop-refinement.md).
It supersedes the Blocks/shading label/order and adds script filtering within
All's chooser; original byte identities and navigation persistence stay unchanged.

Date: 2026-10-10
Status: Consolidated written design approved by the user. Repertoire expansion
prerequisite and specific Big5-UAO profile direction/limits are approved.
Implementation authorization has since been granted; this is the authoritative
design for that execution.

## 1. Intent and scope correction

Artists must be able to select and type Big5 drawing characters without installing
an OS-level Chinese input method. Preserve the familiar Moebius workflow: fixed
character banks, a selector grid, bank arrows/numbers, and F1–F12 placement.

The user explicitly replaced the original P2d OS-level IME task with this task.
OS-level Traditional Chinese composition remains deferred, not implemented or
validated by this slice. Existing composition quarantine remains effective.
The earlier discussion of canceling composition on focus loss is not approval
to implement that behavior here.

The user approved:

- Every active-profile character plus printable ASCII is accessible.
- Fixed banks covering the repertoire, not 20 customizable banks.
- Each bank contains up to 12 characters, assigned to F1–F12.
- Drawing banks come first; an All characters group provides complete access.
- Previous/next arrows and bank/page numbers switch all 12 assignments together.
- Switching wraps at either end.
- Remember the selected group/page across application restarts.
- F-key placement uses Typing colours and existing Insert/Overwrite behavior.
- Existing editing safeguards and automated/real Linux desktop checks remain.

Earlier approval of custom assignment persistence was superseded by fixed banks.
There is no custom-bank editing, slot reassignment, or custom-assignment storage.

Subsequent user approval adds repertoire expansion before final P2d acceptance:
research mapping/font/rights candidates, obtain explicit profile approval, then
integrate and validate the banks against that expanded profile. A UI prototype
may use today's subset, but it is not final P2d delivery.

The user subsequently explicitly approved the Big5-UAO direction: 19,877 byte
entries including ASCII/aliases, 1,657 All characters banks, Drawing-first access,
741 visible but disabled entries with the pinned font, and no automatic upgrade
of old projects. The user then separately approved the whole consolidated design
after its summary. The consolidated design was subsequently approved in full.

## 2. Authority and inspected baseline

Read AGENTS.md, project-spec.md, big5-design.md, the PNG-first handoff,
test-corpus.md, converter-research.md, P2c selection-revision handoff,
P2b basic-editing design, web-drawer research and AAC data research.

Inspected active Big5 input/controller/panel/profile/text-edit/session/rendering
and preference-store paths, historical Moebius F-key banks/grid and input routes,
and existing composition/focus regression coverage.

Initial Git inspection: clean working tree, branch
`p2d---traditional-chinese-support`, HEAD `b79efcb`. Its log includes the P2c merge
and live-selection fix; the handoff's unstaged-at-8afd3e0 state is historical.
Recheck before implementation; no Git writes are authorized.

P2c's four scoped Linux desktop checks are user-accepted. Preserve live held-mouse
selection and its guarded mousemove fallback, shaped/clipped selections and
clipboard, black source clearing, exact Undo/Redo, deliberate split colours,
editable save/reopen and artwork-only PNG export.

Research reports are evidence, not permission to import third-party tables,
category assets, fonts or code, or expand the working profile.

## 3. Bank and chooser interaction

### Bank bar

Show a category selector (the six drawing categories below plus All characters), previous arrow, a labelled
`Bank N / total` page control, next arrow, and 12 labelled glyph slots.
Changing group or page replaces all 12 F-key assignments together.

- Press F1–F12 with artwork input focus to type that slot.
- Click a slot's glyph to type it at the artwork cursor through the same route.
- Click its F-key label to open the character chooser, initially highlighting it.
- Allow direct bank-number navigation, not only repeated arrow clicks.
- Retain the current page separately for each group.
- Previous/next wraps; invalid direct page input does not change the selection.
- The final partial bank has visibly empty, disabled slots, not implicit spaces.
- If Drawing has no entries, show that clearly and offer All characters; do not
  invent mappings to populate it.

The label-click chooser interaction differs from historical slot reassignment:
choosing a character navigates to its fixed bank, never edits an assignment.

### Character grid

Browse the selected group with page arrows and a labelled grid page number.
Include direct grid-page navigation. These controls are distinct from bank pages.

Proposed reviewable layout: 12 columns × 8 rows (96 entries per grid page), so
each grid row corresponds to one 12-character bank. Show character count and
bank count. Large inventories are paged; do not render the whole repertoire at once.

Selecting an entry switches the bank bar to that entry's group/bank and highlights
its F-key slot, then closes the chooser and returns focus to artwork. It does not
insert artwork. Escape/cancel closes without altering bank selection or artwork.
While open, the chooser owns keyboard interaction: F-keys must not type artwork.

Show selected-entry information: encoded bytes, Unicode code point, and terminal
cell width. Space has a visible labelled placeholder without changing its bytes.
Look-alike glyphs and byte aliases remain independently selectable.

## 4. Complete inventory and drawing groups

Expose an immutable, deterministically ordered byte-first inventory from the
active profile: printable ASCII 0x20–0x7E plus every declared supported pair.
Enumeration must not change profile definitions, picker order or fingerprints.

All characters orders ASCII first, then pairs in ascending encoded-byte order.
Each identity appears once by bytes, even when several entries share Unicode.
Width comes from the encoded unit/profile, not browser text metrics.

Drawing is an independently authored, deterministic classification/order of
entries already present in that inventory: blocks and triangles; lines and
frames; graphical/geometric symbols and arrows; punctuation/brackets and useful
ASCII. Exact membership/order must be explicit and tested in implementation,
using the existing research as reference rather than copying its assets.

### Approved prototype feedback refinement

Historical first refinement: the subsequent approved desktop refinement linked
above supersedes its Blocks label, broad block-range membership and byte-sorted
block order, and lifts script-filter deferral for the five named chooser filters.
Other category ranges and complete All ordering below remain unchanged.

The user found the combined Drawing catalogue confusing and authorized six
separate fixed categories before input/persistence: Blocks/shading, Lines/frames,
Triangles/diagonals, Shapes/symbols, Punctuation/brackets and ASCII. All characters
remains complete; finer Chinese/script groupings are deferred until actual use
demonstrates a need. This refinement is convenience metadata, not a profile change.

Navigation uses category IDs `blocks`, `lines`, `triangles`, `symbols`,
`punctuation`, `ascii`, `all`, retaining one bank page per category. Start at
Blocks/shading if populated, otherwise the first populated drawing category,
otherwise All. Each chooser browses its active category with the existing 96-entry
pages; selecting still navigates rather than inserts or reassigns slots.

Membership is first-match: triangles U+25E2–25E5 and diagonal lines U+2571–2573;
blocks U+2580–259F plus U+FFE3; lines U+2500–257F excluding those diagonals;
symbols U+2190–21FF/U+2200–23FF/U+25A0–25FF excluding triangles;
punctuation U+2000–206F/U+3000–303F/U+FF01–FF65; printable single-byte ASCII.
Sort each category by encoded bytes and retain aliases. Drawing categories contain
available entries only; All retains unavailable entries with visible explanations.
These authored ranges do not claim historical BBS classification or behavior.

Unclassified entries remain accessible in All characters. Drawing membership is
convenience metadata, not encoding authority. Preserve distinct aliases there too.
No automatic Unicode normalization, CP437 reinterpretation, mapping expansion,
system-codec lookup or unreviewed mapping/extension expansion. The specifically
approved Ruby Big5-UAO profile is the only proposed expanded repertoire here.

Read-only count of the documented local default profile `converter-subset-v1`:
76 pairs + 95 printable ASCII = 171 identities, or 15 All characters banks.
This is an experimental subset, not full Big5. It is suitable for prototype work
only. Final P2d requires the expanded profile described in the repertoire
prerequisite and research appendix below. Its specific direction and exclusions
are approved; implementation validation remains required before acceptance.

## 5. Renderer-backed previews

Grid and bank glyphs use the same fixed-cell mask/font/geometric-shape rules as
artwork, at the pinned profile/font/geometry/palette configuration. Browser label
fonts must not decide what the artwork preview looks like.

Use bounded, current-page rendering and caching. Glyph preview rendering must
not increment or supersede the artwork renderer's request revision, interrupt
an edit, or invalidate PNG export. Share glyph-painting logic or use an isolated
preview renderer, not concurrent calls that cancel artwork requests.

A profile-mapped character absent from the pinned font remains in the inventory,
marked unavailable with visible explanation. No replacement font or `?` is used.
Unavailable slots cannot mutate artwork; preview failure is surfaced without
making the whole grid inaccessible. Geometric shapes use existing rendering rules.

This is not authorization to replace/acquire fonts or claim complete font coverage.

## 6. Exact-byte placement and history

Introduce a narrow encoded-character input route through the existing session
and `planTextEdit` typing operation. Validate bytes against the active profile
and validate document epoch/authorization. Do not convert the chosen glyph to
Unicode and then call `commitText`, which can canonicalize byte aliases.

Placement:

- Uses current Typing foreground/background and Insert/Overwrite mode.
- New two-cell characters receive the same typing attributes on both halves.
- Advances one/two terminal cells using existing cursor rules.
- Preserves whole-unit overwrite/insert cleanup and right-edge displacement rules.
- A two-cell character at a one-cell remaining edge is refused with visible
  feedback, no wrapping, no partial insertion and no artwork/context mutation.
- Render before committing; validation/render failure leaves artwork, context,
  dirty state and history unchanged.
- Each successful changed placement makes one complete-context Undo entry.
- Undo/Redo restores exact bytes, independent cell attributes and displaced units.
- No-op placements retain existing no-op/redo semantics.

Bank/page selection is editor preference state, not artwork/history. It does not
mark artwork dirty or create artwork Undo entries. Existing explicit Stamp,
Replace and split-colour operations stay distinct and functional.

Existing ordinary Unicode typing and warned unsupported-character substitution
remain unchanged. Bank input supplies a supported encoded identity directly,
so an invalid/stale bank choice is refused, never silently substituted.

## 7. Focus, queued commands and composition protection

Only artwork-authorized key events may place characters. Ordinary forms retain
normal input; chooser/page fields do not edit artwork. Recognized F-keys must
not trigger an unrelated default action when used for artwork placement.

Disable placement while a rectangular selection or floating Copy/Move/Paste
preview is active, while composition/quarantine is active, or while the session
is blocked, closed or replacing its document. Preserve native/menu exactly-once
shortcut routing, receipt-time authorization and epoch checks.

Capture the selected encoded identity when the placement is submitted; queued
work must not accidentally use a subsequently selected bank. Document/profile
activation invalidates stale pending input and chooser rendering. Failed/canceled
activation must not reinterpret old choices under different resources.

No upstream SBCS keyboard/UI singleton activation or resurrection of obsolete
F-key IPC paths. Adapt useful interactions through the active Big5 boundaries.

## 8. Preference persistence

Persist group and per-group page under a versioned Big5 preference record,
scoped by exact profile fingerprint. Artwork `.mb5` schema and PNG output remain
unchanged. Remember navigation, not custom assignments or font selections.

Use validated, bounded main-owned persistence. Preserve unrelated preference
keys and serialize writes with existing Big5 configuration persistence rather
than allowing competing full-file replacements to lose user settings.

Treat renderer-supplied payloads as untrusted: exact allowed fields, legal group,
integer in-range pages, bounded profile identifiers/records, and appropriate
sender authorization. Malformed saved state produces visible recovery feedback;
it does not modify artwork or silently rewrite unrelated preferences.

On save failure, keep the current in-session navigation usable but visibly state
that it was not remembered. Do not claim restart persistence before durable write.
Switching profiles restores that profile's valid navigation or documented first
page defaults. Exact resource mismatch does not authorize remapping bytes.

## 9. Verification and acceptance

Build genuine behavioral failing tests before implementation. The separate plan
identifies exact commands, logs, resource identities and review assignments.

### Pure core and preference tests

- Complete inventory including ASCII, deterministic order, distinct byte aliases,
  unchanged fingerprints and profile isolation.
- Drawing classification, bank/grid pagination, wrapping, partial final bank,
  unavailable entries, direct-page validation and chooser-to-bank navigation.
- Strict encoded input validation, exact alias placement, both modes, colours,
  cursor advance, no-fit edges, complete history, no-ops and failure atomicity.
- Navigation persistence, restart reconstruction, malformed records, concurrent
  config/navigation writes, unrelated-key preservation and write-failure feedback.

### Isolated Linux Electron checks

Use `scripts/headless-run.sh` on authenticated isolated Xvfb, pinned software
rendering and existing exact local resources. Never use or modify the user's
desktop display for automated checks. Retain established deadlines.

Exercise production controls and native F-key input, exactly-once placement,
focus/chooser/selection/preview/composition guards, bank/page navigation,
renderer-backed preview pixels, missing-glyph behavior and persistence through
real application restart. Verify preview rendering cannot supersede artwork/PNG.

Keep production mouse fallback/live-selection, shaped clipping, source clearing,
clipboard, split colours, Undo/Redo and lifecycle regression coverage. Authentic
ordinary/split/warning-bearing fixtures must retain source/resource identities,
genuine close/reopen, continued editing and exact artwork/PNG pixel agreement.
Retain accepted corpus outcomes/exclusions under their original profiles and
resources; no baseline refresh. An expanded profile has separate expectations:
investigate and explicitly review any formerly excluded import that becomes
decodable. Mapping availability alone does not approve new import/render support.

### Real Linux desktop acceptance, without IME

Get early user feedback on one concrete bank/grid slice before full integration;
prototype feedback is not final acceptance. Normal desktop checks include:

1. Switch Drawing/All characters, use bank arrows/wrap/direct number, and see all
   12 F-key previews change together.
2. Browse the grid, select a character, reach its fixed bank/slot, and verify
   cancel/form interactions do not insert artwork.
3. Type ASCII and two-cell characters with F1–F12 and glyph clicks, in both modes;
   confirm typing colours, no-fit feedback and exact Undo/Redo restoration.
4. Restart and confirm group/page navigation was remembered.
5. Confirm accepted selection/split-colour workflows remain usable alongside
   bank input; save/reopen and PNG regressions remain independently checked.

Headless automation is not desktop acceptance. Windows/macOS validation,
OS-level IME, public release, BBS/telnet fidelity and faithful ANSI export remain
separate. P2e combined acceptance is not completed by P2d.

## 10. Documentation, accounting and approval gates

The authoritative design is maintained in `docs/superpowers/plans/`. The roadmap
records this approved scope change, including explicitly deferred OS-level IME. Do
not claim the old composition acceptance gate was satisfied or OS-level IME removed
from eventual product requirements. The later drawing milestone should reference
this picker foundation rather than duplicate it.

At final verification for the planning task, collect available usage once:
raw input, cache-read, cache-write, output and reasoning separately; include unique
parent/child sessions, retries/repairs and compaction when exposed. Unknown stays
unknown; do not assume output/reasoning overlap or invent a combined total.
No tracking agents. This task is not automatically enrolled in a randomized
six-task A/B comparison. Record verification and consumption in the pilot ledger
in the repository pilot ledger; unknown usage remains unknown.

Historical planning note: this design was initially kept outside the repository
while Plan mode restricted edits. That restriction has ended; this repository copy
is authoritative. Repository/Git safeguards continue to apply: no staging, commits,
pushes, package installation or worktree operations without specific authorization.

### Earmarked future feature — custom character palettes

The user requested personal character collections to reduce the cognitive load
of browsing thousands of entries. Record this as a future P4 artist-workflow
feature: user-defined favourites/palettes arranged into reusable character banks
and F-key assignments. These are character palettes, not changes to ANSI colours.

This follow-up is explicitly requested for future tracking, not implementation
in P2d. Its design must later address exact byte/profile identity, naming,
organization, persistence and interaction with fixed Drawing/All banks. Do not
add placeholder custom-assignment storage or expand P2d controls now. It is earmarked in project-spec.md's P4 follow-ups; it remains separately
designed/planned work.

## Appendix A — Expanded repertoire research, 2026-10-10

### Approved profile direction; implementation validation pending

Use a new explicitly versioned converter-aligned profile based on Ruby 3.3.8's
Big5-UAO decode table, not an unlabelled union of CP950/vendor mappings. Enumerate
all mapped identities in All characters; visibly disable the 741 entries lacking
coverage in the currently pinned renderer/font. Do not substitute another glyph
or font. Drawing banks reference only renderable, reviewed entries.

The user approved this specific pinned repertoire and unavailable-entry limits.
This is not blanket approval of other UAO/vendor mappings or future extensions.
Full rasterization/geometry acceptance remains part of implementation validation.

Use a pinned derived data asset in the JavaScript core, with source hashes,
attribution and appropriate notices, rather than introducing a Ruby runtime
dependency or copying AAC's undocumented-license table. No asset was adopted
or written during this research.

### Fresh read-only comparison

Strictly enumerated every structurally legal two-byte pair with Ruby 3.3.8 Big5
and Big5-UAO, and Python 3.14.4 CP950. Compared with the recorded 393-pair corpus
probe, accepted 76-pair subset, and supplied AAC primary decoder.

| Candidate | Mapped pairs | With 95 ASCII entries | Banks of 12 | Corpus exact / different / absent | Unrenderable by coverage probe |
|---|---:|---:|---:|---|---:|
| Ruby Big5 | 13,911 | 14,006 | 1,168 | 346 / 29 / 18 | 408 |
| Python CP950 | 13,752 | 13,847 | 1,154 | 346 / 28 / 19 | 0 |
| Ruby Big5-UAO | 19,782 | 19,877 | 1,657 | 393 / 0 / 0 | 741 |
| AAC primary decode, structural pairs only | 19,782 | 19,877 | 1,657 | 393 / 0 / 0 | 741 |

All four match the accepted 76-pair subset. Ruby UAO and the AAC structural-pair
decoder agree on all 19,782 entries, not just the starter corpus.

UAO contains 19,316 distinct pair Unicode identities and 466 additional alias
entries. Bank identities are byte entries, so aliases are not deduplicated.
The 19,877 total includes 95 ASCII entries; it is not a count of unique glyphs.

FileFormat.Info is another investigated alternative, but its existing report
records 326 exact, 38 differing and 29 absent corpus identities in its grid;
its reuse permission is unresolved. It is not a drop-in source.

### Font and rendering limits

Inspected the existing exact UMing TTC hash and face zero with production
`loadFontResource`/coverage logic using an in-memory mock FontFace platform.
No browser, desktop or font installation was involved.

- Source hash: `fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`.
- Face zero identifies as `AR PL UMing CN`; this is the accepted pinned baseline,
  not a newly selected Taiwanese font face. Do not silently switch faces.
- UAO: 19,040 pair entries have cmap coverage; one additional entry is supported
  by existing geometric rendering despite no cmap glyph; 741 lack either.
- All 95 printable ASCII entries have coverage.
- Thus 19,136 byte entries pass this coverage/geometric-availability probe.
- UAO has 290 private-use pair entries; missing entries are not exclusively PUA.

Coverage is not proof of successful Electron rasterization, suitable glyph shape,
font geometry or cross-platform availability. Missing-glyph feedback remains
necessary even with a complete mapping table. No font change is proposed here.

### Source and rights evidence

Fetched Ruby's version-tagged table and COPYING/BSDL/LEGAL read-only. The parsed
upstream table has 19,782 entries, no duplicate byte keys, and exactly matches
the locally enumerated Ruby UAO runtime: zero different, absent or source-only
entries. Source root:
`https://github.com/ruby/ruby/tree/v3_3_8`.

| Source file | SHA-256 |
|---|---|
| `enc/trans/big5-uao-tbl.rb` | `0df109a29faadef504c4339b07adb81951c4ebfad129419570a5b0b5592e99cb` |
| `COPYING` | `967586d538a28955ec2541910cf63c5ac345fcdea94bfb1f1705a1f6eb36bcbb` |
| `BSDL` | `36a9a6e7347214bbba599a412617204e65bff065dcbe5c46f5cb454c80de9eb0` |
| `LEGAL` | `e849b28d324423e636a3e6bc5d583cdaf4bd046c2b20872c53886b612d01a4a1` |

COPYING permits the 2-clause BSDL route. LEGAL states the default Ruby-license/
public-domain coverage except named exceptions; the UAO table is not a named
exception. This is a viable licensed source candidate, subject to retaining the
applicable source notices/license in the actual derived asset and packaging.
The table itself contains no separate license header. Do not extend this finding
to unrelated AAC tables, converter fonts or artwork.

The installed UMing package copyright document explicitly provides Arphic Public
License distribution/modification terms: retain the unaltered license and meet
modification notice/availability conditions. Its SHA-256 is
`1f11c4a22865e1289f4694dad56b3561790a4b7341a511ddcd0edddcc3b95a46`.
This supports a future packaging review, not completed font redistribution work.
No third-party asset is committed or copied by this research.

### Profile activation and preservation implications

An expanded profile requires a new identity/fingerprint and separate expected
outcomes. Keep original profiles/configurations, resource hashes, project
fingerprints and accepted baselines intact. Existing `.mb5` documents continue
requiring their saved exact profile; do not silently upgrade them or reinterpret
their byte identities. Their banks enumerate that saved profile until an explicit
profile-upgrade design is separately approved.

New/imported artwork can use the approved expanded profile after implementation
validation and execution authorization.
Mapping-table agreement does not validate every ANSI control, malformed stream,
row boundary, font shape or BBS/telnet behavior. Preserve existing import failures
unless a changed expanded-profile expectation is specifically reviewed.

This means full new-repertoire banks are not automatically available in an old
subset-profile `.mb5`. An upgrade feature, if desired, needs explicit preservation
and resource-transition contracts; it is not hidden inside bank navigation.

### Research verification and failed attempts

- Corrected strict enumeration/coverage/comparison probe: exit 0; five inspected
  local resources had matching before/after SHA-256 hashes.
- Upstream source/runtime equality and source/license fingerprint probe: exit 0.
- Initial enumeration invocation: exit 1 because a shared launcher passed Ruby's
  `-e` to Python; corrected only Python's flag to `-c`. Not a product failure.
- Three external-document patch attempts failed exact-context verification and
  applied nothing; the scoped corrected patch then succeeded. No repository file
  was edited. Retain these repairs in final task accounting.
- No product RED/GREEN, Electron rasterization, real desktop or BBS acceptance
  is claimed by these read-only research checks.
- Token collection remains pending for the once-only final planning verification;
  unavailable categories will remain unknown, with no tracking agents.
