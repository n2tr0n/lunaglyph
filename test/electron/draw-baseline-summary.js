"use strict";
// Node-only reducer for local artifacts produced by draw-baseline.js.
const assert = require("node:assert/strict"), path = require("node:path"), fs = require("node:fs");
const dir = process.argv[2];
assert.ok(dir, "Usage: node test/electron/draw-baseline-summary.js ARTIFACT_DIR");
const read = name => JSON.parse(fs.readFileSync(path.join(dir, name), "utf8"));
const {fixtures} = read("timings.json");
const sum = values => values.reduce((a, b) => a + b, 0);
function stats(values) {
    values = values.filter(Number.isFinite).sort((a, b) => a - b);
    if (!values.length) return "-";
    const percentile = p => values[Math.ceil(p * values.length) - 1].toFixed(2);
    return `${percentile(.5)}/${percentile(.9)} (n=${values.length})`;
}
function timeline(events, gesture) {
    const prefix = `draw-baseline:${gesture.id}:`;
    const mark = suffix => {
        const hit = events.filter(e => e.name === `${prefix}${suffix}`);
        assert.equal(hit.length, 1, `${prefix}${suffix}: missing or duplicate marker`);
        return hit[0];
    };
    const start = mark("start"), stop = mark("stop");
    const local = events.filter(e => e.pid === start.pid && e.ts >= start.ts && e.ts < stop.ts);
    const work = name => local.filter(e => e.ph === "X" && e.name === name);
    const paint = work("Paint").filter(e => e.tid === start.tid);
    const last = gesture.batches.findLastIndex(b => b.installed !== undefined);
    const install = mark(`install-${last}`);
    const next = paint.find(e => e.ts >= install.ts);
    const finalInstallToPaint = next ? (next.ts - install.ts) / 1000 : undefined;
    const end = gesture.batches.at(-1), lastBatch = gesture.batches[last];
    return {paintCount: paint.length, paintMs: sum(paint.map(e => e.dur)) / 1000,
        layoutMs: sum(work("Layout").filter(e => e.tid === start.tid).map(e => e.dur)) / 1000,
        rendererRasterCount: work("RasterTask").length,
        rendererRasterWorkerMs: sum(work("RasterTask").map(e => e.dur)) / 1000,
        finalInstallToPaint,
        paintAfterHistoryEnd: next ? Number(finalInstallToPaint >= end.done - lastBatch.installed) : undefined};
}
assert.equal(fixtures.length, 1, "Expected the requested fixture to complete");
for (const {id, identity, gestures} of fixtures) {
    console.log(`\n${id} ${identity.columns}×${identity.rows}, blink=${identity.hasBlink}; ms p50/p90 (nearest rank)`);
    const events = read(`${id}-trace.json`).traceEvents.sort((a, b) => a.ts - b.ts);
    for (const kind of ["click", "paced", "unpaced"]) {
        const warm = gestures.filter(g => g.kind === kind && !g.trace && g.index >= 0);
        const traced = gestures.filter(g => g.kind === kind && g.trace);
        assert.equal(warm.length, 6); assert.equal(traced.length, 3);
        const batches = warm.flatMap(g => g.batches);
        const changed = batches.filter(b => b.installed !== undefined);
        const tracedChanged = traced.flatMap(g => g.batches).filter(b => b.installed !== undefined);
        assert.ok(changed.length && tracedChanged.length);
        assert.ok(changed.every(b => ["plan", "render", "publish", "notify", "panel", "install"].every(k => Number.isFinite(b[k]))));
        const downs = warm.map(g => g.events.find(e => e.type === "pointerdown"));
        const moves = warm.flatMap(g => g.events.filter(e => e.type.endsWith("move")));
        const up = g => g.events.find(e => e.type === "pointerup").capture;
        const installs = g => g.batches.filter(b => b.installed !== undefined);
        const moveToSubmit = warm.flatMap(g => g.events.flatMap((e, i) => {
            if (!e.type.endsWith("move")) return [];
            const matches = g.batches.filter(b => b.type === "extendFreehand" && b.targets === 1 &&
                b.submitted >= e.capture && b.submitted < (g.events[i + 1]?.capture ?? Infinity));
            return matches.map(b => b.submitted - e.capture);
        }));
        const metrics = {
            "down timestamp → capture": downs.map(e => e.capture - e.timestamp),
            "move timestamp → capture": moves.map(e => e.capture - e.timestamp),
            "held pointermove observed per trial": warm.map(g => g.events.filter(e => e.type === "pointermove").length),
            "held mousemove observed per trial": warm.map(g => g.events.filter(e => e.type === "mousemove").length),
            "down capture → command submit": warm.map((g, i) => g.batches[0].submitted - downs[i].capture),
            "move capture → single-target submit (same event interval)": moveToSubmit,
            "command submit → dispatch return": changed.map(b => b.returned - b.submitted),
            "command submit → execute": changed.map(b => b.started - b.submitted),
            "plan": changed.map(b => b.plan),
            "app render": changed.map(b => b.render),
            "publication incl. install": changed.map(b => b.publish),
            "publication outside notify": changed.map(b => b.publish - b.notify),
            "stroke snapshot (nested in publication)": changed.map(b => b.strokeSnapshot),
            "panel update (nested in publication)": changed.map(b => b.panel),
            "artwork + navigator install": changed.map(b => b.install),
            "history finish incl. publication": batches.filter(b => b.type === "endFreehand").map(b => b.done - b.started),
            "down capture → first install": warm.map((g, i) => g.batches.find(b => b.installed !== undefined).installed - downs[i].capture),
            "up capture → history/end done": warm.map(g => g.batches.at(-1).done - up(g)),
            "down capture → final install": warm.map((g, i) => installs(g).at(-1).installed - downs[i].capture),
            "completed artwork installs per trial": warm.map(g => installs(g).length),
            "artwork installs after up per trial": warm.map(g => installs(g).filter(b => b.installed > up(g)).length),
            "total plan + render per trial": warm.map(g => sum(installs(g).map(b => b.plan + b.render))),
            "app render in traced trials": tracedChanged.map(b => b.render)
        };
        const paints = traced.map(g => timeline(events, g));
        console.log(kind);
        for (const [label, values] of Object.entries(metrics)) console.log(`  ${label}: ${stats(values)}`);
        for (const label of Object.keys(paints[0])) console.log(`  trace ${label}: ${stats(paints.map(p => p[label]))}`);
        if (warm[0].bankGlyphRequests !== undefined) {
            for (const [name, timeKey, count] of [
                ["Character bank refresh", "bankUpdate", b => Number(!!b.bankObservation)],
                ["Panel input-state feedback to controller", "panelInputRefresh", b => b.inputRefreshCalls],
                ["Half Block availability", "halfBlockProbe", b => b.halfBlockCalls],
                ...["barUpdate", "toolboxUpdate", "paletteUpdate"].map(key => [key, key, b => b.panelViews?.[key]?.calls])
            ]) {
                assert.ok(batches.every(b => Number.isFinite(b[timeKey]) && count(b) > 0), `Missing panel detail for ${name}`);
                const repeated = b => b.panelViews?.[timeKey]?.repeatedInputs;
                console.log(`  panel detail ${name}: changed-batch ms ${stats(changed.map(b => b[timeKey]))}; calls ${stats(changed.map(count))}; repeated inputs ${stats(changed.map(repeated))}`);
            }
            const observations = batches.map(b => b.bankObservation);
            assert.ok(observations.every(b => !b.chooserOpen && b.sameKeys), "Expected a closed chooser and unchanged slot keys");
            console.log(`  panel detail bank: ${observations.filter(b => b.sameContextAsPriorMeasuredUpdate).length}/${observations.length} repeat measured context; slots replaced per update ${stats(observations.map(b => b.replaced))}`);
            console.log(`  panel detail bank glyph requests per gesture ${stats(warm.map(g => g.bankGlyphRequests))}; synchronous call prefix ms ${stats(warm.map(g => g.bankGlyphCallMs))} (excludes yielded pixel work)`);
            console.log(`  panel detail end-batch bank ms ${stats(batches.filter(b => b.type === "endFreehand").map(b => b.bankUpdate))}`);
            for (const [name, key, calls] of [
                ["input full snapshots", "panelInputSnapshot", "panelInputSnapshotCalls"],
                ["snapshot dirty checks", "panelInputDirty", "panelInputDirtyCalls"],
                ["hash inside dirty checks", "panelInputHash"]
            ]) console.log(`  panel detail ${name}: changed-batch ms ${stats(changed.map(b => b[key] ?? 0))}${calls ? `; calls ${stats(changed.map(b => b[calls] ?? 0))}` : ""}`);
            console.log(`  panel detail dirty checks using the very same snapshot object again: ${stats(changed.map(b => b.panelInputSameCandidate ?? 0))}`);
        }
    }
}
