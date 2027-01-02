"use strict";
const assert = require("node:assert/strict");
const {test} = require("node:test");
const {createBlank} = require("../../app/big5/model");
const {createEditorSnapshot} = require("../../app/big5/edit-cursor");
const {createProfile} = require("../../app/big5/profile");
const {PTT_DRAWING_GEOMETRY} = require("../../app/big5/geometry");
const {profile, profileData, rendering} = require("./helpers");
let api = {};
try { api = require("../../app/big5/half-block-edit"); }
catch (e) { if (e.code !== "MODULE_NOT_FOUND" || !e.message.includes("../../app/big5/half-block-edit")) throw e; }
const blank = (p = profile(), columns = 2) => createEditorSnapshot(createBlank({columns, rows: 1, profile: p, rendering: rendering()}), {}, p);
function work(base, color, p) {
    assert.equal(typeof api.createHalfBlockWork, "function", "Half Block planner API is not implemented");
    return api.createHalfBlockWork(base, color, p);
}
test("overwrite covers an isolated ASCII cell and a complete adjoining Big5 glyph", () => {
    const p = createProfile(require("../../app/big5/data/ruby-uao-v1.json"));
    const state = structuredClone(blank(p, 3).state);
    state.cells[0] = {...state.cells[0], bytes: [65], bg: 1};
    state.cells[1] = {...state.cells[1], bytes: [0xa4, 0x40], bg: 2};
    state.cells[2] = {...state.cells[2], bytes: null, owner: 1, bg: 3};
    const snapshot = createEditorSnapshot(state, {}, p);
    const target = {x: 0, hy: 1};
    assert.equal(api.previewHalfBlock(api.createHalfBlockWork(snapshot, 4, p), target).reason, "PROTECTED_CONTENT");
    const enabled = api.createHalfBlockWork(snapshot, 4, p, undefined, undefined, true);
    const preview = api.previewHalfBlock(enabled, target);
    const result = api.planHalfBlockBatch(enabled, [target]);
    assert.equal(result.changed, true);
    assert.deepEqual(preview, result.outcomes[0]);
    assert.deepEqual(result.snapshot.state.cells[2], {...state.cells[2], bytes: [32], owner: 2});
    assert.deepEqual(result.snapshot.state.cells.map(cell => cell.bg), [1, 2, 3]);
    assert.equal(result.snapshot.state.cells[0].fg, 4);
});
test("overwrite can pair the last column inward without touching the next row", () => {
    const p = profile();
    const state = structuredClone(createBlank({columns: 3, rows: 2, profile: p, rendering: rendering()}));
    state.cells[2].bytes = [65];
    state.cells[3].bytes = [66];
    const snapshot = createEditorSnapshot(state, {}, p);
    const work = api.createHalfBlockWork(snapshot, 4, p, undefined, undefined, true);
    const result = api.planHalfBlockBatch(work, [{x: 2, hy: 1}]);
    assert.equal(result.changed, true);
    assert.equal(result.snapshot.state.cells[2].owner, 1);
    assert.equal(result.snapshot.state.cells[2].fg, 4);
    assert.deepEqual(result.snapshot.state.cells.slice(3), snapshot.state.cells.slice(3));
});
const targets = mask => [0, 1, 2, 3].filter(q => mask & (1 << q)).map(q => ({x: q % 2, hy: q >> 1}));
test("stair steps follow the pointer and reverse colours for the opposite edge", () => {
    const p = createProfile(require("../../app/big5/data/ruby-uao-v1.json"));
    const base = blank(p);
    for (const [edge, target, glyph, channel, colors] of [
        ["bottom", {x: 0, hy: 1, pixelX: 0, pixelY: 15}, "▂", "fg", [4, 4]],
        ["top", {x: 0, hy: 0, pixelX: 0, pixelY: 4}, "▆", "bg", [4, 4]],
        ["left", {x: 0, hy: 0, pixelX: 5, pixelY: 0}, "▍", "fg", [4, 7]],
        ["right", {x: 1, hy: 0, pixelX: 3, pixelY: 0}, "▊", "bg", [0, 4]],
    ]) {
        const work = api.createHalfBlockWork(base, 4, p, {edge, step: false});
        const preview = api.previewHalfBlock(work, target);
        const result = api.planHalfBlockBatch(work, [target]);
        assert.deepEqual(preview, result.outcomes[0]);
        const [left, right] = result.snapshot.state.cells;
        assert.equal(p.lookup(left.bytes).unicode, glyph);
        assert.deepEqual([left[channel], right[channel]], colors);
    }
});
test("H Half Block Step can paint just one column of a Big5 pair", () => {
    const p = createProfile(require("../../app/big5/data/ruby-uao-v1.json"));
    const base = blank(p);
    const work = api.createHalfBlockWork(base, 4, p, {edge: "bottom", step: true});
    const result = api.planHalfBlockBatch(work, [{x: 1, hy: 1, pixelX: 0, pixelY: 15}]);
    assert.equal(result.outcomes[0].status, "exact");
    assert.equal(result.snapshot.state.cells[0].fg, 0);
    assert.equal(result.snapshot.state.cells[0].bg, 0);
    assert.equal(result.snapshot.state.cells[1].fg, 4);
});
test("V Half Block Step can paint an exact upper-left quarter in either geometry", () => {
    const p = createProfile(require("../../app/big5/data/ruby-uao-v1.json"));
    const base = blank(p);
    for (const geometryVersion of [base.state.rendering.geometryVersion, PTT_DRAWING_GEOMETRY]) {
        const state = {...base.state, rendering: {...base.state.rendering, geometryVersion}};
        const snapshot = createEditorSnapshot(state, {}, p);
        const work = api.createHalfBlockWork(snapshot, 4, p, {edge: "left", step: true});
        const result = api.planHalfBlockBatch(work, [{x: 0, hy: 0, pixelX: 9, pixelY: 0}]);
        assert.equal(result.outcomes[0].status, "exact");
        const [left, right] = result.snapshot.state.cells;
        assert.equal(p.lookup(left.bytes).unicode, "▄");
        assert.deepEqual([left.fg, left.bg, right.fg, right.bg], [0, 4, 0, 0]);
    }
});
test("H Stair Step protects a typed fullwidth overline", () => {
    const p = createProfile(require("../../app/big5/data/ruby-uao-v1.json"));
    const state = structuredClone(blank(p).state);
    state.cells[0].bytes = [0xa1, 0xc3];
    state.cells[1].bytes = null;
    state.cells[1].owner = 0;
    const snapshot = createEditorSnapshot(state, {}, p);
    const work = api.createHalfBlockWork(snapshot, 4, p, {edge: "top", step: false});
    const result = api.planHalfBlockBatch(work, [{x: 0, hy: 0, pixelX: 0, pixelY: 0}]);
    assert.equal(result.outcomes[0].reason, "PROTECTED_CONTENT");
    assert.deepEqual(result.snapshot, snapshot);
});
function pixels(snapshot, p, owner = 0, hidden = false) {
    const cells = snapshot.state.cells, entry = p.lookup(cells[owner].bytes);
    const cp = entry.unicode.codePointAt(0);
    return Array.from({length: 400}, (_, i) => {
        const x = i % 20, y = Math.floor(i / 20), cell = cells[owner + Math.floor(x / 10)];
        let ink = false;
        if (cells[owner].bytes.length === 2) {
            // Independent literal dimensions, not the production geometry helper.
            const heights = {0x2581: 3, 0x2582: 5, 0x2583: 8, 0x2584: 10, 0x2585: 13, 0x2586: 15, 0x2587: 18, 0x2588: 20};
            const widths = {0x2589: 16, 0x258a: 13, 0x258b: 11, 0x258c: 8, 0x258d: 6, 0x258e: 3, 0x258f: 1};
            ink = heights[cp] ? y >= 20 - heights[cp] : x < widths[cp];
        }
        return hidden && cell.blink ? cell.bg : ink ? cell.fg : cell.bg;
    });
}
test("bright intent improves earlier quarters; gray invisible intent preserves exact context", () => {
    const p = profile(), base = blank(p);
    const first = api.planHalfBlockBatch(work(base, 14, p), [{x: 0, hy: 0}]);
    assert.equal(first.snapshot.state.cells[0].bg, 6);
    assert.equal(first.outcomes[0].status, "approximate");
    const whole = api.planHalfBlockBatch(first.work, [{x: 0, hy: 1}]);
    assert.deepEqual(whole.snapshot.state.cells[0].bytes, [0xa2, 0x69]);
    assert.equal(whole.snapshot.state.cells[0].fg, 14);
    assert.equal(api.previewHalfBlock(whole.work, {x: 0, hy: 0}).approximateMask, 0);
    const gray = api.planHalfBlockBatch(work(base, 8, p), [{x: 0, hy: 0}]);
    assert.equal(gray.changed, false);
    assert.deepEqual(gray.snapshot, base);
    assert.equal(gray.outcomes[0].status, "approximate");
    assert.equal(gray.outcomes[0].approximateMask, 1);
    assert.equal(api.planHalfBlockBatch(gray.work, [{x: 0, hy: 1}]).snapshot.state.cells[0].fg, 8);
    const later = api.planHalfBlockBatch(work(first.snapshot, 14, p), [{x: 0, hy: 1}]);
    assert.equal(pixels(later.snapshot, p)[0], 6, "previous stroke approximation is protected");
});
function matrix(p) {
    for (let bg = 0; bg < 8; bg++) for (let color = 0; color < 16; color++) for (let flags = 0; flags < 4; flags++) for (let mask = 1; mask < 16; mask++) {
        const state = structuredClone(blank(p).state);
        state.cells.forEach((c, h) => { c.bg = bg; c.blink = !!(flags & (1 << h)); });
        const base = createEditorSnapshot(state, {}, p), original = work(base, color, p);
        const result = api.planHalfBlockBatch(original, targets(mask));
        const visible = pixels(result.snapshot, p), hidden = pixels(result.snapshot, p, 0, true);
        const accepted = result.outcomes.reduce((bits, o) => o.status === "refused" ? bits : bits | (1 << (o.target.x + 2 * o.target.hy)), 0);
        if (color < 8 && flags === 0) assert.equal(accepted, mask, "every normal-colour quarter pattern must be paintable on nonblinking blanks");
        for (let q = 0; q < 4; q++) {
            const values = new Set();
            for (let y = (q >> 1) * 10; y < (q >> 1) * 10 + 10; y++) for (let x = (q % 2) * 10; x < (q % 2) * 10 + 10; x++) {
                const i = y * 20 + x, half = x < 10 ? 0 : 1;
                if (!(accepted & (1 << q))) { assert.equal(visible[i], bg); assert.equal(hidden[i], bg); }
                else { values.add(visible[i]); assert.equal(hidden[i], flags & (1 << half) ? result.snapshot.state.cells[half].bg : visible[i]); }
            }
            if (accepted & (1 << q)) { assert.equal(values.size, 1); assert.ok(values.has(color) || color >= 8 && values.has(color - 8)); }
        }
        assert.deepEqual(result.snapshot.state.cells.map(c => c.blink), state.cells.map(c => c.blink));
        assert.deepEqual(api.planHalfBlockBatch(original, targets(mask)).snapshot, result.snapshot, "deterministic immutable work");
    }
}
test("every subset/color/BG/Blink combination preserves both phases and uniform tips", () => matrix(profile()));
test("full shipped repertoire obeys every subset/colour/BG/Blink constraint", () => matrix(createProfile(require('../../app/big5/data/ruby-uao-v1.json'))));
test("active repertoire obeys every subset/colour/BG/Blink constraint", async () => {
    const configPath = process.env.MOEB5_LOCAL_CONFIG || 'app/big5/data/private-slots-default-config.json';
    const {profile: activeProfile} = await require('../../app/big5/profile-config').loadLocalConfig(configPath);
    matrix(activeProfile);
});
test("source aliases and unconstrained attributes survive deterministic solving", () => {
    const data = profileData(); data.pairs.fefe = "▄";
    const p = createProfile(data), state = structuredClone(blank(p).state);
    state.cells = [{owner: 0, bytes: [254, 254], fg: 2, bg: 4, blink: false}, {owner: 0, bytes: null, fg: 3, bg: 5, blink: false}];
    const base = createEditorSnapshot(state, {}, p);
    const result = api.planHalfBlockBatch(work(base, 1, p), [{x: 0, hy: 1}]);
    assert.deepEqual(result.snapshot.state.cells[0], {...state.cells[0], fg: 1});
    assert.deepEqual(result.snapshot.state.cells[1], state.cells[1]);
    assert.deepEqual(pixels(result.snapshot, p).slice(0, 20), pixels(base, p).slice(0, 20));
});
test("refusal retains safe work and cannot retry during a stroke or hover", () => {
    const p = profile(), state = structuredClone(blank(p).state);
    state.cells = [{owner: 0, bytes: [0xa2, 0x65], fg: 2, bg: 4, blink: false}, {owner: 0, bytes: null, fg: 3, bg: 5, blink: true}];
    const base = createEditorSnapshot(state, {}, p), initial = work(base, 6, p);
    const safe = api.planHalfBlockBatch(initial, [{x: 0, hy: 1}]);
    assert.equal(safe.changed, true); assert.equal(safe.snapshot.state.cells[0].fg, 6);
    const refused = api.planHalfBlockBatch(safe.work, [{x: 1, hy: 0}]);
    assert.equal(refused.outcomes[0].status, "refused");
    assert.deepEqual(refused.snapshot, safe.snapshot, "refusal retains a genuinely changed safe prefix");
    const later = api.planHalfBlockBatch(refused.work, [{x: 1, hy: 1}]);
    assert.equal(later.changed, true); assert.equal(later.snapshot.state.cells[1].fg, 6);
    const retry = api.planHalfBlockBatch(later.work, [{x: 1, hy: 0}]);
    assert.equal(retry.changed, false);
    assert.deepEqual(retry.snapshot, later.snapshot);
    assert.equal(api.previewHalfBlock(retry.work, {x: 1, hy: 0}).status, "refused");
    const differentOrder = api.planHalfBlockBatch(initial, [{x: 0, hy: 1}, {x: 1, hy: 1}, {x: 1, hy: 0}]);
    assert.notEqual(differentOrder.outcomes[2].status, "refused", "the retained refusal matters even after later intent makes a fresh attempt representable");
});
test("fixed space pairing protects invisible text, triangles, odd edges and odd-origin owners", () => {
    const p = profile();
    for (const bytes of [[65], [0xa2, 0xa8]]) {
        const state = structuredClone(blank(p, 4).state);
        state.cells[1] = {owner: 1, bytes, fg: 0, bg: 0, blink: false};
        if (bytes.length === 2) state.cells[2] = {owner: 1, bytes: null, fg: 0, bg: 0, blink: false};
        const base = createEditorSnapshot(state, {}, p), result = api.planHalfBlockBatch(work(base, 1, p), [{x: 0, hy: 0}]);
        assert.equal(result.outcomes[0].reason, "PROTECTED_CONTENT"); assert.deepEqual(result.snapshot, base);
    }
    for (const columns of [1, 3]) {
        const base = blank(p, columns), result = api.planHalfBlockBatch(work(base, 1, p), [{x: columns - 1, hy: 0}]);
        assert.equal(result.outcomes[0].reason, "PAIR_EDGE"); assert.deepEqual(result.snapshot, base);
    }
    const state = structuredClone(blank(p, 4).state);
    state.cells[1] = {owner: 1, bytes: [0xa2, 0x65], fg: 2, bg: 0, blink: false};
    state.cells[2] = {owner: 1, bytes: null, fg: 2, bg: 0, blink: true};
    const base = createEditorSnapshot(state, {}, p), result = api.planHalfBlockBatch(work(base, 3, p), [{x: 2, hy: 1}]);
    assert.equal(result.outcomes[0].owner, 1); assert.equal(result.snapshot.state.cells[2].owner, 1);
    assert.deepEqual(result.snapshot.state.cells[0], state.cells[0]); assert.deepEqual(result.snapshot.state.cells[3], state.cells[3]);
});
test("new pair context snaps only on actual change; preview never mutates work", () => {
    const p = profile(), base = createEditorSnapshot(blank(p).state, {x: 1, y: 0}, p), initial = work(base, 1, p);
    const hover = api.previewHalfBlock(initial, {x: 0, hy: 1});
    assert.equal(hover.status, "exact");
    const result = api.planHalfBlockBatch(initial, [{x: 0, hy: 1}]);
    assert.equal(result.snapshot.cursor.x, 0); assert.equal(result.snapshot.selection.x, 0);
    assert.equal(base.cursor.x, 1); assert.equal(Object.isFrozen(initial), true);
    assert.deepEqual(api.planHalfBlockBatch(initial, [{x: 0, hy: 1}]).snapshot, result.snapshot);
    const noop = api.planHalfBlockBatch(work(base, 8, p), [{x: 0, hy: 0}]);
    assert.deepEqual(noop.snapshot, base);
});
test("missing core blocks disables availability and invalid bounded requests are atomic", () => {
    const p = profile(), base = blank(p), initial = work(base, 1, p);
    assert.deepEqual(api.halfBlockAvailability(p), {available: true, reason: null});
    for (const key of ["a265", "a269"]) {
        const data = profileData(); data.pairs[key] = "字"; const subset = createProfile(data);
        assert.deepEqual(api.halfBlockAvailability(subset), {available: false, reason: "BLOCK_UNAVAILABLE"});
    }
    for (const color of [-1, 16, NaN, "1"]) assert.throws(() => api.createHalfBlockWork(base, color, p));
    const named = [{x: 0, hy: 0}]; named.extra = true;
    for (const targets of [[], Array(2), named, Array.from({length: 129}, () => ({x: 0, hy: 0})), [{x: -1, hy: 0}], [{x: 0, hy: 2}], [{x: 0, y: 0}]]) assert.throws(() => api.planHalfBlockBatch(initial, targets));
    assert.throws(() => api.planHalfBlockBatch({}, [{x: 0, hy: 0}]));
    assert.deepEqual(api.planHalfBlockBatch(initial, [{x: 0, hy: 1}]).snapshot.state.cells[0].bytes, [0xa2, 0x65]);
});
