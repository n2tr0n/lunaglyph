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
- [ ] Record exact-file provenance, licenses, redistribution terms, and required
  notices for mappings, fonts, and derived/extracted/converted assets. Specifically
  review the exact AR PL UMing (`uming.ttc`) face/file and any derived face data,
  including attribution and availability obligations, and Ruby Big5-UAO mapping
  source notices. Preserve required upstream credits. The
  [pinned-font attribution audit](architecture/pinned-font-attribution-audit.md)
  records the five default binaries, their notice requirements, and the
  remaining public-package questions.
- [ ] **Editable `.mb5` portability:** resolve the `RUNTIME_MISMATCH` block for
  supported moves between Linux, Windows, and macOS and across supported
  Electron/Chromium upgrades, even when the exact fonts already match. Define
  and test which runtimes can reopen projects without changing their saved Big5
  bytes, mapping, or rendering settings. Keep explicit recovery for unsupported
  runtimes or unavailable or mismatched resources; do not simply bypass the check.
  See the [portability follow-up](architecture/project-spec.md#p6-editable-project-portability-follow-up-screen-constraints-early-in-p5).
- [ ] Prepare a new acknowledgements presentation/artwork preserving required
  upstream credits, copyright/licence notices, and third-party font/artwork
  attribution; verify rights for new or reused assets.
- [ ] Obtain the final public repository URL from the user and prepare release-facing
  link metadata (including Source Code menu, README, package/build metadata, and
  acknowledgements). Keep genuine upstream credit links distinct. Preparation is
  not repository creation, publication, or visibility change.
- [ ] Document published support limits and distinguish PNG-first support from
  unverified BBS behavior.
- [ ] **Bundled fonts:** package the exact pinned fonts for the 65-glyph profile:
  AR PL UMing, Noto Serif CJK TC Regular, DejaVu Sans, DejaVu Sans Mono, and LXGW
  WenKai Mono TC Light. After the [exact-file rights and attribution review](architecture/project-spec.md#p6-exact-file-licensing-and-redistribution-review-screen-constraints-early-in-p5),
  include the required notices. Verify that packaged apps on Linux, Windows, and
  macOS load the bundled files by hash on a clean install, with no system font
  installation or private checkout resources.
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
