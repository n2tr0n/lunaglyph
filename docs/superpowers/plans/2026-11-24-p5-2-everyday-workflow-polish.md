# P5.2 — Everyday Workflow Polish

**Goal:** Reduce friction when opening the editor, resizing, and entering characters. Keep the three tasks independently reviewable.

**Scope:** The three corresponding entries in [final polish](../../final-polish.md). P5.1b glyph work stays closed. New canvas-resize functionality, welcome screen, Fill shortcuts, ANSI/MCP, and P6 packaging are outside this slice.

## 1. Startup and New-window lag

- [x] Measure the normal default separately on launch and New. Three paired Linux/Xvfb runs with `MOEB5_LOCAL_CONFIG` unset gave medians of 8.89 s (8.81–9.35 s) and 8.64 s (8.55–8.86 s), respectively. Launch starts at Electron spawn; New starts at production New IPC dispatch from an already-ready editor. Readiness means controller ready with an unblocked canvas, followed by a successful cursor move using CDP key input.
- [x] Identify the bottleneck. Separate renderer traces attributed 6.6–6.7 s to waiting for auxiliary configuration admission, mostly repeated font preparation. The active default bundle took 1.4–1.5 s to validate.
- [x] Agree on the bounded fix. The user chose to load only the current setup automatically, rather than defer the old list until the first project lookup. Removing the old list changes automatic reopen for earlier experimental profiles. Keep exact project validation, the same current profile/fonts, existing configuration overrides, and explicit recovery. Leave the old configurations and files in place.
- [x] Write a regression using generated older `.mb5` projects. RED: the prior default automatically resolved the older HK policy and failed the new blocked-open assertion (`/tmp/opencode/p52-private-slots-red.log`).
- [x] Repeat three paired runs with the same runtime, profile and input check. Median launch was 2.41 s (2.35–2.44 s); median New was 2.03 s (2.00–2.04 s). The controller accepted cursor input in all six windows. Logs: `/tmp/opencode/p52-after-timing.log`.
- [x] Current exact reopen and PNG, blocked open for three earlier policies, wrong-setup rejection, and exact manual recovery with PNG parity passed in `timeout --kill-after=5s 120s bash scripts/headless-run.sh ./node_modules/.bin/electron test/electron/private-slots-harness.js` (`/tmp/opencode/p52-private-slots-green.log`).
- [x] Independent Sol review found no blocker. Follow-up: assert there are no automatic auxiliary configurations and update live launch and recovery instructions.
- [x] Final checks exited 0: production startup 14/14 (including missing/wrong font rejection and New), the private-slots reopen harness with the added no-auxiliary guard, and `npm run test:big5-all` (configured core 1421/1421, no skips; Electron and authentic workflows passed). Logs: `/tmp/opencode/p52-startup-process.log`, `/tmp/opencode/p52-private-slots-final.log`, and `/tmp/opencode/p52-big5-all.log`.
- [x] Desktop feedback: the user reported a large toolbar and a greyed-out configuration button during launch. Reproduced in visible Xvfb windows on launch and New: the error-free loading shell showed the disabled chooser in a 264 px toolbar, then changed to 58 px at readiness.
- [x] Verify the approved follow-up: compact **Loading editor…** status on launch and New, with the chooser appearing only for a real setup error. Production startup ran 14/14, including missing and wrong fonts and setup retry/close. RED: `/tmp/opencode/p52-loading-red.log`; GREEN: `/tmp/opencode/p52-loading-green.log`.
- [x] Address review: hold the real resource read in the loading test until the UI is sampled; route unexpected startup-shell errors to visible recovery. The injected-shell case failed on the hidden error before the correction, then the final startup suite passed 15/15 (`/tmp/opencode/p52-loading-shell-red.log`, `/tmp/opencode/p52-loading-final.log`). The configured aggregate passed on the initial loading change (`/tmp/opencode/p52-loading-big5-all.log`); the corrected error path was retested in the final startup suite.
- [x] Scoped desktop acceptance: the user said the [welcome mockup](2026-11-24-p5-2-welcome-mockup.md) looks good and confirmed they can save and re-edit (“works fine,” 2026-11-25). This is user-reported workflow acceptance, not a native timing measurement.

## 2. Reported resize issue

- [x] Closed without a fix on 2026-11-25 at the user's request. The problem has not recurred since they reported it; no reproduction was recorded and no code was changed. The separate canvas-resizing feature review remains open.

## 3. Choose Character page-number width

- [x] The user identified **Choose Character → Grid page number** and
  specified room for three digits only. This is a numeric field, not artwork
  text input, and does not change the valid page range.
- [x] The production selector checks passed on both profiles: three, but not
  four, digits fit at 100% and 125% zoom, adjacent controls still fit, page
  101 is accepted, and an out-of-range value restores the current page.
  Logs: `/tmp/opencode/p52-three-digit-{private-slots-default-config,default-config}.log`.
- [x] Desktop acceptance: the user confirmed the page-number box “passed/accepted” on 2026-11-25.

## Closeout

Record verification and user acceptance separately for each item. Leave Git actions to the user.
