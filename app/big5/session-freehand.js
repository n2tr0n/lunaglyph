"use strict";
const {isDeepStrictEqual} = require("node:util");
const {fail} = require("./util");
const {planFreehandBatch} = require("./stroke-edit");
const {planColorizeBatch} = require("./colorize-edit");
const {planBlinkBatch} = require("./blink-edit");
const {createReplaceWork, planReplaceWorkBatch} = require("./replace-work");

// Admission is synchronous; artwork and history mutate only inside the session queue.
function createFreehandCoordinator({getHistory, getProfile, getRenderer, getEpoch, publish, feedback}) {
    let admission = null, active = null, lastId = 0, ended = null;
    const family = command => {
        for (const name of ["Freehand", "Colorize", "Blink", "Replace"]) if ([`begin${name}`, `extend${name}`, `end${name}`].includes(command.type)) return name;
        fail("INVALID_COMMAND", "Unknown stroke family");
    };
    const begins = command => command.type === `begin${family(command)}`;
    const extendsStroke = command => command.type === `extend${family(command)}`;
    const same = (a, b) => a && b && family(a) === family(b) && a.strokeId === b.strokeId && a.documentEpoch === b.documentEpoch && a.profileHash === b.profileHash;
    function checkToken(command) {
        if (command.documentEpoch !== getEpoch() || command.profileHash !== getProfile()?.fingerprint) fail("STALE_INPUT", "Freehand belongs to different document resources");
    }
    function checkTargets(command, brush) {
        const {columns, rows} = getHistory().snapshot().state;
        const targets = begins(command) ? [command.origin] : command.targets;
        const width = family(brush) === "Freehand" ? brush.bytes.length : 1;
        for (const {x, y} of targets) if (x < -1 || (x === -1 && width !== 2) || x >= columns || y >= rows || (x - brush.origin.x) % width !== 0) fail("INVALID_COMMAND", "Target outside anchored stroke grid");
    }
    function admit(command) {
        checkToken(command);
        if (begins(command)) {
            if (admission || active || command.strokeId <= lastId) fail("INVALID_STROKE", "A stroke is active or its identity was reused");
            if (family(command) === "Freehand") {
                if (!getProfile().lookup(command.bytes)) fail("UNSUPPORTED_CHARACTER", "Character is outside selected profile");
                if (!getRenderer().glyphStatus?.(command.bytes).available) fail("MISSING_GLYPH", "Pinned face cannot render the brush character");
            }
            checkTargets(command, command);
            admission = {command, open: true, visited: new Set([`${command.origin.x},${command.origin.y}`]), endQueued: false}; lastId = command.strokeId;
        } else if (extendsStroke(command)) {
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
    function finish({failed = false} = {}) {
        stopAdmission();
        if (active) {
            const changed = !isDeepStrictEqual(active.base.state, active.working.state);
            if (changed) getHistory().commit({snapshot: active.working, transaction: {before: active.base, after: active.working}, diagnostics: []});
            if (family(active.command) === "Replace") {
                const diagnostics = failed ? [{code:"REPLACE_FAILED"}] : [];
                if (active.replaceSummary?.darkenedCells) diagnostics.push({code:"REPLACE_DARKENED",cells:active.replaceSummary.darkenedCells,convertedPairs:active.replaceSummary.convertedPairs});
                if (diagnostics.length) feedback(diagnostics);
            }
            ended = active.command; active = null;
            admission = null; publish();
        } else if (admission) { ended = admission.command; admission = null; }
        return {ok: true, changed: false};
    }
    async function execute(command) {
        checkToken(command);
        if (command.type === `end${family(command)}`) {
            if (same(active?.command, command)) return finish();
            if (same(ended, command)) return {ok: true, changed: false};
            fail("INVALID_STROKE", "End belongs to a different stroke");
        }
        if (begins(command)) {
            if (!same(admission?.command, command)) fail("INVALID_STROKE", "Stroke was invalidated");
            const base = getHistory().snapshot();
            active = {command, base, working: base, render: null, visited: new Set(), warned: false};
        }
        if (!same(active?.command, command)) fail("INVALID_STROKE", "Stroke was finished");
        const stroke = active;
        try {
            if (begins(command) && family(command) === "Replace") stroke.replaceWork = createReplaceWork(stroke.base, {from:command.from,to:command.to}, getProfile());
            const targets = (begins(command) ? [command.origin] : command.targets).filter(p => !stroke.visited.has(`${p.x},${p.y}`));
            if (!targets.length) return {ok: true, changed: false};
            const colorize = family(stroke.command) === "Colorize", blink = family(stroke.command) === "Blink", replace = family(stroke.command) === "Replace";
            const brush = colorize ? {paintFg: stroke.command.paintFg, paintBg: stroke.command.paintBg, fg: stroke.command.fg, bg: stroke.command.bg,
                ...(stroke.command.right ? {right: stroke.command.right} : {})} :
                blink || replace ? null : {bytes: stroke.command.bytes, ...(stroke.command.attrs ? {attrs: stroke.command.attrs} : {fg: stroke.command.fg, bg: stroke.command.bg})};
            const result = replace ? planReplaceWorkBatch(stroke.replaceWork, targets) :
                blink ? planBlinkBatch(stroke.working, {blink: stroke.command.blink, targets}, getProfile()) :
                (colorize ? planColorizeBatch : planFreehandBatch)(stroke.working, {brush, targets}, getProfile());
            const render = result.transaction ? await getRenderer().render(result.snapshot.state) : stroke.render;
            for (const p of targets) stroke.visited.add(`${p.x},${p.y}`);
            stroke.working = result.snapshot; stroke.render = render;
            if (replace) { stroke.replaceWork = result.work; stroke.replaceSummary = result.summary; }
            if (result.skipped.length && !stroke.warned) { feedback([{code: "FREEHAND_NO_FIT"}]); stroke.warned = true; }
            publish();
            return {ok: true, changed: !!result.transaction};
        } catch (error) {
            if (family(stroke.command) === "Replace") finish({failed:true});
            else { feedback([{code: `${family(stroke.command).toUpperCase()}_FAILED`}]); finish(); }
            throw error;
        }
    }
    return {admit, execute, finish, stopAdmission, snapshot, effectiveSnapshot,
        hasStroke: () => !!admission || !!active,
        reset() { admission = null; active = null; ended = null; lastId = 0; }};
}
module.exports = {createFreehandCoordinator};
