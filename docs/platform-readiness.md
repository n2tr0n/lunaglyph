# P6 Platform and distribution readiness

P6 is the final first-release readiness milestone, after P5 product refinement.
Publication requires separate, explicit user approval. P7 collaboration and
P8 solo browser drawing are [v2 targets](v2-features.md). P5 screens licensing
and portability constraints early; revalidate relevant checks after later changes.

## Readiness checklist

Run the remaining P6.2–3 platform and installer checks as the **last P6
step**, after the other readiness work. Use the existing Windows EXEs for
the install, launch, uninstall, and portable smoke checks, and the existing
Linux AppImage for a normal desktop launch. macOS website-download launch
validation stays in the post-beta follow-ups below.
Existing binaries can establish launch behavior for their own builds. Verify
the ANSI-only association and workflow on the eventual cutover artifacts.

For exact-file font/mapping redistribution, notices, and acknowledgements,
consult the task-scoped [AAC and ansi.azure supplied handoff references](architecture/aac-azure-handoff-references.md)
and read the full relevant available local documents before the review. Their
claims require independent verification; missing dependencies need explicit
evidence/acquisition follow-up. This is not licensing clearance or permission
to reuse local assets.

- [x] **P1 (P6.1). Encoding scope — permanently closed:** Big5-UAO is
  LunaGlyph's only supported encoding profile. Big5-2003 and Big5-HKSCS
  interchange are permanently out of scope.
- [x] **Source-checkout font integration and attribution:** the user accepted
  the five pinned, unchanged fonts and accompanying notices on 2026-11-23.
  See the [exact-file audit](architecture/pinned-font-attribution-audit.md)
  and [font notices](../assets/fonts/NOTICES.md).
- [ ] **P2. Cross-platform validation:** Validate packaging, rendering, and
  artist workflows on Linux, Windows, and macOS. Document support limits without
  claiming BBS compatibility.
- [ ] **P3. Installer validation:** Confirm clean installs on all three platforms
  load pinned fonts by hash without checkout files or system font installation.
  Linux checks are partial: the host required a test-only `--no-sandbox` flag
  for packaged binaries, so normal sandboxed launch remains unverified. Existing
  Linux x64 Xvfb checks covered the unpacked build and extracted AppImage with no
  pinned fonts installed; a checkout-created split-colour project reopened with
  the same state and PNG output, then saved and reopened after an edit.
- [x] **P4. P6.4 package/source workstream — closed by user decision, not
  license clearance:** Preserve the historical audit and its unverified limits.
  No ZIP switch, configuration change, rebuild, attribution work, or source
  bundle is authorized in this phase. Permanently closed follow-ups include the
  macOS native-notice follow-up, Windows installer-helper review, FFmpeg source
  work, and separate font-notice recheck. The FFmpeg upstream source reference
  remains in the audit; it is not a corresponding-source bundle.
  Final-artifact inspection (including configured macOS Electron/Chromium
  notice copies) and offering verified Ubuntu sources alongside the AppImage
  are later beta packaging/publication activities, not P6.4 work now. Snap is
  deferred. Public source-repository rights disposition remains separate and
  open; no publication is approved.
  See the [P6.4 package evidence and user closure](architecture/release-package-compliance.md).
- [x] **P5 (P6.5). `.mb5` portability — dropped by user decision:** The
  desktop app will use `.ans` as its only artwork format. No project runtime
  compatibility path is needed.
- [x] **P6 (P6.6). ANSI-only cutover — closed by user decision:**
  The app routes only `.ans`; the old file association was removed from the
  build configuration, and Keyboard Shortcuts uses the text reference.
  The user excluded handling existing `.mb5` artwork and accepted the desktop
  results. The [cutover closeout](superpowers/plans/2026-12-20-ansi-only-cutover.md#closeout)
  records the scoped checks separately from that acceptance.
  The [v2 solo browser drawer](v2-features.md#p8--solo-browser-drawer)
  also uses `.ans` as its planned editable format.
- [x] **P7 (P6.7). Acknowledgements and artwork — closed by user decision:**
  Keep the text acknowledgements, current LunaGlyph welcome artwork and icon.
  The source-tree cleanup removes obsolete Moebius media and their exclusive
  viewers, the README landscape, and the P4d reference image. New credits artwork
  and further rights work for the removed assets are permanently dropped.
  Removal does not establish redistribution rights or change Git history.
- [x] **P8 (P6.8). Authorship and copyright — closed by user decision:**
  Keep the existing Paul Lopez and Andy Herbert credits, upstream copyright
  and licence notices, and third-party notices. The proposed credit rewrite
  and metadata changes are permanently dropped.
- [x] **P9 (P6.9). Support limits — closed by user decision:** Removed the
  “PTT-compatible output” claim from the README. No direct-support statement
  was added. [PTT compatibility](v2-features.md#ptt-compatibility) remains
  unverified and is a v2 target.
- [ ] **P10. Public links:** Once the final public URL is known, audit Help
  links, README, metadata, and acknowledgements for stale project links. Keep
  genuine upstream credit links distinct. No repository publication or
  visibility change is authorized.
- [x] **P11. Clean release repository and artifacts:** Removed 42 approved
  files: 33 brainstorming scratch files, five retired shortcut drawings,
  and four standalone UAO reference tables. Historical references point to
  pre-cleanup commit `73d8646`. Required notices and the Windows EXEs and Linux
  AppImage reserved for final checks were kept.
  A fresh local clone of `73d8646` with the unstaged cleanup patch passed
  `npm ci` and `npm run build-linux -- --x64 --dir --publish never` without
  private inputs. It passed 1,438 core tests (zero failures; three
  configuration/corpus-dependent skips). With fresh profiles and
  `MOEB5_LOCAL_CONFIG` unset, the tracked Xvfb wrapper verified the source
  welcome window and the unpacked build opening synthetic split-colour ANSI
  from outside the checkout. This host needed test-only `--no-sandbox`.
  Inspected the unpacked build for notices and absence of the removed assets.
  Logs: `/tmp/opencode/lunaglyph-p611-sHiMRN/`.
  A follow-up removed the dormant Moebius editor, its legacy windows, unused
  artwork and styles, and the three chat dependencies. Source preserved by
  the earlier [P1 audit](architecture/p1-dependency-audit.md#preservation-and-migration-completeness)
  remains in history at `a530393`. The active Big5 editor, shared workspace,
  acknowledgement and license files, and legacy IPC rejection guards remain.
  Test-only helpers and trial configs moved under `test/`. The fresh-clone
  unpacked Linux build and split-colour ANSI launch passed without private
  inputs. Configured core checks passed (1,441 tests); the Xvfb zoom and
  authentic ANSI save/reopen checks passed with test-only `--no-sandbox`.
  Logs: `/tmp/opencode/lunaglyph-app-cleanup-E9FI1v/`,
  `/tmp/opencode/lunaglyph-cleanup-regression-7tKJPp/`, and
  `/tmp/opencode/lunaglyph-cleanup-ansi-r7rU9I/`.
- [ ] **P12. New logo screen:** Agree on the design and placement, then add
  the new LunaGlyph logo screen.
- [ ] **P13. Basic versioning:** Decide and document how to number pre-alpha
  builds, betas, and the first public release. Apply the agreed scheme to
  LunaGlyph's version metadata and verify that builds report the expected
  version before final platform and installer validation.
- [ ] **P14. Final application icon:** Develop and approve the final LunaGlyph
  icon, then update the packaging artwork before final platform and installer
  validation.

## Post-beta follow-ups

- [ ] **Unsigned macOS website downloads:** Validate the download-and-launch
  flow on Apple Silicon and Intel. Gatekeeper rejected the inspected unsigned
  DMG's app. Document a launch route only after testing it. No signing change
  is approved.
- [ ] **Dependency advisories:** Triage GitHub dependency alerts when available.
  The macOS host reported 27 advisories from `npm ci`; applicability to the
  shipped app has not been assessed.

## macOS testing host option

Scaleway advertises an Apple silicon Mac mini M4 (16 GB RAM, 512 GB SSD) at
[€0.24/hour (€5.76/24h, excluding taxes)](https://www.scaleway.com/en/pricing/apple-silicon/),
with a 24-hour minimum (checked 2026-10-25). Recheck pricing and stock before
booking. Its dashboard provides preconfigured remote desktop connection details,
usable from Windows with a compatible VNC/ARD viewer; see [Scaleway's connection
guide](https://www.scaleway.com/en/docs/apple-silicon/how-to/access-remote-desktop-mac-mini/).
This is an untested candidate, not a rented host or platform acceptance: ARM64
testing does not establish Intel macOS support, remote latency limits drawing
responsiveness assessment, and it grants no release authorization.

P6 completion establishes readiness evidence only. It does not authorize public
release.
