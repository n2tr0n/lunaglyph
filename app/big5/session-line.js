"use strict";
const {isDeepStrictEqual} = require("node:util");
const {fail} = require("./util");
const {createLineTargets, createRectangleTargets, createEllipseTargets} = require("./stroke-path");
const {planFreehandBatch} = require("./stroke-edit");
const {planColorizeBatch} = require("./colorize-edit");
const {planBlinkBatch} = require("./blink-edit");

// Unlike Freehand, Lines/Rectangles/Ellipses are replaceable endpoint candidates. Only commit mutates
// history; cancellation invalidates in-flight renders synchronously at receipt.
function createLineCoordinator({getHistory, getProfile, getRenderer, getEpoch, guard, inputAllowed, publish, feedback}) {
    let active = null, lastId = 0, ended = null;
    const family = command => command.type.replace(/^(begin|update|commit|cancel)/, "");
    const same = (a, b) => a && b && family(a) === family(b) && a.lineId === b.lineId && a.documentEpoch === b.documentEpoch && a.profileHash === b.profileHash;
    function token(command) {
        if (command.documentEpoch !== getEpoch() || command.profileHash !== getProfile()?.fingerprint) fail("STALE_INPUT", "Line belongs to different document resources");
    }
    function inside(point) {
        const {columns, rows} = getHistory().snapshot().state;
        if (point.x >= columns || point.y >= rows) fail("INVALID_COMMAND", "Line endpoint outside artwork");
    }
    function cancel() {
        if (!active) return;
        ended = active.command; active = null; publish();
    }
    function admit(command) {
        token(command);
        if (command.type.startsWith("begin")) {
            guard(); inside(command.origin);
            if (!inputAllowed(command)) fail("INPUT_ROUTE_DISABLED", "Line input no longer owns artwork");
            if (active || command.lineId <= lastId) fail("INVALID_LINE", "Line is active or identity was reused");
            if (command.mode === "character") {
                if (!getProfile().lookup(command.bytes)) fail("UNSUPPORTED_CHARACTER", "Character is outside selected profile");
                if (!getRenderer().glyphStatus?.(command.bytes).available) fail("MISSING_GLYPH", "Pinned face cannot render line character");
            }
            lastId = command.lineId;
            active = {command, endpoint: command.origin, version: 0, paintedVersion: -1, open: true, updateQueued: false,
                profile: getProfile(), renderer: getRenderer(), history: getHistory(), base: null, result: null, render: null, warned: false};
        } else {
            if (same(ended, command) && (command.type.startsWith("cancel") || command.type.startsWith("commit"))) return null;
            if (!same(active?.command, command)) fail("INVALID_LINE", "Line no longer owns input");
            if (command.type.startsWith("cancel")) { cancel(); return null; }
            if (!active.open) return null;
            guard();
            if (!inputAllowed(active.command)) { cancel(); fail("INPUT_ROUTE_DISABLED", "Line input no longer owns artwork"); }
            if (command.type.startsWith("update")) {
                inside(command.endpoint);
                if (active.endpoint.x === command.endpoint.x && active.endpoint.y === command.endpoint.y) return null;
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
        guard(); return true;
    }
    async function execute(command) {
        const line = active;
        if (!same(line?.command, command)) return {ok: true, changed: false};
        try {
            if (!valid(line)) return {ok: true, changed: false};
            if (command.type.startsWith("update")) line.updateQueued = false;
            if (!line.base) line.base = getHistory().snapshot();
            if (line.paintedVersion !== line.version) {
                const version = line.version, brush = line.command.mode === "character" ?
                    {bytes: line.command.bytes, ...(line.command.attrs ? {attrs: line.command.attrs} : {fg: line.command.fg, bg: line.command.bg})} :
                    line.command.mode === "blink" ? null : {paintFg: line.command.paintFg, paintBg: line.command.paintBg, fg: line.command.fg, bg: line.command.bg,
                        // Shapes always target whole owners. OFF supplies uniform Right;
                        // Draw/standalone Colorize retain their absent-Right cell semantics.
                        right: line.command.right || {fg: line.command.fg, bg: line.command.bg}};
                const shape = family(line.command);
                const targets = (shape === "Ellipse" ? createEllipseTargets : shape === "Rectangle" ? createRectangleTargets : createLineTargets)({...line.base.state,
                    width: line.command.mode === "character" ? brush.bytes.length : 1, origin: line.command.origin, endpoint: line.endpoint, fill: line.command.fill});
                let working = line.base, skipped = [];
                for (let i = 0; i < targets.length; i += 128) {
                    const batch = targets.slice(i, i + 128);
                    const result = line.command.mode === "blink" ? planBlinkBatch(working, {blink: line.command.blink, targets: batch}, line.profile) :
                        (line.command.mode === "character" ? planFreehandBatch : planColorizeBatch)(working, {brush, targets: batch}, line.profile);
                    working = result.snapshot; skipped.push(...result.skipped);
                }
                const changed = !isDeepStrictEqual(line.base.state, working.state);
                const render = changed ? await line.renderer.render(working.state) : null;
                if (!valid(line) || version !== line.version) return {ok: true, changed: false};
                line.result = {snapshot: working, transaction: changed ? {before: line.base, after: working} : null, diagnostics: []};
                line.render = render; line.paintedVersion = version;
                if (skipped.length && !line.warned) { feedback([{code: `${shape.toUpperCase()}_NO_FIT`}]); line.warned = true; }
                publish();
            }
            if (!command.type.startsWith("commit")) return {ok: true, changed: false};
            if (!valid(line) || line.paintedVersion !== line.version) return {ok: true, changed: false};
            const result = line.result, render = line.render;
            if (result.transaction) getHistory().commit(result);
            ended = line.command; active = null; publish();
            return {ok: true, changed: !!result.transaction, ...(render ? {render} : {})};
        } catch (error) {
            if (active === line) { feedback([{code: `${family(line.command).toUpperCase()}_FAILED`}]); cancel(); }
            throw error;
        }
    }
    return {admit, execute, cancel, hasLine: () => !!active,
        snapshot: () => active ? Object.freeze({lineId: active.command.lineId, render: active.render}) : null,
        reset() { cancel(); lastId = 0; ended = null; }};
}
module.exports = {createLineCoordinator};
