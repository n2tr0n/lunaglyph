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
