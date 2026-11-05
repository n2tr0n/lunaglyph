# Next session: upper-bars UI-pass closeout audit

Prepared 2026-11-04 in the existing session for `/home/me/repo/moeB5ius`.
Read `AGENTS.md` first. This note authorizes no new product work or Git actions.

## Next action and approval gates

Eyedropper presentation and the matching Fill/Eyedropper **58px** height follow-up
are **accepted**: after the final verification summary the user replied
“approved”. Do not request repeat acceptance, redesign these bars, or wire their
deferred features. Previous Select/Text, Draw, Line, Rectangle, Ellipse and Fill
acceptance remains intact; see their referenced records.

The next identified step is the **separately gated UI-pass closeout**. Start with
a read-only audit of the required checklist, inspecting actual controls/tests and
distinguishing already working items from gaps. Report evidence and the smallest
remaining proposed changes/tests; get scoped approval before product edits or
declaring the whole UI pass accepted. Acceptance of Eyedropper is not approval of
closeout implementation or later functional work. No closeout audit was completed
in this session. Do not assume every unchecked historical item needs new code.

Audit these items from the rollout checklist, lines 121–149:

- Manage banks in the chooser, including empty-bank access.
- Removal of Choose-character buttons, retaining F-key-label chooser access.
- Move/Copy retaining the previous tool's upper bar without placement buttons;
  preserve artwork previews and existing placement/cancel interactions.
- Accepted compact, bank-free Eyedropper presentation versus pending readout wiring.
- Prefix-free hexadecimal Code labels and documentation of encoded-byte meaning.
- Cross-bar layout/state review, acceptance records, and honest yellow/deferred
  markers matching later-P5 tasks.

## Fresh checkout inspection and work to preserve

- Branch `p5.1.a`, status aligned with `origin/p5.1.a` (no fetch performed).
- HEAD `880e9200493a9869d74a61262cde8c43e71327d3` — `fill mode new ui`.
- Recent commits: `880e920 fill mode new ui`, `f1a07a1 planning`, `dc1c199 ellipse`,
  `856b3af planning`, `c451e49 rectangle ui`, `bbc97bd /handoff`,
  `51ad867 line mode top bar`, `bdafa69 new draw bar header`.
- **Staged:** none. **Unstaged tracked:** `app/big5/panel.js`,
  `app/css/big5.css`, `docs/development/ui-style.md`,
  `test/electron/fill-tests.js`, `test/electron/fill-wrap-process-tests.js`,
  `test/electron/select-text-bar-process-tests.js`, `test/electron/toolbox-tests.js`.
- **Untracked before this handoff:**
  `docs/superpowers/plans/2026-11-04-eyedropper-presentation-execution.md`,
  `test/electron/eyedropper-bar-process-tests.js`. This handoff adds one file only.

All listed dirty work is the accepted Eyedropper/58px follow-up and associated
tests/docs. Preserve it. No staging, unstaging, commits, pushes, resets or assumed
merges; the user manages Git through VS Code. Recheck state next session rather
than assuming it remained dirty or that the user committed it.

## Accepted implementation and important boundaries

- Eyedropper has Code/glyph, Foreground and Background groups, no bank row, with
  matching 12px Roboto/theme ink and square 22px wells. All three groups have
  short theme-appropriate yellow development underlines and accessible pending
  descriptions. Values are **—** and wells empty: never invent sample values.
- Existing click sampling still captures exact bytes/physical-cell colours and
  returns to the previous tool; Escape and admission/lifecycle guards remain.
  `panel.updateHover` and the input hover route are Fill-only. New Eyedropper hover
  readouts and two-half sampling are **not implemented or approved here**.
- Fill and Eyedropper now have a **58px minimum**, matching drawing bars. Actual
  wrapped height still reaches viewport sizing through the existing observer;
  disposal removes the tool-specific height properties. Fill grows/resets
  58→114→58px in the tested narrow case. Older 48px mockup/docs/test history is
  superseded for these two bars; 48px Code spacing/sidebar icons are unchanged.
- Fill's live hover readout, exact uppercase byte hex without `0x`, native
  10×20/20×20 glyphs and split attributes remain. No artwork/encoding/profile,
  palette, font, storage or sampling algorithm changes were made.
- Shared chooser/manager overlays, critical feedback and bottom status remain;
  bank-free Eyedropper has no new chooser button. Chooser access remains through
  Select/Draw. Preserve accepted shared drawing and shape Colorize behavior.
- Half Block, Blink, Replace, pending tool integrations, split-colour Colorize,
  two-half Eyedropper sampling and retirement of standalone Colorize remain
  separately gated later work. Yellow UI is not proof of working functionality.

User acceptance is scoped and user-reported, not a claim that every manual case
was individually performed, screenshot evidence, or platform/BBS compatibility.

## Historical verification — 2026-11-04

Latest authoritative evidence is the **58px** final matrix:
`/tmp/opencode/readout-height-58/final/coordinator-matrix.json`, SHA-256
`2d8d537add63263c54206519ac558a2e3c08aa4d8ffec6b43d2a5fedde3ff7d8`.
All **13 commands exited 0**, rerun for the final state without reusing the older
48px results. Public core:1085 passed/one optional-resource skip/zero failures.
Configured core:1086 passed/no skips/failures; aggregate Electron and authentic
workflows passed (244.828s, normal per-stage bounds). Focused sampling preserves
authentic source hashes. Exact commands/log hashes/durations are in that manifest:

```sh
env -u MOEB5_LOCAL_CONFIG npm run test:big5
npm run test:big5-all
```

The other eleven commands use the exact prefix
`timeout --kill-after=5s 120s bash scripts/headless-run.sh`, then:

- `node_modules/.bin/electron test/electron/eyedropper-bar-process-tests.js`
- `node test/electron/eyedropper-process-tests.js` (local; then separately with
  `--config app/big5/data/default-config.json`)
- `node_modules/.bin/electron test/electron/fill-wrap-process-tests.js`
- `node test/electron/fill-process-tests.js --hover-only` (local; then separately
  with `--config app/big5/data/default-config.json`)
- Five separate direct-Electron commands:
  `node_modules/.bin/electron test/electron/{select-text,draw,line,rectangle,ellipse}-bar-process-tests.js`
  (expand one filename per command, run sequentially).

New parity coverage checks actual toolbar/artwork alignment, centered fields and
unchanged session snapshots across Fill/Eyedropper/Line/Rectangle. Independent
Sol/medium review found no actionable findings; it did not independently run the
matrix. Earlier failures/corrections are retained in the execution record:
obsolete bank/height oracles migrated, fixture syntax fixed, meaningful REDs
observed. An earlier implementer-reported sampler timeout was not reproduced;
cause remains unknown, no workaround/deadline relaxation was introduced.
Historical legacy full Fill algorithm-oracle exclusions remain unclosed and are
not claimed green. Use the latest matrix, not older partial/48px manifests.

Handoff preparation freshly matched **498** source/config/resource identities and
all13 stage-log hashes, zero mismatches. This was an identity check, **not new
product test execution**. Acceptance documentation postdates the matrix.
Evidence exists now but `/tmp` is ephemeral: report unavailable evidence honestly,
and recheck identities before any permitted reuse or rerun affected checks.

## Essential references and prerequisites

Read by task, with explicit acceptance/latest follow-ups superseding older pending
statements:

1. `docs/superpowers/plans/2026-11-04-eyedropper-presentation-execution.md` — accepted
   scope, 58px amendment, review, detailed failure history and evidence.
2. `docs/superpowers/plans/2026-11-01-upper-bars-rollout-checklist.md` — closeout
   lines121–149; `2026-11-01-upper-bars-design-notes.md` in the same directory —
   closeout/readout decisions, mockup-versus-functional distinctions.
3. `docs/development/ui-style.md` — final shared58px section;
   `docs/final-polish.md` and P5.1/later-P5 sections of
   `docs/architecture/project-spec.md` — remaining work, not new approvals.
4. `docs/superpowers/plans/2026-10-19-p5-1-ui-refinement-workflow.md` and
   `docs/development/headless-testing.md` — slice gates and test rules.

Mockup: `.superpowers/brainstorm/984298-1793567124/content/upper-bars-v51.html`
(exists locally; illustrative samples, obsolete48px baseline superseded).
Original Moebius is read-only at `/home/me/repo/moebius/app/`.

Existing local config `.local-corpus/moebius-experiment/profile-v1/config.json`,
semantic profile `d56bae3c48f74e2b38285e0196012affc46e4cee077ed8f96426f14023216280`;
shipped `app/big5/data/default-config.json`, semantic profile
`c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`.
Font `/usr/share/fonts/truetype/arphic/uming.ttc`, face0, SHA-256
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`;
runtime `linux-electron-28.0.0-chrome-120.0.6099.56-software`,10×20 cells,
existing converter-aligned palette. Configs/font exist now; authentic raw
376/503 resources and provenance remain ignored under `.local-corpus/`.

All automated Electron checks must be **sequential**, authenticated isolated Xvfb
through `scripts/headless-run.sh`, never the user's display. Wrapper supplies local
config and clears inherited display/auth/Electron-as-Node settings; fallback
`$HOME/.local/share/moeb5ius/headless/usr/bin`. Retain120s focused and existing240s
aggregate per-stage bounds; no aggregate outer timeout or weakened assertions.
Check Node-wrapper versus direct-Electron entry points before invoking tests.

No installation, asset acquisition/bundling, config/profile/storage changes,
publication or OpenCode configuration changes are authorized. Restricted artwork
and fonts stay local; availability is not redistribution permission. Windows/macOS,
optional IME and BBS/faithful ANSI export are not validated by Linux headless tests.
If architecture becomes necessary, complete AGENTS-required reading and obtain
separate spec/plan approval. Resolve available model IDs/effort before any later
authorized delegation; keep trust/shared lifecycle work with Sol.
