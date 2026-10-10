# Agent Efficiency Pilot

## Status and protocol

This is a lightweight experimental plan and tracking ledger, not a results
report. The approved project-local policy is documented in AGENTS.md; comparison is proposed
for six upcoming tasks. Task choice and enrollment are pending human agreement.
No trial runs or measured savings exist yet. This documentation rollout is not
a baseline task.

Compare three pairs: documentation/test hardening, isolated settled
implementation, and bounded integration/debugging. Assign A/B within each pair
before work, recording a random choice. Balance task complexity, acceptance
criteria, and configuration/resource requirements. Do not implement a task
twice. A uses recorded pre-pilot efficiency practices; B uses the new efficiencies.
Neither arm may ignore new permanent safeguards. Both retain authorization,
no-Git-write rules, project invariants, independent final quality review, and
the same final gates.

At enrollment, record the concrete A/B differences and obtain approval for any
efficiency-only exception needed by arm A; baseline assignment is not itself an
override of AGENTS.md. Declare the primary consumption measure before execution,
keeping token channels separate where overlap/accounting is unresolved.

| Pair | Arm | Task | Session IDs | Status |
|---|---|---|---|---|
| Docs/test hardening | Pending random assignment | Pending human agreement | Pending | Not enrolled |
| Docs/test hardening | Pending random assignment | Pending human agreement | Pending | Not enrolled |
| Isolated settled implementation | Pending random assignment | Pending human agreement | Pending | Not enrolled |
| Isolated settled implementation | Pending random assignment | Pending human agreement | Pending | Not enrolled |
| Bounded integration/debugging | Pending random assignment | Pending human agreement | Pending | Not enrolled |
| Bounded integration/debugging | Pending random assignment | Pending human agreement | Pending | Not enrolled |

## Per-task record

For every attempted task, including failed or canceled attempts, record:

- Assignment, task/phase, complexity and acceptance/configuration/resource
  requirements; session IDs and source/test/config/resource hashes where useful.
- Model and requested versus recorded effective variant/effort.
- Raw input, cache-read, cache-write, output, and reasoning tokens separately.
  Count parent and child unique session IDs once; include compaction/retry/repair
  usage when records expose it. Avoid double counting. Unknown remains unknown;
  output/reasoning overlap is not assumed. Without pricing, report no dollars.
  Record root-assistant-visible versus session-total discrepancies; do not invent
  reconciliation.
- First-pass independent reviewer findings by severity, missing tests, repair
  rounds, and human interventions. Distinguish planned/necessary acceptance
  from rescue intervention. Record active and wall time when known.
- Verified and human-accepted scope, evidence, remaining gaps, and outcome
  (verified/accepted, failed, or canceled). Do not drop failed/canceled work.

Task and phase assignment is mixed and approximate; counts are not causal
per-file estimates. Compare per verified completed task, including failed
attempts and full effort. Keep full logs in the existing ignored
`.superpowers/sdd` workspace only when locally available/ignored; do not create
a new global log directory. Tracked records contain no raw transcripts, artwork,
or credentials. IDs and hashes are permitted. Reviewer should be arm-blind where
feasible; apply identical final gates to both arms.

## Review and decision

Reject an efficiency change if it introduces a new Critical/Important defect,
weakens checks, or increases rescue burden. Six tasks are not statistical proof.
Stop if harm occurs or usable comparable tasks are unavailable. Expand only with
user approval when results are ambiguous. Keep a change only with lower measured
consumption per comparably verified outcome and no worse quality or intervention;
mixed or unavailable measurements are inconclusive, not savings.
Keep/adjust/reject decision: pending.

## P2d prototype checkpoint — historical

Build execution followed separate user-approved design, implementation plan and
mixed Luna/Sol approach. See the
[prototype handoff](2026-10-10-p2d-character-banks-prototype-handoff.md) for verified
scope, resources, exact log references and pending work. This is ongoing implementation,
not enrollment in a randomized arm, final P2d acceptance or a savings result.

Fresh prototype checks: public 659 total / 658 pass / one existing labelled local
skip; configured 659/659, no skips/failures; full-profile view/renderer, diagnostic,
original corpus 31/28/3 and preservation checks pass. Scoped independent correction
review reports no Important prototype blockers; minor follow-ups are explicit.
At that checkpoint early human feedback had not yet been supplied. The user
subsequently tried the prototype, authorized the six drawing categories and
continued Build execution; that feedback is not final desktop acceptance.

Requested models/variants: `openai/gpt-6-luna#low` for documentation and the final
fixture-parent adjustment; `openai/gpt-6-luna#medium` for settled profile/config/view
work; `openai/gpt-6.1-sol#medium` for independent scoped reviews. Coordinator is Sol,
with effective effort not exposed. No worker helpers or global configuration changes.
Local `review-history.md` records the five unique child session IDs, resumes and
first-pass findings. All failed/repaired invocations and 38 UI/atomic attempt logs
are retained locally, plus later final logs; do not omit them from consumption.

**Accounting gate:** implementation raw-input, cache-read, cache-write, output,
reasoning, combined total, cost and elapsed/active time are not collected yet.
Collect once alongside final Task 6 verification, including parent/unique children
and all exposed retry/repair/compaction usage. Unavailable data remains unknown,
with no assumed category overlap. Keep the separate planning record below intact.

## Prospective P2d planning record (not a pilot trial)

P2d design, repertoire research and implementation planning, including the
initial IME discussion and user-directed scope corrections. Not enrolled in a
randomized six-task A/B arm. The design/profile direction were approved; the
implementation plan was awaiting separate review/execution choice when this
record was written. Subsequent user approval and Build execution authorization
superseded that historical status. This planning phase is separate from any
implementation-task record; no savings or A/B result is claimed.

- Model: OpenAI GPT-6.1 Sol; effective effort/variant unknown. No subagents,
  implementers or independent reviewers dispatched; self-review was inline.
- Once-only usage collection failed parsing returned JSON at
  `2026-10-10T16:06:12.593Z`; no retry or tracking agent was used.
- Consumption remains unknown: raw/exposed input, cache-read, cache-write,
  output, reasoning, combined total, current response/final-report tail,
  provider retry/compaction breakdown, root/session-total discrepancy, session
  ID, active/wall time and monetary cost. No overlap assumptions or fabricated
  reconciliation. Subagent contribution: 0; none dispatched.
- Attempts/repairs retained: one research launcher flag failure corrected from
  Python `-e` to `-c`, three rejected external-document patches with no partial
  writes, corrected file-path lookups, and the once-only accounting parse failure.
  Consumption for these attempts remains unknown.
- Read-only research verification: strict four-candidate enumeration/coverage
  comparison exited 0 after repair; 393/393 UAO corpus identities, 76/76 subset
  identities, 19,782/19,782 AAC pair agreement and 741 uncovered entries.
  Upstream source/runtime equality and source/license fingerprint probe exited 0;
  five inspected local resource hashes remained unchanged.
- No product RED/GREEN, Electron rasterization, desktop or BBS acceptance was
  performed/claimed in the planning phase. Existing P2c human acceptance is
  carried evidence, not a new observation. The future P4 custom character
  palettes/favourite banks earmark is not custom ANSI colours or P2d implementation.

## Resumed P2d implementation — final verification record

The provider interruption did not complete or undo category/input/persistence
work. Execution resumed on the existing unstaged feature checkout. The user had
approved early category feedback; no prototype/profile acquisition work was
repeated. The authoritative [acceptance handoff](2026-10-10-p2d-character-banks-acceptance-handoff.md)
distinguishes implementation, automation and pending human Linux acceptance.

- Category refinement: `openai/gpt-6-luna#medium`,
  `ses_ed9314cfbffe96FS2kQDRl0KHf`, including one same-session hook clarification.
- Input, persistence, integration and repairs: coordinator Sol, effective effort
  unknown. No global model/configuration changes.
- Independent whole-feature review: `openai/gpt-6.1-sol#medium`,
  `ses_ed92712acffen8XXLyfpWuHaR6`; no helpers. One Important queued-navigation
  retirement/Close defect, no Critical/Minor. Corrected inline with gated pure
  and production immediate-Close RED/GREEN, retaining ownership validation.
- Seven unique child sessions total across original and resumed work; same-session
  resumes count once. Full local review history retains earlier findings/repairs.
- Final public verification: 686 tests, 685 pass, one existing optional-local skip;
  configured aggregate: 686/686 core tests and all legacy/native/authentic stages,
  exit 0 within the unchanged 240-second bound. Full logs/config/source/resource
  identities are in the acceptance handoff and ignored evidence directory.
- Failures/repairs retained: initial encoded-gate test cancellation, queued IME
  feedback test barrier, insufficient immediate-Close scheduling/identity probes,
  reviewed preference-loss fix, and two full-regression failures (prior authorized
  initial-Open edit, composition refocus). Corrected without changing accepted
  resources, weakening assertions, raising timeouts or discarding old evidence.
- Human interventions: requested categories and ordinary prototype feedback;
  provider failure/restart direction. Final desktop acceptance is planned, not
  claimed from headless runs. No randomized A/B enrollment or savings claim.

Once-only implementation usage collection remains the last accounting action
alongside final focused verification. Keep the historical planning failure above
separate. Final categories are recorded below when collected; unknown stays unknown.

### Once-only implementation collection result

Collected `2026-10-10T17:39:39.518007+00:00` using the documented OpenCode V2
read-only session/message API through the authenticated CLI, in one batch.
Root: `ses_ed9947233ffeGEenb07zs4glZr`. Seven child IDs are retained in local
`review-history.md`; no duplicates for resumes. All seven child message-category
sums reconcile with their exposed session fields. Root message pagination failed:
`Unterminated string starting at: line 1 column 260838 (char 260837)`.
No second collection or retry was made. Consequently the root's implementation
phase cannot be isolated from the earlier planning phase; do not label its entire
session or a parent-plus-child sum as an implementation-task total.

| Exposed category | Seven unique child sessions | Root entire-session reference, includes planning | Complete implementation task |
|---|---:|---:|---|
| Input field | 742,268 | 1,472,671 | unknown |
| Cache-read | 19,424,256 | 47,308,288 | unknown |
| Cache-write | 0 | 0 | unknown |
| Output | 99,453 | 107,664 | unknown |
| Reasoning | 46,687 | 51,649 | unknown |
| Combined total | not computed; no overlap assumption | not computed | unknown |

The input field is exposed provider accounting, not a proven raw/uncached billing
definition. Zero exposed cache-write is not proof that no provider cache writes
occurred. Child projected messages expose no compaction/retry/error records, but
failed tools/repairs remain included in the child session/message totals; hidden
provider retry consumption is unknown. Root compaction/retry breakdown and
root-versus-phase reconciliation remain unknown after the parse failure. Final
response/report tail, active time, task wall time and dollar cost remain unknown.
Root model at collection exposes `gpt-6.1-sol#medium`; earlier coordinator effective
effort and per-attempt model breakdown are not retroactively inferred from it.

Full local record `implementation-usage.json` SHA-256:
`7efce398017cdecdeac8a2674d032edc813db5145082e6aac83f9cc546a73bd0`.
The collection log and per-session records remain ignored; no raw prompts,
artwork or credentials were added to tracked documentation. A later local corpus
summary used the wrong `outcome` key, was corrected to its actual `status` field,
and confirmed 31/28/3; this post-collection bookkeeping belongs to the unknown tail.
Planning's failed once-only collection remains separate and unchanged. No savings,
total-dollar estimate or randomized-pilot result is claimed.

Final focused native/process/diagnostic/original-corpus invocations all exited 0;
the original 31 outcomes/28 supported renders/three exclusions remain unchanged.
All ten final verification records reconcile identical tested source/test/config
and all 789 resource identities. Human Linux acceptance remains pending.
