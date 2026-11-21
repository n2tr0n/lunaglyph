# Rectangle upper-bar execution

## Approved bounded chat design

The user approved Rectangle alone: reuse the centred three-group drawing bar,
58px minimum with narrow wrapping; functional rendered chooser, Colorize and
fg./bg. channels using existing Rectangle painting semantics. Half Block, Blink,
Replace and Split color/right swatches remain disabled and marked pending.
Remove redundant upper-bar Outline/Filled controls; retain sidebar right-click
switching, style indication, tooltip and corner-to-corner geometry.

The user explicitly approved intentionally removing Rectangle's selected-character
colour/Apply controls, including independent split-half Apply. Physical-cell
Rectangle Colorize is not an equivalent replacement. Shared operations, Ellipse
and standalone Colorize remain unchanged. Future whole-character/split Colorize
semantics are not part of this slice.

Starting branch `p5.1.a`, HEAD `bbc97bd`; only the existing untracked Rectangle
handoff was present and is preserved. No staging, commits, pushes or discards.

## Execution checklist

- [x] Read handoff/references, inspect current Rectangle flow and recheck Git.
- [x] Obtain scoped design and explicit Apply-retirement approval.
- [x] Witness focused RED, integrate minimally and migrate visible UI fixtures.
- [x] Run focused checks and final affected matrix with resource identities.
- [x] Independent Sol review and scoped correction/reverification if needed.
- [x] Report evidence and request Rectangle-only desktop acceptance (pending).

Meaningful shared panel/chooser/channel/lifecycle integration is assigned to
resolved `openai/gpt-6.1-sol#medium`; isolated settled work would use Luna.
All Electron verification uses authenticated isolated Xvfb through
`scripts/headless-run.sh`, unchanged software runtime and existing local/shipped
resources. Logs/manifests: `/tmp/opencode/rectangle-bar/`.
Run new bar/preview/control checks, existing Rectangle interaction/authentic
save/Close/reopen/PNG, affected Draw/Line/Select/Text/Ellipse/Colorize/notifications,
public core and `npm run test:big5-all`. Preserve exact assertions and timeouts.
Known separate legacy Fill/split/artist-new, Settings swatch-border and standalone
bank-view failures remain exclusions, not passing claims. No desktop, platform,
BBS, new feature or asset rights claims follow from automated verification.

## Implementation and bounded evidence

Rectangle has a separate shared-bar view with exact-byte rendered chooser,
functional physical-cell Colorize and retained fg./bg. choices. No channels means
no artwork/history change. The sidebar retains Outline/Filled right-click style,
indication, tooltip and corner geometry. Rectangle's full bank, upper style/mode
dropdowns and sampled selected-unit colour/Apply controls are no longer shown.
Independent split Apply is deliberately retired here, not replaced by Colorize.
Half Block, Blink, Replace, Split color and right swatches remain disabled/pending.
Ellipse, shared operations and standalone Colorize remain unchanged; future
whole-character/split Colorize semantics are not implemented.

Production delta is limited to `app/big5/{panel,draw-bar-view}.js` and
`app/css/big5.css`. New `rectangle-bar-process-tests.js` and
`rectangle-preview-feedback-process-tests.js` exercise production windows/panels.
Existing chooser/tool helpers, Rectangle interaction fixtures, toolbox and compact
height checks use visible controls/sidebar style requests. Shared preview and
queued-channel tests accept a Rectangle family without changing their exact
assertions; the Line isolation check now uses still-unmigrated Ellipse Apply.

RED: `/tmp/opencode/rectangle-bar/red.log`, exit 1 on artist access to the missing
Rectangle glyph chooser, before production edits. Initial bar/preview GREEN logs
also exist; final verification supersedes those intermediate runs. Integration
caught a CSS-specificity regression while generalizing presentation; original
Draw/Line selector specificity was restored before the final matrix.

The final focused matrix has **14/14 commands exit 0**, including Rectangle
bar/preview/queued ownership, complete existing Rectangle interaction and both
authentic files with real Close/reopen/continued edit/PNG, affected Draw/Line,
Select/Text, Ellipse, standalone Colorize interaction/authentic and notifications.
Exact commands, exits, PASS-group counts and log hashes: local `matrix.json`.
Rectangle measures **58/58/90px** at effective 1200/800/533px in both themes,
centred without horizontal overflow; 150% zoom is checked. Preview faults preserve
the real brush and publish bottom warnings; retired requests suppress ghost
feedback. Queued channels are rejected across modal/admission round trips,
document epoch, blur, failed drain, tool changes and disposal.

Public `env -u MOEB5_LOCAL_CONFIG npm run test:big5`: exit 0, **1085 passed,
one optional resource skip**, zero failures. The bounded
`timeout --kill-after=5s 120s bash scripts/headless-run.sh npm run test:big5-all`
attempt exited **124**, after configured core **1086/1086**, zero failures/skips,
and initial Electron checks. This is an incomplete aggregate run, not GREEN or
an observed product assertion failure. Its single combined 120s budget expired;
no timeout was raised. Remaining aggregate harnesses are verified individually
under the same 120s headless limit, with results recorded separately below.

Local resources were freshly validated with `loadLocalConfig`: shipped semantic
profile `c7ae48e7…`, profile-v1 `d56bae3c…`, auxiliary `64b5f8bf…`; unchanged
uming.ttc SHA-256 `fe952e55…`, face 0, pinned software runtime
`linux-electron-28.0.0-chrome-120.0.6099.56-software`. Authentic hashes match intake.
Full paths and raw/semantic/font/runtime identities are in local `resources.json`;
no third-party assets were copied into tracked files.

No desktop acceptance is claimed. Independent review and scoped native feedback
remain coordinator-owned; known excluded failures above remain unresolved.

### Final verification result

All **12 individually bounded aggregate Electron/workflow harnesses exited 0**:
runtime, renderer, full UI, full editing (including toolbox and style guards),
selection interaction/authentic, stamp interaction/input, freehand interaction/input,
local workflow and authentic workflow. These run the aggregate's full constituent
coverage without changing timeout/assertion/resource policy, but do not change the
aggregate command's recorded exit 124. `aggregate-stages.json` has exact commands,
exits, durations and log hashes. Product source was frozen before the final runs.

Authoritative local manifest:
`/tmp/opencode/rectangle-bar/final-verification.json` — final source/test/config
hashes, exact commands/exits, raw/semantic resources, authentic/font/runtime
identities, log hashes and the aggregate timeout distinction. `git diff --check`
exits 0. Every Electron command uses authenticated isolated Xvfb through the tracked
wrapper, pinned software rendering, existing resources and unchanged 120s bound.
No Git writes, helpers/reviewers, desktop launches or native acceptance occurred.

## Independent review and coordinator verification

Independent `openai/gpt-6.1-sol#medium` review found no concrete correctness,
scope or coverage issues across all 11 tracked deltas and both new Rectangle
process tests against `bbc97bd`. Review included lifecycle ownership, preview
suppression, exact fixture assertions and Draw/Line isolation. Reviewer independently
ran the Rectangle bar and preview/lifecycle process tests using the required
120-second isolated-headless commands: both exit 0, respectively 7 and 3 PASS
groups (not assertion counts). Logs: `review-bar.log`, `review-preview.log` in
`/tmp/opencode/rectangle-bar/`. Reviewer matched 437 evidence hashes, zero mismatches;
no repository edits or Git writes.

Coordinator independently matched 434 source/test/configuration/resource/log hashes,
zero mismatches (`coordinator-identity-check.json`). The normal repository command
`npm run test:big5-all` completed successfully without the implementer's accidental
outer 120-second cap; existing package-script stage limits remained unchanged.
Configured core: **1086/1086**, zero failures/skips, followed by complete Electron
and authentic-workflow stages. Log: `aggregate-coordinator.log`. This fresh normal
aggregate result supersedes the incomplete capped attempt, without erasing it.
`git diff --check` also passed. Review and automated tests do not establish
desktop acceptance. Final coordinator evidence is `coordinator-final-verification.json`
in the same local directory.

## Scoped Rectangle desktop acceptance requested

Launch normally with existing local resources. In Rectangle, check the compact
bar, rendered chooser/Cancel/Manage and narrow wrapping. Right-click the sidebar
Rectangle button to switch Outline/Filled; confirm the indicator/tooltip and
corner-to-corner drawing. Try character clicks/drags, then Colorize with fg./bg.
separately/together/neither and Undo/Redo. Chooser/tool/style changes should cancel
held previews; pending controls must not edit artwork. Optionally save/reopen,
continue editing and export PNG. Confirm returning to Draw/Line preserves their
accepted controls and Ellipse retains its existing bar.

Rectangle desktop acceptance remains pending. Do not advance to Ellipse, implement
future split recolouring or retire standalone Colorize without separate approval.
All changes remain unstaged; no Git staging, commit, push or discard was performed.

## User acceptance

The user subsequently said “accepted”. This records scoped acceptance of the
current Rectangle upper-bar slice, superseding pending-acceptance wording above.
It is user-reported acceptance, not proof of specific native test steps,
Windows/macOS validation or BBS fidelity. Deferred controls and future split
recolouring remain pending. Ellipse is next in the proposed order, but this
acceptance does not authorize its implementation or standalone Colorize retirement.
