"use strict";
const {isDeepStrictEqual} = require("node:util");
const {fail, freeze} = require("./util");
const {halfBlockAvailability, createHalfBlockWork, planHalfBlockBatch, previewHalfBlock} = require("./half-block-edit");
const {stairAvailable} = require("./stair-step");
const targetKey = target => `${target.x},${target.hy}`;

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
            const available = command.stair ? stairAvailable(getProfile(), getHistory().snapshot().state.rendering.geometryVersion, command.stair.edge) :
                halfBlockAvailability(getProfile()).available;
            if (!available) fail("HALF_BLOCK_UNAVAILABLE", "Active profile lacks compatible blocks");
            lastId = command.strokeId;
            active = {command, phase: "open", generation: 0, history: getHistory(), profile: getProfile(), renderer: getRenderer(), resources: getResources(),
                base: getHistory().snapshot(), work: null, working: getHistory().snapshot(), render: null, changed: false, status: null,
                visited: new Set([targetKey(command.origin)]), outcomes: new Map(), stairSkipped: 0};
        } else {
            if (!same(active?.command, command)) fail("INVALID_STROKE", "Half Block no longer owns input");
            if (command.type === "endHalfBlock") {
                if (active.phase !== "open") return null;
                active.phase = "closing";
            } else {
                if (active.phase !== "open") fail("INVALID_STROKE", "Half Block no longer accepts movement");
                if (!inputAllowed(active.command)) { stopAdmission({retireReleased: true}); fail("INPUT_ROUTE_DISABLED", "Half Block input changed"); }
                for (const point of command.targets) {
                    inside(point);
                    if (!!active.command.stair !== ("pixelX" in point)) fail("INVALID_COMMAND", "Half Block target does not match its mode");
                }
                if (active.command.stair) return command;
                const targets = command.targets.filter(p => {
                    const key = targetKey(p); if (active.visited.has(key)) return false; active.visited.add(key); return true;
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
        const values = stroke.command.stair ? [...stroke.outcomes.values()] :
            [...stroke.outcomes.values()].map(o => stroke.work ? previewHalfBlock(stroke.work, o.target) : o);
        const diagnostics = [];
        const approximated = new Map();
        for (const o of values) if (o.approximateMask) approximated.set(o.owner, o.approximateMask);
        const count = [...approximated.values()].reduce((n, mask) => n + [0,1,2,3].filter(q => mask & (1 << q)).length, 0);
        if (count) diagnostics.push({code: "HALF_BLOCK_APPROXIMATED", count});
        const skipped = stroke.stairSkipped + values.filter(o => o.status === "refused").length;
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
            const work = stroke.work || createHalfBlockWork(stroke.base, stroke.command.color, stroke.profile, stroke.command.stair);
            const result = planHalfBlockBatch(work, command.type === "beginHalfBlock" ? [command.origin] : command.targets);
            const render = result.changed ? await stroke.renderer.render(result.snapshot.state) : stroke.render;
            if (!valid(stroke, generation)) { finish(); return {ok: true, changed: false}; }
            // Compare the accepted state with the pre-stroke state, not just
            // with the previous batch. An unchanged state keeps its answer.
            if (stroke.working.state !== result.snapshot.state)
                stroke.changed = !isDeepStrictEqual(stroke.base.state, result.snapshot.state);
            stroke.work = result.work; stroke.working = result.snapshot; stroke.render = render;
            for (const o of result.outcomes) {
                if (!stroke.command.stair) stroke.outcomes.set(targetKey(o.target), o);
                else if (o.status === "refused") stroke.stairSkipped++;
                else stroke.outcomes.set(o.owner, o);
            }
            stroke.status = null;
            publish(); return {ok: true, changed: result.changed};
        } catch (error) {
            if (active === stroke) { feedback([{code: "HALF_BLOCK_FAILED"}]); stopAdmission({retireReleased: true}); finish(); }
            throw error;
        }
    }
    function preview(request) {
        token(request); guard(); inside(request);
        const {x, hy, pixelX, pixelY, stair} = request;
        const work = active?.work || createHalfBlockWork(getHistory().snapshot(), request.color, getProfile(), stair);
        return previewHalfBlock(work, stair ? {x, hy, pixelX, pixelY} : {x, hy});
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
