# Expanded Glyph Default Implementation Plan

> **For agentic workers:** Keep the approved switch scoped to startup selection, resource registration and verification. Leave all work unstaged.

**Goal:** Promote the desktop-accepted expanded trial to normal Linux development launch.

**Architecture:** Use a new tracked launch config with the existing HK policy. Register both earlier policies directly; leave their files and saved identities unchanged.

**Spec:** Approved chat design and [expanded trial evidence](2026-11-22-uming-hk-opt-in-expansion.md#execution-evidence).

- [ ] Update production-startup expectations for the new config path, policy, and 19,726 available glyphs, including New. Verify RED against the old startup route.
- [ ] Add `expanded-glyph-default-config.json` and `defined-glyph-resource-config.json` next to the existing 65-glyph config. Give the expanded root direct paths to the two earlier policies and all previously known legacy resources. Reuse existing Linux font paths and override precedence. Change only the production default pointer.
- [ ] Verify startup and the config bridge. Reuse the opt-in evidence for unchanged glyph behavior; run the exact reopen harness with the new default registry, including actual supplement glyphs from all three policies.
- [ ] Update active launch documentation and record verified results, desktop visual acceptance of the opt-in, and remaining PTT, distribution, and `.ans` save limits. Do not stage or commit.

## Execution notes

- RED: `normal-default-0` selected `ptt-digits-default-config.json` before
  the change (`/tmp/opencode/expanded-default-red.log`).
- Ruling: verify plain launch and New in separate scenarios without
  extending the harness deadline. An isolated trace showed the first
  expanded-config window ready at 7.8 s and the second window's shell
  ready at 8.3 s, but two sequential full resource admissions exceeded
  the existing 15 s process limit (`/tmp/opencode/expanded-timing.log`).
  The separate New scenario starts with the lightweight explicit override,
  removes it, and checks the actual production New window. It does not
  measure two consecutive expanded admissions in one process.
- Final focused sequence exited 0: 14 production startup cases, config
  bridge checks, and exact reopen under the tracked expanded root for
  65-only, 396-only, and HK policies, including supplement pixels and
  PNG parity. Logs: `/tmp/opencode/expanded-default-{startup-final,config,reopen}.log`.
- The earlier HK aggregate timed out during the authentic workflow after
  launching the switch tests on a separate Xvfb in parallel; the cause of
  that aggregate timeout is unconfirmed. Its 1,415 configured core tests
  passed, but it did not reach the HK bank matrix. This is not a clean
  aggregate result. Startup lag and resize are separate P5 backlog items.
