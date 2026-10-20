# P4 accepted — P4.5 fresh-session handoff

Next milestone: **P4.5 — Performance and responsiveness**, followed by P5 public-release readiness.

> **Superseded for current scheduling:** P4.5 has since been closed against the
> agreed usable-performance scope. Continue from the
> [2026-10-19 P4.5 closeout and P5 handoff](2026-10-19-p4-5-closeout-p5-handoff.md)
> for current status, limits and next action. The P4 acceptance inventory and
> evidence below remain historical context.

## Scheduling update — 2026-10-17

P4 remains closed with the historical acceptance and evidence below. P4.5,
**Performance and responsiveness**, has been inserted between P4 and P5; its
[plan](2026-10-17-p4-5-performance-plan.md) schedules reproducible baselines,
profiling and reviewed, measured improvements before P5. The user-reported
Windows drawing/editing sluggishness is motivation, not a reproduced diagnosis
or a performance result. This is planning authorization only; no implementation
or runtime change is approved. P5's existing outstanding release work remains.

## Accepted outcome and current state

On 2026-10-17 the user reported **“all five passed”** for the integrated Linux
artist checklist and subsequently requested **“let's close out p4.”** Scoped Linux
P4f and P4 are closed against the inventory below. This is not public-release,
Windows/macOS, exhaustive glyph correctness or BBS compatibility acceptance.

Last read-only Git check: branch `P4f` tracking `origin/P4f`, HEAD `2209f8f`
(`Merge pull request #20 from n2tr0n/p4e`); previous entries `06eb4c4`, `aa0e967`.
P4f tests/planning/guide are untracked and the project spec/character-bank guide
have unstaged changes. No staging, commits, merges, branch creation or pushes
were performed by the agent. Recheck status/branch/log in the next session.

## Final essential-workflow gate inventory

| Gate | Outcome and evidence |
| --- | --- |
| Essential drawing tools | P4a accepted Stamp, Freehand, physical-cell Colorize and Eyedropper; P4b accepted Lines, Rectangle and Ellipse; P4c accepted bounded colour Fill. Their execution records remain linked in the project specification. Spaces-only Stamp and eligible-region/background Fill remain explicit limits, not general replacement tools. |
| Art-focused character picking | Accepted P2d fixed banks/All characters and paged exact-byte chooser plus P4e favourites/custom F-key banks. Preferences remain outside artwork/history and `.mb5`. |
| Dual-colour creation and editing | Accepted P4d Split Stamp/Freehand with independent per-half colours; existing physical-half Colorize edits and Eyedropper remain available. The combined P4f tests/desktop check cover new split content, revisions and exact history. No additional existing-character convenience UI is required for this accepted scope; possible future convenience work is not implemented by closeout. |
| Selection/rearrangement and integrity | P4f New/B5-0021/B5-0012 scenarios cover newly drawn output, shaped continuation-crossing selection, clipped Paste, overlapping Move, omitted-content recovery, exact bytes/owners/half-colours and complete-context Undo/Redo. Existing independent regression oracles remain. User accepted rearrangement/history in the five-step desktop check. |
| Editable finish/resume | Three P4f workflows save, genuinely Close/reopen, continue editing/save and genuinely Close/reopen again; exact state/resources and fresh history checked. User accepted `.mb5` close/reopen/continued editing. No cross-machine/runtime portability claim. |
| PNG delivery | Production export route writes native destination files; decoded RGBA agrees with committed artwork. Separate corpus baselines constrain rendering correctness. User accepted artwork-only PNG in the desktop check. Dialog destination selection is stubbed in automation; native dialog interaction is not automated proof. |
| Published repertoire and limits | `docs/development/artist-workflow.md` and `character-banks.md` publish mapping/availability versus visual-validation distinctions, pinned resources, importer bounds, tool/storage/PNG limits and exclusions. Availability is not universal visual validation. |
| User-assisted drawer comparison | Twelve exact-byte examples generated. User noticed real ▏/▕ thickness asymmetry, inspected the Chinese-language drawer, saw thick/thin lines and said “I *think* we are ok here.” This satisfies the limited practical user-assisted comparison for this closeout; exact identities/settings could not be established. No twelve-case agreement, external rendering oracle or BBS fidelity is claimed. The user then requested P4 closure with this documented limit unchanged. |
| Independent review and integrated Linux feedback | Independent Sol review found no Critical/Important issues; two minor assertion-hardening follow-ups retained in the P4f execution record. User reported all five normal-launch desktop checks passed. These are separate evidence sources, not interchangeable proofs. |

No essential scoped Linux P4 workflow remains uncovered in this inventory. Exact
drawer equivalence remains an explicit evidence limitation, not a claimed pass or
new compatibility requirement. This closeout adds no product behavior or assets.

## Verification evidence

Evidence root (ignored, local only):
`.superpowers/sdd/2026-10-17-p4f-artist-workflow-implementation/`.

- Final matrix: **31 sequential commands, all exit 0**. Exact commands, configs,
  durations, counts, log paths and hashes: `final-1-results.json`.
- Public core: 893 passed, one optional local-fixture skip (894 total).
- Configured core: 894/894 passed, zero skips/failures.
- Authenticated Xvfb via `scripts/headless-run.sh`, pinned software runtime;
  full-UAO, original and accepted P1a corpus profiles are distinct per-command.
- `check-evidence.py final-1` freshly revalidated all 31 log hashes and **1,226**
  unchanged current source/test/config/resource identities during closeout.
  Tests were not rerun for documentation-only acceptance/status changes.
- Results SHA-256: `5f801ddf77f795d5394c2031f12bbc814d78420040028e28e718d9fa1deea896`.
- Before/after identity manifest SHA-256:
  `81400ae68927dc526fe5d2c0c94d205f0f5b610c5f23b7b75d2ce6d2956a1879`.
- Summary SHA-256: `9af6d86c21668d0cca9b48c3156d862dbed2997beb698592af71211f27164837`.
- Calibration failures prove draw/Move/save/PNG assertions detect omitted/altered
  test operations; they are **not** product RED/GREEN. Initial test-authoring
  failures and corrections remain recorded, not erased.

## Constraints, resources and remaining work

- Preserve the 31-piece intake, original hashes, accepted baselines and exclusions.
  Local material remains ignored under `.local-corpus/`; do not reacquire it or
  commit fonts/artwork. Clones do not contain these resources.
- Runtime/profile/font identities and 10×20 geometry are in the artist guide and
  final logs. Headless tooling is the tracked wrapper with established local
  fallback; never use/reconfigure the user's desktop display for automation.
- Local comparison output: `/tmp/opencode/p4f-artist-105Qmn/comparison.{mb5,png,json}`;
  temporary outputs may disappear. Regenerate with the documented harness if needed,
  never replace authentic baseline assets.
- P5 remains **not started by this closeout**: Linux/Windows/macOS packaging and
  testing; font/rendering validation; exact-file rights, notices and distribution
  review; documentation and artist testing; editable portability. Release identity
  requires new acknowledgements and the user-supplied final public repository URL.
- P6 includes final polish and the user's approximately 7,000-file collection
  validation. No collection location/files are requested now. Two minor P4f
  test-hardening notes are retained in its execution record, not new implementation.
- BBS fidelity/faithful ANSI export are separate later work. IME is optional future
  work, not a release gate. Collaboration/browser work remains separately scoped.
- User manages Git in VS Code; leave all work unstaged and never infer permission
  to commit/push/publish from milestone acceptance.

## Essential reading and next action

Read this handoff, recheck Git status/branch/log, then read the living
`docs/architecture/project-spec.md`, the [P4.5 plan](2026-10-17-p4-5-performance-plan.md),
the relevant P5 sections, and
`docs/architecture/big5-design.md` before architectural planning. Preserve the
PNG-first handoff/intake/converter research required by AGENTS.md; for provenance
and redistribution use the completed AAC/font research rather than guessing rights.
P4 evidence details: adjacent P4f design, implementation and execution records;
accepted preceding checkpoint: `2026-10-16-p4e-accepted-next-session-handoff.md`.

**Next action:** establish the P4.5 reproducible native Windows/Linux workload
and baseline, then profile before proposing budgets or implementation. P5 follows
P4.5 and remains outstanding: its packaging/resource/licensing status and
Windows/macOS release work still need review. No implementation, installation,
acquisition or publication is authorized by this planning update. The user can
review/commit the unstaged P4f changes in VS Code first.
