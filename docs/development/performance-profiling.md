# Big5 renderer performance profiling (development only)

The opt-in launcher runs the existing production main process with detached DevTools. It uses a fresh temporary Electron user-data directory; it never reads, copies, or changes your normal preferences. The temporary directory is left in place for inspection/cleanup (under Windows `%TEMP%`, named `moeb5-profile-*`). It does not collect artwork or profiles automatically. Fresh F-bank preferences mean choosing Blocks page 1 / F1 for each run; preferences are not shared with ordinary startup. Do not use your only copy of important artwork for a diagnostic run.

From the repository root in Windows PowerShell, launch the existing corpus-backed configuration:

```powershell
$env:MOEB5_LOCAL_CONFIG = (Resolve-Path '.local-corpus/windows/config.json').Path
npm.cmd run profile:big5
```

Quit any existing app instance before the diagnostic launch. DevTools opens in a separate window for each artwork window. Select its **Performance** tab (possibly under **»**), choose CPU **No throttling**, and turn **Screenshots off**. Keep the artwork window at the same size for comparison; do not reload while recording. For a control run, quit the capture app first, then run `npm.cmd start`. This returns to ordinary preferences/startup. The profiling launcher changes neither GPU setup nor app runtime flags.

## First Windows capture

Use a new 80×23 document, **View → Actual Size**, and **Select / Text** tool. Keep Blocks bank page 1 selected and the character chooser closed. First try one ordinary letter, F1, and a small selection Move without recording; note whether the isolated launch reproduces the normal-launch sluggishness. If it does not, report that difference rather than treating the launch as equivalent.

Make two separate, short warm recordings. For each, click **Record** in Performance, return focus to the artwork, perform the steps, then return to DevTools and click **Stop**. Wait for queued edits to finish before stopping.

1. **Typing:** click the first row, type `abcdefghijkl` as individual keystrokes (not Paste), then press F1 twelve times on the next row. Use a comfortable repeatable pace, not held-key repeat. Note any backlog after releasing keys. Save the recording as `windows-typing-before.json` using Performance's Save profile/download control.
2. **Move:** prepare visible text in the top-left region, then select a **20-column × 5-row physical-cell rectangle** containing it. Start recording, click **Move block**, position the floating preview from left to right over roughly 16 cell positions within the canvas, and place it with Enter. Save as `windows-move-before.json`. Note whether entering Move, preview tracking, or placement is slow. If your selection dimensions differ, record the actual dimensions instead of silently comparing unlike cases.

This first capture is deliberately warmed, not a cold-start benchmark: do not label the first recorded operation as cold after the preparatory actions. A future complete baseline will distinguish separate fresh-launch first-operation runs from repeated warm runs. The user has reported sluggish ordinary typing, F1 typing and Move on a native blank document, with typing and F1 feeling similar; no optimization is claimed.

Before comparisons, note version and Git `HEAD` (`git rev-parse HEAD`), CPU/RAM, Windows version, display scale, artwork-window size, zoom, selected F1 character/bytes, and the configuration/resource hashes. In the DevTools Console, `process.versions` reports Electron/Chromium versions. To check the selected document's resource identity without dumping paths, artwork or preferences, run:

```js
require('../big5/controller').ready.then(ui => {
    const s = ui.session.snapshot();
    return {columns:s.state.columns, rows:s.state.rows, profileHash:s.state.profileHash, rendering:s.state.rendering};
})
```

Do not dump the config or preferences. A performance trace may contain file paths and artwork even with screenshots off: keep it local and outside Git; share privately only if desired. If upload is unavailable, select the active typing/Move portion of each recording and provide Performance **Bottom-up**'s top five entries (function, self time, total time) plus the selected time range. Keep subjective sluggishness separate from measured timings. CPU traces and frame events are not proof of input-to-visible latency or native compositor presentation; DevTools adds measurement overhead. CPU/memory and native latency baselines remain separate work, not established by this first capture.

Linux exploratory command timings of roughly 53–60 ms for typing and 43–48 ms for Move positions are command completion times, not native interaction latency or budgets. This guide does not claim Windows verification. See the [P4.5 milestone plan](../superpowers/plans/2026-10-17-p4-5-performance-plan.md) for scope and acceptance gates.

## Launcher regression check (Linux)

With the established local resources and isolated Xvfb tooling:

```sh
timeout --kill-after=5s 120s bash scripts/headless-run.sh node test/electron/profile-big5-process-tests.js
```

This tests real DevTools opening, isolated preferences, configuration precedence,
unchanged software runtime and ordinary startup. It is not a performance benchmark
or a native Windows check.
