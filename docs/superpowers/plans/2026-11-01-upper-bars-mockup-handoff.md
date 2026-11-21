# Fresh-session handoff — mockup-first upper-bar redesign

## Next-session goal

The user wants to redesign **all upper bars together** through browser-based HTML
mockups, establishing a consistent aesthetic before production implementation.
Then implement **one approved bar/control group at a time** to keep each coding
task bounded. This explicitly corrects the initial one-mockup-at-a-time suggestion.
Use original
Moebius as the **aesthetic guide**, adapted to MoeB5ius's actual Big5 needs—not
an obligation to restore all original controls or one-byte assumptions.

First inventory the current bars and relevant upstream equivalents, then build a
coordinated mockup covering every upper-bar variant. Let the user compare variants
together or switch between them in one browser prototype. No final aesthetic,
individual layout or implementation order has been selected. This is presentation
design, not new editing features or a complete interface rewrite.

Design phase: inspect all bars' actual controls/states → discuss shared conventions
→ build the coordinated HTML mockup → iterate across the bars together → record
the approved overall aesthetic and each bar's layout. Include relevant states so
the design does not work for one tool but break another.

Implementation phase starts only on separate authorization after design approval:
agree the order, implement one bar, run relevant regressions, get scoped user
acceptance, then continue to the next authorized slice. Mockup approval alone does
not authorize changing editor code or a simultaneous whole-interface implementation.

## Repository checkpoint

- Root: `/home/me/repo/moeB5ius`; upstream reference: `/home/me/repo/moebius` (read-only).
- Last checked branch: `p5.1.a`; HEAD `18ebd65` (`feature acceptance`), preceded by
  `49d9dc3` (`Replace tool guidance with compact save and selection status indicators`)
  and `3c3634b` (`ctrl-y undo`). Git status was clean before adding this handoff.
- These commits were made by the user, not the agent. Recheck status, branch and
  log in the new session; preserve any newer staged/unstaged work.
- No staging, commits, amendments, resets or pushes without explicit permission.
- The prior `.superpowers/brainstorm/891746-1793539955/` mockup and some server
  bookkeeping are now **tracked**. Preserve them; earlier warnings that they were
  untracked are historical. Do not delete them or rewrite Git history. A cleanup/
  ignore decision is separate from this task.

## Accepted outcomes — leave closed

User said “all is well, we are moving on” about the compact bottom strip and its
refinements. Do not reopen it as part of upper-bar design:

- Long cyan tool instructions and normal Big5/dirty/selected-half text removed.
- Saved/Unsaved/Saving… remain truthful: PNG is not editable storage; a new or
  ANSI-only document is not falsely Saved.
- Selection graphic describes **character width**, not internal half focus:
  one physical cell = selected9×18 half plus dark9×18 unused neighbor;
  two-cell character = solid selected18×18 square.
- Area pictogram grows/shrinks2–5 narrow cells, capped45px; actual physical-cell
  dimensions remain uncapped. Two Big5 characters across one row count4×1.
- Selected gray `#62676d`, unselected charcoal `#16181c`, cyan `#b0e8ff` outline.
- Muted dividers lead information text with8px clearance; none before Selection.
  Strip height22px; light/dark and800px through150% zoom checked.
- Real notifications retain30-second unpaused expiry, individual/Dismiss all,
  stacking/scrolling; no normal-startup tester. Source warnings/blockers remain.

Other accepted cleanups remain: Copy/Move buttons replaced by Selection menu and
plain C/M for existing selections; brush-favourites button removed, chooser stars
and favourites preserved; obsolete top glyph row removed; shape sidebar/styles and
centre-out ellipses accepted. Do not restore these accidentally when copying the
upstream look. Fill **behavior** is accepted/closed; its presentation may be mocked
up without changing its algorithm.

Ctrl+Y implementation is committed and verified; the backlog still records its
separate user acceptance as pending. Do not silently change that status. Half-block
drawing was added to final polish because the user reports having found an
approach; the method is not yet captured and implementation is not authorized.

## Essential reading and source orientation

Read `AGENTS.md`, this handoff, `docs/architecture/project-spec.md`,
`docs/final-polish.md`, and the P5.1.A/shared constraints in
`docs/superpowers/plans/2026-10-19-p5-1-ui-refinement-workflow.md`.
That workflow has extensive historical evidence; do not replay completed slices.
Read other subsystem designs only as relevant to the bars being mocked up. Architectural or
editing-semantic changes require the additional architectural reading/design gates.

Current starting points: `app/big5/panel.js`, `app/big5/character-bank-view.js`,
`app/css/big5.css`, `app/html/document.html`, and the sidebar/tool controls these
actually connect to. Inspect the equivalent upstream HTML/CSS/tool controls
read-only; do not invent their structure from memory.

Inventory visible labels, purpose, state ownership, shared versus tool-specific
controls, normal/disabled/selection/preview/modal states, and source paths. Consider
spacing, grouping, typography, control heights, F-key labels, character/colour
previews and narrow windows. Establish and compare a coherent visual language
across all mocked-up bars. Explore shared toolbar height in the mockup, but do not
impose it on the running editor before the corresponding implementation is approved.

## Mockup method and boundaries

Use the brainstorming visual companion: local HTML/CSS pages in the browser,
clearly marked as prototypes. The user explicitly requests this method again.
Load its current instructions and start/restart the server with `--open`; verify
it is alive and share the complete current keyed URL. Do not reuse a stale URL or
assume the previous server is running. The previous example is
`.superpowers/brainstorm/891746-1793539955/content/selection-status.html`.

Mockup controls may switch illustrative states but must not edit artwork, settings,
clipboard or files. Use realistic dimensions and relevant Big5 states, not a generic
dashboard or a new design system. No third-party assets, fonts or upstream code/
asset copying without rights review. Clarify rather than invent missing features.

Preserve fixed cells, encoded identities, split attributes, history, clipboard,
save/reopen, PNG output and focus/modal guards. Mockups authorize none of those
changes. OS IME, faithful BBS ANSI, Windows/macOS readiness and publication remain
separate workstreams. Do not add product features merely to fill a mockup.

## Verification carried forward

Latest source/test/script identities match the final range-refinement evidence
(rechecked before this handoff): `/tmp/opencode/status-five-cell-range/verification.json`.
Latest focused proof covers real pixels, held drag growth/shrink/cap, exact range
counts, both actual resource profiles, narrow/high-zoom layout and save/history/
PNG/lifecycle. Public Node:1085 passed, one existing optional skip, zero failures.
Earlier broad compact-status evidence: `/tmp/opencode/compact-status-strip/verification.json`
(configured aggregate1086/1086 and Electron workflows, notifications, accepted Fill,
banks), followed by focused styling/width/aspect/range verification. Do not claim
that earlier broad matrix was rerun after every visual refinement.

Local evidence is not part of a clone. Resources: profile-v1 config
`.local-corpus/moebius-experiment/profile-v1/config.json`, shipped config
`app/big5/data/default-config.json`, locally installed UMing; consult the evidence
for exact hashes/rights. Use `scripts/headless-run.sh` with pinned software rendering
for any later automated Electron checks, never the user's desktop display.

Known separate baseline failures remain: Settings Fill swatch border expectation,
standalone personal-bank view brush-selection assertion, legacy BG-only Fill/artist
fixtures. No blanket all-tests-green/platform claim; do not fix or weaken them as
part of mockup design. UI mockup checks are not product RED/GREEN or user acceptance
of production behavior.

## First action

Recheck Git/read the references, inspect current/upstream bars, then give a concise
inventory and propose the coordinated all-bars mockup structure. Ask one focused
question if needed before building it. Do not ask the user to pick a single bar to
design first: designing all upper bars together is the explicitly requested method.
No editor code changes during this design-only session.
