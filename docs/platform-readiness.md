# P6 Platform and distribution readiness

P6 establishes platform and distribution readiness after P5 product refinement.
It is not publication approval. User-controlled public release follows P8 only
if the user explicitly decides it is ready. P5 screens licensing and portability
constraints early; revalidate relevant checks for changes made in P7 or P8.

## Readiness checklist

For exact-file font/mapping redistribution, notices, and acknowledgements,
consult the task-scoped [AAC and ansi.azure supplied handoff references](architecture/aac-azure-handoff-references.md)
and read the full relevant available local documents before the review. Their
claims require independent verification; missing dependencies need explicit
evidence/acquisition follow-up. This is not licensing clearance or permission
to reuse local assets.

- [ ] Validate packaging, rendering/fonts, and artist workflows on Linux, Windows,
  and macOS. Publish accurate supported-profile limits without implying BBS
  compatibility; OS-level IME remains optional future work.
- [x] **Source-checkout font integration and attribution:** the user accepted
  the five pinned, unchanged fonts and accompanying notices on 2026-11-23.
  See the [exact-file audit](architecture/pinned-font-attribution-audit.md)
  and [font notices](../assets/fonts/NOTICES.md).
- [ ] **Release-package compliance:** carry forward the exact-file audit for
  unchanged fonts and verify the actual distributed assets and notices. Resolve
  the audit's public-package questions about UMing runtime conversion and
  inherited WenKai material. Review Ruby Big5-UAO source notices for any
  derived mapping and review any newly distributed or modified assets.
- [ ] **Editable `.mb5` portability:** resolve the `RUNTIME_MISMATCH` block for
  supported moves between Linux, Windows, and macOS and across supported
  Electron/Chromium upgrades, even when the exact fonts already match. Define
  and test which runtimes can reopen projects without changing their saved Big5
  bytes, mapping, or rendering settings. Keep explicit recovery for unsupported
  runtimes or unavailable or mismatched resources; do not simply bypass the check.
  Keep this requirement while `.mb5` is supported; reconcile it with the late-v1
  retirement decision below.
  See the [portability follow-up](architecture/project-spec.md#p6-editable-project-portability-follow-up-screen-constraints-early-in-p5).
- [ ] **Acknowledgements and artwork:** Prepare a new acknowledgements presentation
  and artwork for LunaGlyph, preserving required
  upstream credits, copyright/licence notices, and third-party font/artwork
  attribution; verify rights for new or reused assets.
- [ ] **Public repository and Help links:** Once the final public URL is known
  (TBD), repoint Help → Source Code and audit the other Help links, README,
  package/build metadata, and acknowledgements for stale project links. Keep
  genuine upstream credit links distinct. This does not authorize repository
  creation, publication, or visibility changes.
- [ ] **LunaGlyph authorship and copyright sweep:** Credit Paul Lopez as the
  author of LunaGlyph and correct project-facing notices that misattribute
  LunaGlyph's own work. Preserve Andy/Moebius copyright and required licence
  notices for inherited work, along with other third-party attribution.
- [ ] **Retire `.mb5` toward the end of v1:** Target retirement once genuine PTT
  ANSI is validated in P5.11 and can serve the intended editable workflow.
  Before removing support, decide how existing projects will reopen or migrate,
  how to handle state ANSI cannot represent (including old `.mb5` projects
  dependent on the retired UMing HK glyphs, which have no supported migration
  or reopen path), and how this affects P8's `.mb5`
  workflow. Keep `.mb5` available until that transition is agreed and verified.
- [ ] Document published support limits and distinguish PNG-first support from
  unverified BBS behavior.
- [ ] **Installer font and runtime validation:** desktop builds are configured
  to include the five exact fonts used by the normal-launch profile, with their
  notices, and use the checkout's locked Electron version. Verify that packaged
  apps on Linux, Windows, and macOS load the bundled files by hash on a clean
  install, with no system font installation or private checkout resources.
  Windows source-checkout use is not an installer test.
  Linux x64 Xvfb checks passed for the unpacked build and extracted AppImage
  with none of the pinned fonts installed: a checkout-created split-colour
  project opened with the same state and PNG output, then saved and reopened
  after an edit. The test host required a test-only `--no-sandbox` flag for the
  packaged binaries; normal sandboxed launch remains to be verified.
- [ ] **Clean release repository:** near the end of P6, after the final project
  name is confirmed and applied in P5, review and remove unneeded files from the
  release repository, then clone the cleaned repository and verify it builds and
  runs without private maintenance files or ignored local resources. Preserve
  required attribution/licences; separately agree cleanup/repository-operation
  scope. This does not authorize publication.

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
