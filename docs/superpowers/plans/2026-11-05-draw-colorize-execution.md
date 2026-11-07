# Draw Colorize — bounded execution

## Authorization and scope

The user selected the recommended Draw Colorize investigation, agreed physical-cell
targeting with Split off and existing-character targeting with Split on, agreed
mode behaviour, and approved the short chat design for implementation.

- Split off: crossed physical cells use sidebar colours.
- Split on: either half targets the existing two-cell character; sidebar colours
  go left, Right colours go right. One-cell characters use sidebar colours only.
- Only enabled FG/BG channels change. No enabled channels means no edit/history.
- Character bytes and untargeted attributes remain exact. Colour settings are
  captured at stroke start; finish active strokes before control/mode changes.
- Colorize is a Draw toggle; turning it off restores the previous character mode.
  Retain channel, Split and Right colour choices. Right controls during split
  Colorize do not depend on the selected brush glyph's width.
- Preserve standalone Colorize, shape routes, accepted layout, Undo/Redo,
  editable save/reopen and PNG. Eyedropper work and retirement are excluded.

Starting state: branch `p5.1.a`, HEAD `8067ed0`; only the previous session's
untracked `2026-11-05-upper-bars-accepted-next-functional-handoff.md` was present.
No staging, commits, branch changes, installs, assets or config/storage changes.

## Checklist

- [x] Read AGENTS/handoff; recheck Git; inspect existing routes and approve design.
- [x] Observe meaningful RED before production edits.
- [x] Implement and run focused targeting/channel/input/history checks.
- [ ] Obtain early scoped desktop feedback on concrete ordinary/split examples.
- [x] Independent Sol review (no blocking corrections; two P3 coverage limits below).
- [x] Final public/configured core and relevant sequential Electron/authentic matrix.
- [x] Record automated evidence separately from user desktop acceptance (pending).

## Execution / verification

Cross-layer input, command validation and stroke/history work is assigned to
explicitly resolved `openai/gpt-6.1-sol#medium`, not Luna. Coordinator owns review
and final matrix. No helpers or concurrent Electron runs.

All Electron checks use `timeout --kill-after=5s 120s bash scripts/headless-run.sh`
with the correct Node/direct-Electron entry point. Aggregate: `npm run test:big5-all`
without an outer timeout (existing 240s per-stage bounds). Wrapper supplies
`.local-corpus/moebius-experiment/profile-v1/config.json`; shipped profile is
`app/big5/data/default-config.json`. Pinned software rendering, 10×20 cells,
existing palette and `/usr/share/fonts/truetype/arphic/uming.ttc` face 0 stay fixed.
Logs and identities belong under `/tmp/opencode/draw-colorize/`.

Implementer session: `ses_e50ef8980ffe2eCnpz7DHs4dnY`. A usage-limit interruption
left only tests/docs; the user requested continuation and the same implementer
resumed. No production edits preceded the meaningful RED: three core cases failed
on absent Right/owner targeting and Draw mode; the production fixture failed on
the disabled Colorize control. Logs: `red-node.log`, `red-electron.log`.

Focused evidence: 91 Node tests passed; nine sequential Electron invocations passed,
including explicit shipped/local new-feature proofs, four drawing bars, standalone
Colorize, existing split controls and preview failure handling. Exact commands and
resource identities: `/tmp/opencode/draw-colorize/implementer-evidence.md` and
`tested-identities.sha256`. Intermediate local A2CC fixture mismatch was corrected
to supported A262; obsolete pending-control expectations were migrated; a Node
invocation of a direct-Electron fixture was corrected. These are not product RED.
Known legacy full Fill/split BG-only oracle exclusions were not changed or closed.

Independent read-only Sol/medium review: `ses_e50de7393ffeGjTkzCXRwX7tPp`, no
blocking production findings. Reviewer independently ran the four changed core
test files (36 passed, zero failed/skipped) and `git diff --check` (exit 0), no
Electron launches. Two nonblocking P3 coverage limits are retained explicitly:
the new native fixture waits for idle between pointer steps, so does not directly
combine delayed rendering with a pending Draw Colorize control intent/document
replacement; shared gated Freehand tests and queued-Right Node tests cover parts,
not that whole combination. Bar layout assertions run with Colorize off, not
directly active; controls/DOM layout and CSS structure are unchanged. Coordinator
accepts these as scoped coverage limits, not claims of exhaustive verification.
Fresh final matrix completed sequentially via
`/tmp/opencode/draw-colorize-final-matrix.py`; exact commands are in
`/tmp/opencode/draw-colorize/final-commands.json`. Early desktop feedback was requested on ordinary versus
split targeting, including a selected ASCII brush over existing Big5 artwork.

### Final coordinator verification — 2026-11-05

**Implementation and scoped automated verification complete; user desktop
acceptance pending.** All 15 final matrix entries exited 0 on unchanged tested
source/test/resource identities. This was a fresh sequential matrix, not reuse of
the implementer's focused runs. Existing per-stage bounds were retained.

| Check | Result | Seconds |
| --- | --- | --- |
| Public core | 1091 passed, one existing optional-resource skip, zero failures | 52.428 |
| Configured aggregate | 1092 passed, no skips/failures; all Electron/authentic workflow stages passed | 259.311 |
| New Draw Colorize, explicit shipped profile | passed | 5.020 |
| New Draw Colorize, explicit local profile | passed | 3.789 |
| Draw / Line / Rectangle / Ellipse bars (separate commands) | all passed | 19.136 / 20.158 / 33.622 / 38.340 |
| Standalone Colorize interaction / authentic | both passed | 8.242 / 9.473 |
| Existing split Draw controls / preview feedback | both passed | 4.012 / 2.404 |
| Upper-bars closeout / existing Eyedropper | both passed | 24.578 / 6.765 |
| Full-profile banks | all six sequential stages passed | 172.767 |

Authoritative manifest:
`/tmp/opencode/draw-colorize/coordinator-final-verification.json`, SHA-256
`c95980bfb72492fb7b4ceb9f8e7aa79646907b028dd1bc988607ae44fa9a4587`.
Logs are `coordinator-*.log` in that directory. Coordinator freshly rehashed all
504 recorded source/test/script/config/profile/font identities and all 15 logs:
zero mismatches. Authentic material/source hashes are also asserted by the
relevant fixtures; no restricted material was added to Git. `/tmp` evidence is
ephemeral, not a durable distribution artifact. Documentation postdates the
product matrix; no production/test/resource edits followed the tested state.

Product files: `app/big5/{colorize-command,colorize-edit,session-freehand,input,
tool-state,toolbox-view,panel,draw-bar-view}.js`. Core tests changed in
`test/big5/{colorize-command,colorize-edit,session-colorize,tool-state}.test.js`;
new production proof is `test/electron/draw-colorize-process-tests.js`; four
`{draw,line,rectangle,ellipse}-bar-process-tests.js` fixtures migrated obsolete
pending-Draw expectations without enabling deferred controls. Documentation updates
are this record, `docs/architecture/project-spec.md`, `docs/final-polish.md` and
`docs/development/ui-style.md`. The prior untracked handoff is preserved unchanged.
All changes remain unstaged; no commits, branch changes or other Git writes.

No whole-P5, platform, optional IME, independent converter-fidelity or BBS/ANSI
claim follows from this matrix. Known legacy full Fill/split-suite exclusions and
the two review coverage limits remain open. Two-half Eyedropper and standalone
Colorize retirement remain separately gated, not implemented here.

## Scoped Linux desktop check (pending)

**Desktop feedback, 2026-11-06:** the user reports that hitting Colorize changes
the bar size and explicitly deferred fixing it until tomorrow. Desktop acceptance
is not granted. Preserve the current implementation; no diagnosis or correction
was performed for this report. Next requested follow-up is to reproduce the
off/on size change, identify its cause and agree a scoped correction without
redesigning the accepted bar. The existing active-Colorize layout coverage gap
above remains relevant, but is not proof of the cause.

Restart with normal `npm start` using the existing valid local setup. Use a scratch
copy of artwork; no diagnostic flag or new configuration is needed.

1. Draw → Colorize, Split off: enable FG only and click the right half of an
   existing Big5 character. Only that half's FG should change; Undo restores it.
2. Split on: set distinct sidebar/Right colours and enable FG/BG. Touch either
   half; both halves recolour with the appropriate sources, without replacing the
   character. Repeat with an ASCII drawing brush selected, then on an ASCII target.
3. Drag across a mixture of ASCII and Big5; one Undo restores the whole stroke,
   and Redo reapplies it. Turn both FG/BG off and confirm painting makes no edit.
4. Toggle Colorize off/on and switch away/back: retained colours/channel settings
   should remain usable; ordinary Draw should still overwrite characters normally.
5. Save `.mb5`, reopen, continue colouring, and export PNG. Confirm visually useful
   split colours and geometry. Automated exact-state/pixel checks are separate.

User-reported acceptance has not yet been received for this feature. Xvfb does not
establish native desktop visibility, Windows/macOS, optional IME or BBS fidelity.
