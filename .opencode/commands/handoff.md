---
description: Save a self-contained next-session handoff and display a concise kickoff
subagent: false
---

Run this command in the current session so you can use its conversational context. Do not launch or create a new session. `$ARGUMENTS` is an optional focus for the next task (for example, `Rectangle`). If absent, infer only the current agreed next action from the conversation and repository; do not invent approvals or pending decisions.

Create exactly one detailed, self-contained Markdown handoff in `docs/superpowers/plans/`, using a unique dated, topic-specific filename. Check for collisions before writing; never overwrite an existing file. The handoff is for the next session and should capture enough verified context to resume safely.

Before writing:

1. Read repository `AGENTS.md` first, then inspect the current conversation, relevant repository context, and any applicable authoritative documents needed to describe the work accurately.
2. Recheck Git status, current branch, HEAD, and recent commits using read-only Git inspection. Describe staged and unstaged changes separately. Preserve unrelated user work; do not assume work is committed, merged, or approved.
3. Respect current harness restrictions and user authorization. If edits are prohibited (for example, Plan mode), do not bypass the restriction: report that the handoff cannot be saved in this mode and ask the user to switch to an allowed mode. Never claim a file was saved unless it was.

The handoff should be concise but self-contained and cover:

- Purpose and requested/approved scope; current repository path, branch, HEAD, dirty state, and relevant staged/unstaged work.
- Explicitly accepted or completed outcomes versus pending, proposed, and approved next work. Distinguish user acceptance from automated verification; do not infer authorization.
- Decisions, constraints, unresolved questions, and the concrete next action with any gates or required approval.
- Verification date, exact commands, results, relevant configuration/resources and log paths when known, plus evidence caveats. Clearly label historical evidence; if logs or details are unavailable, say so rather than inventing them.
- Essential repository documents and local prerequisites, including relevant rights/provenance constraints. Respect project rules for platform and headless checks when applicable; do not turn scoped evidence into broader compatibility claims.

Do not include secrets, restricted assets, or copied artwork. Repository paths and relevant local resource paths may be referenced as permitted by repository policy. Do not implement the next task or make unrelated changes. Do not stage, commit, push, discard, or alter configuration.

After successfully saving, display only a short summary, the created file path, and a brief copyable kickoff prompt. Do not display the full handoff. The kickoff prompt must tell the next session to work in `/home/me/repo/moeB5ius`, read `AGENTS.md` first and then the handoff, recheck Git status, branch, and recent commits, and respect authorization. For example:

```text
In /home/me/repo/moeB5ius, read AGENTS.md first, then read <created handoff path>. Recheck git status, branch, and recent commits before acting; preserve unrelated work and follow the handoff's scope and authorization.
```

If saving fails, state that clearly; do not present an uncreated path as saved. Never print the full handoff in the response.
