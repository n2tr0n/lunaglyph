"use strict";
const {isDeepStrictEqual} = require("node:util");
const {fail} = require("./util");
const {createLineTargets, createRectangleTargets, createEllipseTargets} = require("./stroke-path");
const {planFreehandBatch} = require("./stroke-edit");
const {planColorizeBatch} = require("./colorize-edit");
const {planBlinkBatch} = require("./blink-edit");
const {planHalfBlockShape} = require("./half-block-shape-edit");
const {halfBlockAvailability} = require("./half-block-edit");
const {createReplaceWork, planReplaceWorkBatch} = require("./replace-work");

// Unlike Freehand, Lines/Rectangles/Ellipses are replaceable endpoint candidates. Only commit mutates
// history; cancellation invalidates in-flight renders synchronously at receipt.
function createLineCoordinator({getHistory, getProfile, getRenderer, getEpoch, allowBlockOverwrite, guard, inputAllowed, publish, feedback}) {
    let active = null, lastId = 0, ended = null;
    const family = command => command.type.replace(/^(begin|update|commit|cancel)/, "");
    const same = (a, b) => a && b && family(a) === family(b) && a.lineId === b.lineId && a.documentEpoch === b.documentEpoch && a.profileHash === b.profileHash;
    function token(command) {
        if (command.documentEpoch !== getEpoch() || command.profileHash !== getProfile()?.fingerprint) fail("STALE_INPUT", "Line belongs to different document resources");
    }
    function inside(point, halfBlock = false) {
        const {columns, rows} = getHistory().snapshot().state;
        if (Object.hasOwn(point, "hy") !== halfBlock || point.x >= columns || (halfBlock ? point.hy >= rows * 2 : point.y >= rows)) fail("INVALID_COMMAND", "Line endpoint outside artwork or wrong coordinate domain");
    }
    function cancel() {
        if (!active) return;
        const previous = active; ended = previous.command; active = null; previous.settle(); publish();
    }
    function admit(command) {
        token(command);
        if (command.type.startsWith("begin")) {
            guard({admission: true}); inside(command.origin, command.mode === "half-block");
            if (!inputAllowed(command)) fail("INPUT_ROUTE_DISABLED", "Line input no longer owns artwork");
            if (active || command.lineId <= lastId) fail("INVALID_LINE", "Line is active or identity was reused");
            if (command.mode === "character") {
                if (!getProfile().lookup(command.bytes)) fail("UNSUPPORTED_CHARACTER", "Character is outside selected profile");
                if (!getRenderer().glyphStatus?.(command.bytes).available) fail("MISSING_GLYPH", "Pinned face cannot render line character");
            }
            if (command.mode === "half-block" && !halfBlockAvailability(getProfile()).available) fail("BLOCK_UNAVAILABLE", "Active profile lacks half/full blocks");
            lastId = command.lineId;
            let settle;
            const completion = new Promise(resolve => { settle = resolve; });
            active = {command, endpoint: command.origin, version: 0, paintedVersion: -1, open: true, updateQueued: false,
                profile: getProfile(), renderer: getRenderer(), history: getHistory(), base: ["half-block", "replace"].includes(command.mode) ? getHistory().snapshot() : null,
                 overwrite: command.mode === "half-block" && allowBlockOverwrite(), result: null, render: null, warned: false, completion, settle};
        } else {
            if (same(ended, command) && (command.type.startsWith("cancel") || command.type.startsWith("commit"))) return null;
            if (!same(active?.command, command)) fail("INVALID_LINE", "Line no longer owns input");
            if (command.type.startsWith("cancel")) { cancel(); return null; }
            if (!active.open) return null;
            guard({admission: active.command.mode !== "half-block"});
            if (!inputAllowed(active.command)) { cancel(); fail("INPUT_ROUTE_DISABLED", "Line input no longer owns artwork"); }
            if (command.type.startsWith("update")) {
                inside(command.endpoint, active.command.mode === "half-block");
                if (isDeepStrictEqual(active.endpoint, command.endpoint)) return null;
                active.endpoint = command.endpoint; active.version++;
                if (active.updateQueued) return null;
                active.updateQueued = true;
            } else active.open = false;
        }
        return command;
    }
    function valid(line) {
        if (active !== line || line.history !== getHistory() || line.profile !== getProfile() || line.renderer !== getRenderer() || line.command.documentEpoch !== getEpoch()) return false;
        if (!inputAllowed(line.command)) { cancel(); return false; }
        guard({admission: line.command.mode !== "half-block"});
        if (["half-block", "replace"].includes(line.command.mode) && !isDeepStrictEqual(line.base, getHistory().snapshot())) { cancel(); fail("STALE_INPUT", "Shape source changed before publication"); }
        return true;
    }
    async function execute(command) {
        const line = active;
        if (!same(line?.command, command)) return {ok: true, changed: false};
        try {
            if (!valid(line)) return {ok: true, changed: false};
            if (command.type.startsWith("update")) line.updateQueued = false;
            if (!line.base) line.base = getHistory().snapshot();
            if (line.paintedVersion !== line.version) {
                const version = line.version, halfBlock = line.command.mode === "half-block", replace = line.command.mode === "replace", brush = line.command.mode === "character" ?
                    {bytes: line.command.bytes, ...(line.command.attrs ? {attrs: line.command.attrs} : {fg: line.command.fg, bg: line.command.bg})} :
                    line.command.mode === "blink" || replace ? null : {paintFg: line.command.paintFg, paintBg: line.command.paintBg, fg: line.command.fg, bg: line.command.bg,
                        ...(line.command.right ? {right: line.command.right} : {})};
                const shape = family(line.command);
                const targets = halfBlock ? [] : (shape === "Ellipse" ? createEllipseTargets : shape === "Rectangle" ? createRectangleTargets : createLineTargets)({...line.base.state,
                    width: line.command.mode === "character" ? brush.bytes.length : 1, origin: line.command.origin, endpoint: line.endpoint, fill: line.command.fill});
                // Replacement work accumulates this candidate's targets, never earlier previews.
                let working = line.base, skipped = [], replaceResult;
                let replaceWork = replace ? createReplaceWork(line.base, {from: line.command.from, to: line.command.to}, line.profile) : null;
                for (let i = 0; i < targets.length; i += 128) {
                    const batch = targets.slice(i, i + 128);
                    const result = replace ? planReplaceWorkBatch(replaceWork, batch) : line.command.mode === "blink" ? planBlinkBatch(working, {blink: line.command.blink, targets: batch}, line.profile) :
                        line.command.mode === "character" ? planFreehandBatch(working, {brush, targets: batch}, line.profile) :
                            planColorizeBatch(working, {brush, targets: batch}, line.profile, {wholeCharacter: true});
                    if (replace) { replaceWork = result.work; replaceResult = result; }
                    working = result.snapshot; skipped.push(...result.skipped);
                }
                const halfResult = halfBlock ? planHalfBlockShape(line.base, {family: shape, origin: line.command.origin, endpoint: line.endpoint,
                    color: line.command.color, fill: line.command.fill, overwrite: line.overwrite}, line.profile) : null;
                if (halfResult) working = halfResult.snapshot;
                const changed = !isDeepStrictEqual(line.base, working);
                const render = changed ? await line.renderer.render(working.state) : null;
                if (!valid(line) || version !== line.version) return {ok: true, changed: false};
                line.result = halfResult || {snapshot: working, transaction: changed ? {before: line.base, after: working} : null, diagnostics: [],
                    ...(replace ? {summary: replaceResult.summary} : {})};
                line.render = render; line.paintedVersion = version;
                if (skipped.length && !line.warned) { feedback([{code: `${shape.toUpperCase()}_NO_FIT`}]); line.warned = true; }
                publish();
            }
            if (!command.type.startsWith("commit")) return {ok: true, changed: false};
            if (!valid(line) || line.paintedVersion !== line.version) return {ok: true, changed: false};
            const result = line.result, render = line.render;
            if (result.transaction) getHistory().commit({snapshot: result.snapshot, transaction: result.transaction, diagnostics: []});
            if (line.command.mode === "half-block") {
                const {approximated, skipped} = result.summary;
                if (approximated || skipped) feedback([{code: "HALF_BLOCK_SHAPE_SUMMARY", approximated, skipped, requested: line.command.color, actual: line.command.color - 8}]);
            }
            if (line.command.mode === "replace" && result.transaction && result.summary.darkenedCells) {
                feedback([{code: "REPLACE_DARKENED", cells: result.summary.darkenedCells, convertedPairs: result.summary.convertedPairs}]);
            }
            ended = line.command; active = null; line.settle(); publish();
            return {ok: true, changed: !!result.transaction, ...(render ? {render} : {})};
        } catch (error) {
            if (active === line) { feedback([{code: `${family(line.command).toUpperCase()}_FAILED`}]); cancel(); }
            throw error;
        }
    }
    return {admit, execute, cancel, hasLine: () => !!active,
        finishForCommand({retireReleased = false} = {}) {
            if (active?.command.mode !== "half-block" || active.open || retireReleased) { cancel(); return Promise.resolve(); }
            return active.completion;
        },
        snapshot: () => active ? Object.freeze({lineId: active.command.lineId, render: active.render,
            ...(active.command.mode === "half-block" ? {mode: "half-block", version: active.paintedVersion, color: active.command.color,
                outcomes: active.result?.outcomes || [], summary: active.result?.summary || {approximated: 0, skipped: 0}, released: !active.open} : {})}) : null,
        reset() { cancel(); lastId = 0; ended = null; }};
}
module.exports = {createLineCoordinator};
