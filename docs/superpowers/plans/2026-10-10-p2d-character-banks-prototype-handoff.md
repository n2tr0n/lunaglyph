# P2d character-bank prototype — early feedback checkpoint

Date: 2026-10-10
Status: Guarded prototype verified; required early human UI feedback pending.
This is not final P2d acceptance or a completed implementation plan.

## Approved versus pending

The user approved the consolidated [design](2026-10-10-p2d-character-banks-design.md),
separate [implementation plan](2026-10-10-p2d-character-banks-implementation.md),
mixed Luna/Sol execution and Build authorization. Future custom character palettes
are earmarked under P4. The requested exact-file mapping/font/derived-asset
license pass is explicitly a P5 gate in the [roadmap](../../architecture/project-spec.md).
No font bundling or redistribution decision was made.

Task 1's pinned Ruby 3.3.8 profile/config generator, Task 2's byte-first catalog
and isolated previews, and Task 3's guarded bank/grid prototype are implemented.
Independent combined SPEC/QUALITY correction review found no Important blockers
for this prototype. Initial findings and all repair attempts remain in local evidence.

**F-key/glyph-click typing and restart persistence are not connected yet.**
The visible prototype explains that limitation. A glyph click selects the existing
Stamp/Replace choice; committed grid selection does likewise while navigating to
its fixed bank, without inserting artwork. Browsing/Cancel does not change that
choice. Existing explicit Stamp/Replace remain separate tools.

Tasks 4–6 and final desktop acceptance remain pending. Continue approved execution
after the early feedback below; no new scope, semantics or Git actions are implied.

## Try the prototype

Quit existing app instances. From the repository root, launch normally:

```sh
MOEB5_LOCAL_CONFIG="$PWD/.superpowers/sdd/2026-10-10-p2d-character-banks-implementation/uao-config.json" npm start
```

This chooses the full-profile local configuration for this launch, not a remembered
configuration overwrite. No Chinese input method installation is required.
The toolbar is scrollable if its new controls are below the visible area.

Please give feedback on these two interactions before full input integration:

1. Switch **Drawing / All characters**. Use previous/next, wrap at either end and
   directly enter bank numbers. Do the twelve labelled previews and page numbers
   make sense? All has 1,657 banks; the final bank contains five entries and seven
   visibly empty F-key slots.
2. Click an **F-key label** or **Choose character…**. Browse grid pages, choose a
   character and check that it takes you to its fixed bank/highlighted slot without
   inserting artwork. Try Cancel/Escape and page fields. Report confusing layout,
   focus, labels or navigation, not just whether the window opens.

Do not test F-key typing or restart persistence as delivered features yet. This is
early prototype feedback, not final acceptance of placement/history/save/reopen/PNG.

## Repertoire and resources

- `converter-ruby-uao-v1`: 19,782 pair identities + 95 printable ASCII = 19,877 byte
  identities, retaining aliases. These are not 19,877 distinct glyphs.
- Current pinned font/geometry availability: 19,136 available / 741 visibly disabled.
  No fallback font or replacement character. Availability does not prove every
  glyph's shape or full cross-platform rasterization.
- Existing UMing TTC SHA-256
  `fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`,
  face 0 (`AR PL UMing CN`), fixed 10×20 cells, baseline 17 and original palette.
- Original subset and P1a configs remain auxiliary resources. Old `.mb5` projects
  retain their exact saved profile and banks; there is no automatic repertoire upgrade.
- Local config SHA-256
  `c3767e2b71ce75332dd2b985a43d2ae164d024e304a1d7a35f622bb8db48bab7`.

## Verification of the current prototype

All invocations exited 0; full logs/source/test/config hashes are in
`.superpowers/sdd/2026-10-10-p2d-character-banks-implementation/prototype-final-verification.json`.

| Check | Fresh result |
| --- | --- |
| `npm run test:big5` | 659 total; 658 pass, one existing labelled optional-local skip; no failures |
| `timeout --kill-after=5s 240s bash scripts/headless-run.sh npm run test:big5-all` | 659/659 configured, zero skips/failures; legacy native/UI/editing/selection/authentic workflow completion markers |
| Focused full-profile `--view` and `--renderer` | Navigation/focus/disabled states/races and exact artwork/preview/PNG pixels pass |
| Existing diagnostic production-process check | Trusted selection route and held-mouse fallback/close paths pass |
| Explicit original-profile corpus verification | 31 reviewed outcomes: 27 supported + one supported with diagnostics, three unchanged blocked cases; 28 exact supported renders |
| Read-only original preservation audit | All 759 original entries unchanged; only the 30 previously pinned comparison additions |

Focused stages used sequential authenticated isolated Xvfb with pinned software
rendering, never the user's desktop display. Exact argv is in the approved plan
and local logs. No timeout increase, assertions relaxed or new skipped checks.
Fresh native regressions include Cancel preserving Stamp choice, selected ASCII
Stamp with one-cell attributes, same-profile chooser invalidation, cross-profile
replacement and main-owned Undo recovery without an intervening focus change.

Configured aggregate log SHA-256:
`b49c78a4915db7148d9b068a27d4d2b4ded97d68fafdbea821157dd82b4dfdad`.
This evidence is automated Linux verification, not new desktop acceptance.
Carry the user's four accepted P2c desktop outcomes separately; they were not
reaccepted by this prototype. OS-level IME, P2e combined acceptance, Windows/macOS,
public release and faithful BBS/export validation remain pending.

## Remaining review notes

Nonblocking for the prototype, explicitly not verified away:

- Add the detached-slot-label guard/regression before completing Task 4's stale
  input/chooser boundary (glyph/grid callbacks are already guarded).
- Distinguish config publication success from failure to remove the private temp
  link after publication; never delete the published destination during cleanup.
- Add publication-time destination-collision and post-publication cleanup fault
  coverage. Write/sync/close fault atomicity already has genuine RED/GREEN.

## Continuation and accounting

The authoritative plan/design are now in the repository; external copies removed.
Recheck Git status/branch/log on fresh-session continuation. Initial branch was
`p2d---traditional-chinese-support` at `b79efcb9104e0975ee34bb61bbe58741899819e7`.
All changes remain unstaged. No branches/worktrees, staging, commits or pushes.

Changed areas: `app/big5/{profile,renderer,character-banks,character-bank-view,panel,controller}.js`,
`app/css/big5.css`, pinned `app/big5/data/` and `third-party/ruby/` assets, two profile/config
scripts, their pure/native tests and roadmap/design/plan/pilot documentation.
No fonts or artwork were copied into tracked files.

Once-only implementation token collection is still pending final Task 6 verification,
not this intermediate feedback gate. Include every unique worker/reviewer session,
resumption, failed invocation and repair from local `review-history.md` and all logs.
Do not merge or recollect planning's already-failed/unknown usage record, double count
resumed sessions, infer overlap or claim pilot savings.

**Next action:** obtain the two scoped UI feedback outcomes above; make only approved
corrections, then proceed with the already-approved exact-byte typing and navigation
persistence work. Keep prototype feedback distinct from final acceptance.
