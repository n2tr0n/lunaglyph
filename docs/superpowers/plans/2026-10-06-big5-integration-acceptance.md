# Narrow Big5 experiment — acceptance checkpoint

Status: Independent review completed; five important findings corrected in one
RED→GREEN fix pass and the full suite verified. No second review was commissioned.
Scope: Linux software-rendered PNG-first proof, not an artist-ready/public release.

## Human acceptance

The user confirmed both fixtures passed visual inspection, editing, split colours,
undo/redo, save/close/reopen, continued editing, and PNG export. The apparent missing
blue background was a visibility concern, not incorrect rendering. The normal
Open dialog's missing `.mb5` filter was corrected and confirmed working by the user
(picker fix committed by the user as `10b7052`). This records user feedback, not an
independent automated test rerun. Linux human acceptance passed; Windows/macOS
validation, redistribution rights, and BBS fidelity remain unproven.

The user will handle committing, merging this first test version to main, and
starting a fresh branch/session. The next design is P1 with Big5-only consolidation,
not permanent hybrid support or immediate unreviewed legacy deletion.

## Outcome

The existing document workspace can import explicit Big5 ANSI artwork, select a
unit, replace a same-width glyph, Apply linked or independent split colours, undo/
redo, save editable `.mb5`, close/reopen, continue editing and export artwork PNG.
Backend isolation keeps legacy tools/serializers away from the Big5 model. Ordinary
ANSI opens remain legacy; `.mb5` selects the experimental backend.

## Fresh evidence

- Local-enabled Node suite: 57/57, zero skips after review fixes.
- Pre-fix public Node-only suite: 54 pass, one optional authentic-input test skipped; this
  is not the mandatory local acceptance result.
- Real Electron Canvas/font/renderer assertions: pass.
- Actual page/main/menu/close lifecycle and concurrent legacy smoke: pass.
- Both authentic fixtures B5-0021 and B5-0012 complete the automated artist loop,
  including real window close and `.mb5` reopen; decoded 800×460 PNG exactly equals
  editor artwork pixels despite viewport/UI overlays.
- Both fixtures exactly match frozen approved Canvas snapshots. Original converter
  differences remain 8,836 and 14,167 pixels respectively, retained as diagnostics,
  not hidden by tolerances or called BBS fidelity.
- All 62 original corpus files and source font collection retain their recorded
  hashes; `git diff --check` passes. No assets are bundled or redistributed.

Commands: `npm run test:big5-all` under a usable display, with `MOEB5_LOCAL_CONFIG`
set for authentic Node checks; `npm run compare:big5 -- --config <local-config>`
separately checks the frozen local snapshots. The ignored execution ledger retains
full logs and decisions; it must not be deleted while these changes are unstaged.

## Changed surfaces

`app/big5/{controller,input,panel,session,operations}.js`, early `app/controller.js`
and preserved `app/legacy-controller.js`, shared `app/document/ui/workspace-*.js`,
legacy UI wrappers, `app/{window,menu,moebius,backend-ipc}.js`, `app/css/big5.css`,
Node/Electron tests, `package.json`, README and experiment/plan documentation.

## Remaining limits

Human usability sign-off, Windows/macOS validation, font/mapping redistribution,
IME/clipboard/full tools and historical BBS/ANSI export remain outside this proof.
Startup requires the prepared exact local resources; missing assets fail explicitly.
PNG writes currently require a new separate destination. Atomic project save is
file-fsync plus same-directory rename, not universal crash/race durability.

Review fixes: registered legacy modal parent permissions; software runtime enforced
before startup with platform-bound identity; coherent resource restoration/import/
picker state; early main registration and buffered startup/Close; preserved visible
import byte offsets. Real Electron checks and exact snapshots remain green.

Deferred minor: historical implementation-plan self-review still contains its
planning-time “no product code” wording; the current execution status is up to date.

Changes remain unstaged for the user's VS Code
commit workflow; no merge, staging, commits, pushes or packaging were performed.
