# P6 Platform and distribution readiness

P6 establishes platform and distribution readiness after P5 product refinement.
It is not publication approval. User-controlled public release follows P8 only
if the user explicitly decides it is ready. P5 screens licensing and portability
constraints early; revalidate relevant checks for changes made in P7 or P8.

## Readiness checklist

Run the remaining P6.2–3 platform and installer checks as the **last P6
step**, after the other readiness work. Use the existing Windows EXEs for
the install, launch, uninstall, and portable smoke checks, and the existing
Linux AppImage for a normal desktop launch. macOS website-download launch
validation stays in the post-beta follow-ups below.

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
- [ ] **P5. `.mb5` portability:** Resolve the `RUNTIME_MISMATCH` block for
  supported moves between Linux, Windows, and macOS and across supported
  Electron/Chromium upgrades, even when the exact fonts already match. Define
  and test which runtimes can reopen projects without changing their saved Big5
  bytes, mapping, or rendering settings. Keep explicit recovery for unsupported
  runtimes or unavailable or mismatched resources; do not simply bypass the check.
  Keep this requirement while `.mb5` is supported; reconcile it with the late-v1
  retirement decision below.
  See the [portability follow-up](architecture/project-spec.md#p6-editable-project-portability-follow-up-screen-constraints-early-in-p5).
- [ ] **P6. `.mb5` transition:** Agree how existing projects and ANSI-
  unrepresentable state will be handled before retiring `.mb5`; keep it until
  the transition is verified and P8 implications are resolved. Retirement was
  previously targeted toward late v1 after genuine PTT ANSI is validated in
  P5.11; that target does not waive this gate.
- [ ] **P7. Acknowledgements and artwork:** Prepare LunaGlyph materials and
  verify rights and required credits, preserving upstream and third-party
  notices.
- [ ] **P8. Authorship and copyright:** Credit Paul Lopez for LunaGlyph while
  preserving required upstream and third-party notices, including Andy/Moebius
  copyright and licence notices for inherited work.
- [ ] **P9. Support limits:** Document supported profiles and distinguish
  PNG-first support from unverified BBS behavior.
- [ ] **P10. Public links:** Once the final public URL is known, audit Help
  links, README, metadata, and acknowledgements for stale project links. Keep
  genuine upstream credit links distinct. No repository publication or
  visibility change is authorized.
- [ ] **P11. Clean release repository:** Review and remove unneeded files, then
  verify a fresh clone builds and runs without private or ignored resources.
  Preserve required notices and agree cleanup scope first. This does not
  authorize publication.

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
release; no automatic release occurs at P6 or P8.
