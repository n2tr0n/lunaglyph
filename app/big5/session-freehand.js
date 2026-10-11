"use strict";
const {isDeepStrictEqual} = require("node:util");
const {fail} = require("./util");
const {planFreehandBatch} = require("./stroke-edit");

// Admission is synchronous; artwork and history mutate only inside the session queue.
function createFreehandCoordinator({getHistory, getProfile, getRenderer, getEpoch, publish, feedback}) {
    let admission = null, active = null, lastId = 0, ended = null;
    const same = (a, b) => a && b && a.strokeId === b.strokeId && a.documentEpoch === b.documentEpoch && a.profileHash === b.profileHash;
    function checkToken(command) {
        if (command.documentEpoch !== getEpoch() || command.profileHash !== getProfile()?.fingerprint) fail("STALE_INPUT", "Freehand belongs to different document resources");
    }
    function checkTargets(command, brush) {
        const {columns, rows} = getHistory().snapshot().state;
        const targets = command.type === "beginFreehand" ? [command.origin] : command.targets;
        for (const {x, y} of targets) if (x < -1 || (x === -1 && brush.bytes.length !== 2) || x >= columns || y >= rows || (x - brush.origin.x) % brush.bytes.length !== 0) fail("INVALID_COMMAND", "Target outside anchored stroke grid");
    }
    function admit(command) {
        checkToken(command);
        if (command.type === "beginFreehand") {
            if (admission || active || command.strokeId <= lastId) fail("INVALID_STROKE", "A stroke is active or its identity was reused");
            if (!getProfile().lookup(command.bytes)) fail("UNSUPPORTED_CHARACTER", "Character is outside selected profile");
            if (!getRenderer().glyphStatus?.(command.bytes).available) fail("MISSING_GLYPH", "Pinned face cannot render the brush character");
            checkTargets(command, command);
            admission = {command, open: true, visited: new Set([`${command.origin.x},${command.origin.y}`]), endQueued: false}; lastId = command.strokeId;
        } else if (command.type === "extendFreehand") {
            if (!admission?.open || !same(admission.command, command)) fail("INVALID_STROKE", "Stroke no longer accepts movement");
            checkTargets(command, admission.command);
            const targets = command.targets.filter(p => {
                const key = `${p.x},${p.y}`;
                if (admission.visited.has(key)) return false;
                admission.visited.add(key); return true;
            });
            if (!targets.length) return null;
            return Object.freeze({...command, targets: Object.freeze(targets)});
        } else {
            if (same(ended, command)) return null;
            if (!same(admission?.command, command)) fail("INVALID_STROKE", "End belongs to a different stroke");
            if (admission.endQueued) return null;
            admission.endQueued = true;
            admission.open = false;
        }
        return command;
    }
    function stopAdmission() { if (admission) admission.open = false; }
    function effectiveSnapshot() { return active?.working || getHistory().snapshot(); }
    function snapshot() { return active ? Object.freeze({strokeId: active.command.strokeId, changed: !isDeepStrictEqual(active.base.state, active.working.state), render: active.render}) : null; }
    function finish() {
        stopAdmission();
        if (active) {
            const changed = !isDeepStrictEqual(active.base.state, active.working.state);
            if (changed) getHistory().commit({snapshot: active.working, transaction: {before: active.base, after: active.working}, diagnostics: []});
            ended = active.command; active = null;
            admission = null; publish();
        } else if (admission) { ended = admission.command; admission = null; }
        return {ok: true, changed: false};
    }
    async function execute(command) {
        checkToken(command);
        if (command.type === "endFreehand") {
            if (same(active?.command, command)) return finish();
            if (same(ended, command)) return {ok: true, changed: false};
            fail("INVALID_STROKE", "End belongs to a different stroke");
        }
        if (command.type === "beginFreehand") {
            if (!same(admission?.command, command)) fail("INVALID_STROKE", "Stroke was invalidated");
            const base = getHistory().snapshot();
            active = {command, base, working: base, render: null, visited: new Set(), warned: false};
        }
        if (!same(active?.command, command)) fail("INVALID_STROKE", "Stroke was finished");
        const stroke = active;
        try {
            const targets = (command.type === "beginFreehand" ? [command.origin] : command.targets).filter(p => !stroke.visited.has(`${p.x},${p.y}`));
            if (!targets.length) return {ok: true, changed: false};
            const result = planFreehandBatch(stroke.working, {brush: {bytes: stroke.command.bytes, fg: stroke.command.fg, bg: stroke.command.bg}, targets}, getProfile());
            const render = result.transaction ? await getRenderer().render(result.snapshot.state) : stroke.render;
            for (const p of targets) stroke.visited.add(`${p.x},${p.y}`);
            stroke.working = result.snapshot; stroke.render = render;
            if (result.skipped.length && !stroke.warned) { feedback([{code: "FREEHAND_NO_FIT"}]); stroke.warned = true; }
            publish();
            return {ok: true, changed: !!result.transaction};
        } catch (error) {
            feedback([{code: "FREEHAND_FAILED"}]); finish(); throw error;
        }
    }
    return {admit, execute, finish, stopAdmission, snapshot, effectiveSnapshot,
        hasStroke: () => !!admission || !!active,
        reset() { admission = null; active = null; ended = null; lastId = 0; }};
}
module.exports = {createFreehandCoordinator};
