"use strict";
const {isDeepStrictEqual} = require("node:util");
const {fail, freeze} = require("./util");
const {halfBlockAvailability, createHalfBlockWork, planHalfBlockBatch, previewHalfBlock} = require("./half-block-edit");

function createHalfBlockCoordinator({getHistory, getProfile, getRenderer, getEpoch, getResources, guard, inputAllowed, publish, feedback}) {
    let active = null, ended = null, lastId = 0;
    const same = (a, b) => a && b && a.strokeId === b.strokeId && a.documentEpoch === b.documentEpoch && a.profileHash === b.profileHash;
    function token(command) {
        if (command.documentEpoch !== getEpoch() || command.profileHash !== getProfile()?.fingerprint) fail("STALE_INPUT", "Half Block belongs to different document resources");
    }
    function inside(point) {
        const {columns, rows} = getHistory().snapshot().state;
        if (point.x >= columns || point.hy >= rows * 2) fail("INVALID_COMMAND", "Half Block target outside artwork");
    }
    function stopAdmission({retireReleased = false} = {}) {
        if (active && (active.phase !== "closing" || retireReleased)) { active.phase = "interrupted"; active.generation++; }
    }
    function admit(command) {
        token(command);
        if (["endHalfBlock", "interruptHalfBlock"].includes(command.type) && same(ended, command)) return null;
        if (command.type === "interruptHalfBlock") {
            if (!same(active?.command, command)) fail("INVALID_STROKE", "Half Block interruption has no matching owner");
            stopAdmission({retireReleased: true}); return command;
        }
        guard({admission: true});
        if (command.type === "beginHalfBlock") {
            if (active || command.strokeId <= lastId) fail("INVALID_STROKE", "Half Block is active or identity reused");
            if (!inputAllowed(command)) fail("INPUT_ROUTE_DISABLED", "Half Block input no longer owns artwork");
            inside(command.origin);
            if (!halfBlockAvailability(getProfile()).available) fail("HALF_BLOCK_UNAVAILABLE", "Active profile lacks half/full blocks");
            lastId = command.strokeId;
            active = {command, phase: "open", generation: 0, history: getHistory(), profile: getProfile(), renderer: getRenderer(), resources: getResources(),
                base: getHistory().snapshot(), work: null, working: getHistory().snapshot(), render: null, changed: false, status: null,
                visited: new Set([`${command.origin.x},${command.origin.hy}`]), outcomes: new Map()};
        } else {
            if (!same(active?.command, command)) fail("INVALID_STROKE", "Half Block no longer owns input");
            if (command.type === "endHalfBlock") {
                if (active.phase !== "open") return null;
                active.phase = "closing";
            } else {
                if (active.phase !== "open") fail("INVALID_STROKE", "Half Block no longer accepts movement");
                if (!inputAllowed(active.command)) { stopAdmission({retireReleased: true}); fail("INPUT_ROUTE_DISABLED", "Half Block input changed"); }
                command.targets.forEach(inside);
                const targets = command.targets.filter(p => {
                    const key = `${p.x},${p.hy}`; if (active.visited.has(key)) return false; active.visited.add(key); return true;
                });
                if (!targets.length) return null;
                return freeze({...command, targets});
            }
        }
        return command;
    }
    function valid(stroke, generation) {
        if (active !== stroke || stroke.phase === "interrupted" || stroke.generation !== generation) return false;
        if (stroke.history !== getHistory() || stroke.base !== getHistory().snapshot() || stroke.profile !== getProfile() || stroke.renderer !== getRenderer() || stroke.resources !== getResources() || stroke.command.documentEpoch !== getEpoch() || !inputAllowed(stroke.command)) {
            stopAdmission({retireReleased: true}); return false;
        }
        guard(); return true;
    }
    function finish() {
        if (!active) return {ok: true, changed: false};
        const stroke = active, {changed} = stroke;
        if (changed) stroke.history.commit({snapshot: stroke.working, transaction: {before: stroke.base, after: stroke.working}, diagnostics: []});
        const values = [...stroke.outcomes.values()].map(o => stroke.work ? previewHalfBlock(stroke.work, o.target) : o), diagnostics = [];
        const approximated = new Map();
        for (const o of values) if (o.approximateMask) approximated.set(o.owner, o.approximateMask);
        const count = [...approximated.values()].reduce((n, mask) => n + [0,1,2,3].filter(q => mask & (1 << q)).length, 0);
        if (count) diagnostics.push({code: "HALF_BLOCK_APPROXIMATED", count});
        const skipped = values.filter(o => o.status === "refused").length;
        if (skipped) diagnostics.push({code: "HALF_BLOCK_SKIPPED", count: skipped});
        if (diagnostics.length) feedback(diagnostics);
        ended = stroke.command; active = null; publish(); return {ok: true, changed};
    }
    async function execute(command) {
        const stroke = active;
        if (!same(stroke?.command, command)) return {ok: true, changed: false};
        if (["endHalfBlock", "interruptHalfBlock"].includes(command.type)) return finish();
        const generation = stroke.generation;
        try {
            if (!valid(stroke, generation)) {
                const staleSource = stroke.base !== getHistory().snapshot(); finish();
                if (staleSource) fail("STALE_INPUT", "Artwork changed after Half Block admission");
                return {ok: true, changed: false};
            }
            const work = stroke.work || createHalfBlockWork(stroke.base, stroke.command.color, stroke.profile);
            const result = planHalfBlockBatch(work, command.type === "beginHalfBlock" ? [command.origin] : command.targets);
            const render = result.changed ? await stroke.renderer.render(result.snapshot.state) : stroke.render;
            if (!valid(stroke, generation)) { finish(); return {ok: true, changed: false}; }
            // Compare the accepted state with the pre-stroke state, not just
            // with the previous batch. An unchanged state keeps its answer.
            if (stroke.working.state !== result.snapshot.state)
                stroke.changed = !isDeepStrictEqual(stroke.base.state, result.snapshot.state);
            stroke.work = result.work; stroke.working = result.snapshot; stroke.render = render;
            for (const o of result.outcomes) stroke.outcomes.set(`${o.target.x},${o.target.hy}`, o);
            stroke.status = null;
            publish(); return {ok: true, changed: result.changed};
        } catch (error) {
            if (active === stroke) { feedback([{code: "HALF_BLOCK_FAILED"}]); stopAdmission({retireReleased: true}); finish(); }
            throw error;
        }
    }
    function preview(request) {
        token(request); guard(); inside(request);
        const work = active?.work || createHalfBlockWork(getHistory().snapshot(), request.color, getProfile());
        return previewHalfBlock(work, {x: request.x, hy: request.hy});
    }
    return {admit, execute, stopAdmission, finish, preview,
        hasStroke: () => !!active,
        effectiveSnapshot: () => active?.working || getHistory().snapshot(),
        snapshot() {
            if (!active) return null;
            return active.status ??= freeze({strokeId: active.command.strokeId, changed: active.changed,
                render: active.render, feedback: [...active.outcomes.values()]});
        },
        reset() { active = null; ended = null; lastId = 0; }};
}
module.exports = {createHalfBlockCoordinator};
