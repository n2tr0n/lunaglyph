---
description: Suggest a commit title and a short next-session kickoff
subagent: false
---

Return only:
1. A suggested commit title for the completed work.
2. A copyable next-session kickoff, at most 100 words.

Next task: $ARGUMENTS
If omitted, use the agreed next action; never invent approval.

Use this conversation and existing completion records. Do not create
files, delegate, run tests, revalidate evidence, or research history.
Inspect Git only if needed to avoid a misleading commit title.

The kickoff must identify /home/me/repo/moeB5ius, direct the next
session to read AGENTS.md, preserve existing work, and state the
next task and any essential approval gate. Reference an existing
execution record only when necessary.

This command replaces the usual file-based handoff; do not write one.
