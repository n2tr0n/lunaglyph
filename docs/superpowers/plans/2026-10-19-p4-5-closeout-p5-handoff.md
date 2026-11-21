# P4.5 closed — P5 refinement fresh-session handoff

Date: 2026-10-19. P4.5 is closed against the agreed usable-performance scope.
Implementation, approved local performance gates, correctness matrix and
independent review are complete. The user reports Windows is “pretty speedy,”
confirms this covers both typing/F-key typing and selection Move, and clarifies
it is “fast enough to use for now.” Further optimization is deferred to P5,
already recorded in `docs/final-polish.md`.
The user explicitly requested “fully close out 4.5” and will manage branch closure
before moving to P5. Broader measurement work listed below is deferred by this
closeout, not represented as completed.

This is not a claim of comprehensive native performance measurement, Moebius
parity, cross-platform readiness, or P6 platform/distribution readiness. No product implementation,
packaging, publication, or repository/visibility change is authorized by this
closeout. The user manages Git in VS Code.

## P4.5 evidence and accepted scope

- Approved local gates and the full automated matrix passed historically (not
  rerun for this documentation closeout). Public core: 924 pass, one optional
  skip. Configured core: 925/925. All nine Electron and both workflow groups
  exited 0. Focused history suite: 97/97. Independent Sol review found no
  blocking issues.
- Paired commit medians improved about 66%; full-session medians about 31–33%.
  Synthetic history retained heap was about 67% lower. The approved 90% dirty-
  cache gate had passed earlier. Renderer and Move-preview planning/rendering
  were unchanged.
- Closeout verification freshly checked all 241 final manifest entries against
  `.superpowers/sdd/2026-10-18-p4-5-single-history/final-identities.json` and
  verified the recorded log hashes: public-core
  `b775f0515fdd0d9b2815022ceafe4adfdf921eb3074a5c01bb66834e1c4b34b5`, final
  matrix `6cb7380366fe2c4a7c00a668aa3494a2901df994315aaa139fc47db8dac2cdc6`.
  These checks freshly validate existing evidence; they are not a test rerun.
- User-reported native Windows usability feedback is scoped acceptance, not
  automated evidence. Launch mode/build/resource identities were not independently
  attested. The results do not prove Moebius parity.

## Explicit deferrals and limitations

Broader native matched/cold workload profiling, input-to-visible/frame timing,
full-application memory profiling and further optimization are deferred; they
were not measured as a comprehensive baseline. Further optimization is a P5
backlog item, not approved work in this handoff. The local comparator does not
automatically enforce the source/full-manifest identity; current evidence was
independently checked, and this guard should be hardened before evidence reuse.
No claims extend to Windows/macOS release validation, packaging, or BBS/export.

## P5 product refinement and polish; P6 readiness handoff

The agreed [P5.1 UI refinement workflow](2026-10-19-p5-1-ui-refinement-workflow.md)
defines a user-guided process, not approval of individual UI changes. Begin
P5.1.A with a read-only visible-control/bank inventory, ask which bank the user
wants first, and review that slice's design before edits. Conduct P5.1.B as a
separate read-only original Moebius menu/shortcut comparison; it need not block
the first A slice.

P5 is product refinement and polish. The current release sequence is
P5 refinement → P6 platform and distribution readiness → P7 collaboration → P8 solo
browser drawer → separate public release only if the user explicitly decides it is
ready. Completion of P8 does not itself authorize publication. The current correction
is recorded in the [project specification](../../architecture/project-spec.md), [P5 backlog](../../final-polish.md),
and [P6 readiness checklist](../../platform-readiness.md).

P6 readiness priorities are recorded in the project specification and checklist;
screen rights and portability constraints early during P5, before committing to
font or storage features:

- Linux/Windows/macOS packaging, rendering/font validation and artist testing.
- Exact-file provenance, licensing, redistribution and notices for mappings,
  fonts and derived/extracted/converted assets before distribution.
- Design and test editable-project portability across computers and runtime
  upgrades, including missing/different resources and restoration behavior.
- Prepare new release acknowledgements preserving required credits/notices.
  The final public repository URL must come from the user; this repository is
  intended as the private maintenance repository, not the public release target.
- Publish accurate PNG-first limits; do not imply unverified BBS compatibility.

IME remains optional future work. Faithful BBS ANSI/export remains separate.
Prioritize the P5 backlog with the user; substantial new features such as MCP,
hybrid character mode, and ANSI serialization need separate design and are not
automatic prerequisites for each UI fix. Settle the final project name at the end
of P5. P6 rights, platform, and portability requirements remain necessary before any
permitted distribution. Relevant checks must be revisited for content changed by
P7/P8; earlier evidence is not assumed to cover it. Existing acknowledgements and
public-repository intentions are preparation tasks, not actual publication. P4.5
remains CLOSED. The next action is to select a prioritized bounded P5 refinement
slice after early rights/portability screening, then review its design before product
implementation. No implementation, packaging, or publication is authorized by this
handoff. It does not decide P5/P6 architecture or implementation details.

## Git, evidence and resources

At the closeout's read-only check: branch `P4.5`, tracking `origin/P4.5`, HEAD
`49a8bdd` (“consolidate editor history and reuse owned snapshots”); previous
entries `dcc73aa`, `8b474b2`, `ef42215`. Existing unstaged documentation includes
`docs/final-polish.md` and P4.5 evidence/planning notes; preserve it. Do not assume
branch closure, merge, or commits occurred. Leave changes unstaged; user manages
Git. No stage/commit/push or branch changes.

Local execution evidence is under
`.superpowers/sdd/2026-10-18-p4-5-single-history/` (ignored; not in clones).
The execution ledger records mapping hash
`c7ae48e752cb94d9592397139e4625117ae89bee18c9aeae2c8c34b90e2c61d6`, font hash
`fe952e55617275142d9cefd4d79eade4df446517b0478b2567d9bc7df49f70e2`, 10×20
geometry, and mandatory authentic config. Preserve those identities and the
established authenticated Xvfb wrapper for any relevant automated checks; local
resources are ignored and must not be reacquired merely for this handoff.

## Essential reading and next action

Recheck Git status, branch and log. Then review the P5/P6 sections of
`docs/architecture/project-spec.md`, `docs/architecture/big5-design.md`, and the
[accepted P4 handoff](2026-10-17-p4-accepted-p5-handoff.md). Also read the
[PNG-first handoff](2026-10-04-png-first-handoff.md), completed
`docs/architecture/test-corpus.md` and `docs/architecture/converter-research.md`; consult
`docs/architecture/aac-data-research.md` for font/mapping provenance and rights.
Use existing local evidence/research; do not repeat completed intake.

**Next action:** begin P5.1.A with the read-only visible-control/bank inventory,
then ask the user which bank to address first and review the selected slice design.
Perform P5.1.B as a separate read-only original Moebius menu/shortcut comparison;
it need not block the first A slice. Follow the linked workflow and read the P5
backlog and P6 readiness checklist. Do not treat this handoff as authorization for
product implementation, packaging, publication, or repository visibility changes.
