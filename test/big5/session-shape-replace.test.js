const test = require("node:test"), assert = require("node:assert/strict");
const {createSession} = require("../../app/big5/session");
const {profile, rendering} = require("./helpers");
const {encodeAnsi} = require("../../app/big5/ansi-write");
const {assertAnsiGrid} = require("../ansi-grid.cjs");
const context = s => { const {state, cursor, selection, rectangle} = s.snapshot(); return {state, cursor, selection, rectangle}; };
function setup(family = "Line", fill = "outline") {
    const p = profile(), options = {}, notifications = [], renders = [], saved = [], exported = [];
    const defaults = {profile: p, rendering: rendering()};
    const s = createSession({...defaults, ansiDefaults: defaults, lineInputAllowed: () => !options.revoked,
        notify: n => notifications.push(n), io: {
            async openAnsi(file) { return {bytes: encodeAnsi(options.openState, defaults), canonicalPath: file}; },
            async saveAnsi({state, destination}) { saved.push(state); return {path: destination, canonicalPath: destination}; }
        }, renderer: {
            glyphStatus() { throw Error("Replace must not inspect selected glyph"); },
            async render(state) {
                renders.push(state);
                if (options.gate) { options.started(); await options.gate; }
                if (options.fail) throw Error("injected raster failure");
                return {state, canvases: []};
            }, async exportPng(state) { exported.push(state); return Buffer.from("PNG"); }
        }});
    const token = (id = 1) => ({lineId: id, documentEpoch: s.snapshot().documentEpoch, profileHash: p.fingerprint});
    const begin = (extra = {}, id = 1) => ({type: `begin${family}`, ...token(id), mode: "replace",
        origin: {x: 3, y: 1}, from: 1, to: 12, ...(family === "Line" ? {} : {fill}), ...extra});
    const update = (endpoint, id = 1) => ({type: `update${family}`, ...token(id), endpoint});
    const end = (cancel = false, id = 1) => ({type: `${cancel ? "cancel" : "commit"}${family}`, ...token(id)});
    return {s, p, options, notifications, renders, saved, exported, token, begin, update, end};
}
async function ok(s, cmd) { const r = await s.dispatch(cmd); assert.equal(r.ok, true, JSON.stringify(r)); return r; }
function gate(t, options) {
    let release, started;
    options.gate = new Promise(r => release = r); const reached = new Promise(r => started = r); options.started = started;
    t.after(() => release());
    return {async reached(work) { await Promise.race([reached, work.then(r => assert.equal(r.ok, true, JSON.stringify(r)))]); },
        release() { options.gate = null; release(); }};
}
const variants = [["Line", "outline"], ["Rectangle", "outline"], ["Rectangle", "filled"], ["Ellipse", "outline"], ["Ellipse", "filled"]];
for (const [family, fill] of variants) {
    test(`${family}/${fill} physical continuation matching, exact flags/context and one release Undo`, async () => {
        const {s, begin, end} = setup(family, fill);
        await ok(s, {type: "place", x: 2, y: 1, bytes: [0xa2, 0xcc],
            attrs: [{fg: 9, bg: 1, blink: true}, {fg: 1, bg: 1, blink: false}]});
        await ok(s, {type: "select", x: 3, y: 1});
        const before = context(s), want = structuredClone(before); want.state.cells[83].fg = 12; want.state.cells[83].bg = 4;
        await ok(s, begin()); assert.deepEqual(context(s), before);
        assert.deepEqual(s.snapshot().line.render.state, want.state);
        assert.equal(s.snapshot().inputFeedback.length, 0, "preview does not announce darkening");
        await ok(s, end()); assert.deepEqual(context(s), want);
        assert.deepEqual(s.snapshot().inputFeedback.at(-1).diagnostics, [{code: "REPLACE_DARKENED", cells: 1, convertedPairs: 0}]);
        await ok(s, end()); assert.equal(s.snapshot().inputFeedback.length, 1, "duplicate release has no notice");
        await ok(s, {type: "undo"}); assert.deepEqual(context(s), before);
        await ok(s, {type: "redo"}); assert.deepEqual(context(s), want);
        await ok(s, begin({origin: {x: 2, y: 1}}, 2)); await ok(s, end(false, 2));
        const left = structuredClone(want); left.state.cells[82].bg = 4;
        assert.deepEqual(context(s), left, "source1 does not match bright9");
        await ok(s, begin({origin: {x: 3, y: 1}, from: 9, to: 2}, 3)); await ok(s, end(false, 3));
        assert.deepEqual(context(s), left, "source9 is not dark1 plus Blink");
    });
    test(`${family}/${fill} converts one space, protects mixed-Blink helper and restores exact context`, async () => {
        const {s, options, begin, update, end} = setup(family, fill);
        options.openState = structuredClone(s.snapshot().state); options.openState.cells[82].blink = true;
        await ok(s, {type: "open", path: "/base.ans", kind: "ansi"});
        await ok(s, {type: "select", x: 3, y: 1});
        const before = context(s), want = structuredClone(before);
        want.state.cells[82] = {owner: 82, bytes: [0xa2, 0x69], fg: 0, bg: 0, blink: true};
        want.state.cells[83] = {owner: 82, bytes: null, fg: 12, bg: 4, blink: false};
        want.cursor.x = 2; want.selection = {x: 2, y: 1, half: 1};
        await ok(s, begin({from: 0})); assert.deepEqual(context(s), before);
        assert.deepEqual(s.snapshot().line.render.state, want.state);
        await ok(s, update({x: 5, y: 1})); await ok(s, update({x: 3, y: 1}));
        assert.deepEqual(s.snapshot().line.render.state, want.state, "shrinking removes old conversion helpers too");
        await ok(s, end()); assert.deepEqual(context(s), want);
        await ok(s, {type: "undo"}); assert.deepEqual(context(s), before);
        await ok(s, {type: "redo"}); assert.deepEqual(context(s), want);
    });
    test(`${family}/${fill} no matches/same source/darkened stored-BG noops preserve clean Redo`, async () => {
        const {s, begin, end} = setup(family, fill);
        await ok(s, {type: "place", x: 3, y: 1, bytes: [65], attrs: [{fg: 9, bg: 4}]});
        await ok(s, {type: "save", destination: "/clean.ans"});
        await ok(s, {type: "place", x: 20, y: 0, bytes: [66]}); await ok(s, {type: "undo"});
        const before = context(s);
        for (const [i, colors] of [{from: 4, to: 12}, {from: 9, to: 9}, {from: 1, to: 2}].entries()) {
            await ok(s, begin(colors, i + 1)); await ok(s, end(false, i + 1));
            assert.deepEqual(context(s), before); assert.equal(s.snapshot().dirty, false); assert.equal(s.snapshot().canRedo, true);
            assert.equal(s.snapshot().inputFeedback.length, 0, "no-op fallback does not announce approximation");
        }
    });
}
const geometry = [
    ["Line", "outline", [2, 1], [4, 1], [82, 83, 84]],
    ["Line", "outline", [4, 3], [2, 1], [82, 163, 244]],
    ["Line", "outline", [2, 1], [2, 3], [82, 162, 242]],
    ["Rectangle", "outline", [2, 1], [4, 3], [82, 83, 84, 162, 164, 242, 243, 244]],
    ["Rectangle", "filled", [4, 3], [2, 1], [82, 83, 84, 162, 163, 164, 242, 243, 244]],
    ["Rectangle", "outline", [2, 1], [2, 3], [82, 162, 242]],
    ["Ellipse", "outline", [4, 3], [6, 4], [163, 164, 165, 242, 246, 323, 324, 325]],
    ["Ellipse", "filled", [4, 3], [2, 2], [163, 164, 165, 242, 243, 244, 245, 246, 323, 324, 325]],
    ["Ellipse", "outline", [0, 0], [2, 1], [2, 80, 81]],
    ["Ellipse", "filled", [0, 0], [2, 1], [0, 1, 2, 80, 81]],
    ["Ellipse", "outline", [2, 1], [2, 3], [2, 82, 162, 242]]
];
for (const [family, fill, origin, endpoint, indices] of geometry) test(`${family}/${fill} literal geometry ${origin} to ${endpoint}`, async () => {
    const {s, begin, update, end} = setup(family, fill), before = context(s), want = structuredClone(before);
    for (const i of indices) want.state.cells[i].bg = 2;
    await ok(s, begin({origin: {x: origin[0], y: origin[1]}, from: 0, to: 2}));
    await ok(s, update({x: endpoint[0], y: endpoint[1]})); await ok(s, end());
    assert.deepEqual(context(s), want);
});
for (const family of ["Line", "Rectangle", "Ellipse"]) {
    for (const action of ["cancel", "save", "saveAs", "exportPng", "undo", "redo", "setTypingColors", "open", "revert", "close", "prepareOpen", "revoke"]) {
        test(`${family} ${action} cancels held/released in-flight replacement without stale publication`, async t => {
            for (const released of [false, true]) {
                const {s, options, begin, update, end, notifications, saved, exported} = setup(family);
                await ok(s, {type: "save", destination: "/base.ans"});
                await ok(s, {type: "place", x: 20, y: 0, bytes: [66]}); const redone = context(s);
                await ok(s, {type: "undo"}); const before = context(s); options.openState = before.state;
                const initialFeedback = s.snapshot().inputFeedback, initialNotices = notifications.length, g = gate(t, options);
                const b = s.dispatch(begin({from: 0})); await g.reached(b);
                const u = s.dispatch(update({x: 6, y: 1})), c = released ? s.dispatch(end()) : Promise.resolve();
                let work;
                if (action === "cancel") work = s.dispatch(end(true));
                else if (action === "prepareOpen") work = s.prepareOpen("/base.ans", "ansi");
                else if (action === "revoke") { options.revoked = true; work = Promise.resolve(); }
                else work = s.dispatch({type: action, ...(action === "setTypingColors" ? {fg: 2, bg: 3} :
                    ["save", "saveAs"].includes(action) ? {destination: "/copy.ans"} : action === "open" ? {path: "/base.ans", kind: "ansi"} : {})});
                g.release(); await Promise.all([b, u, c, work]);
                assert.equal(s.snapshot().line, null);
                if (["open", "revert"].includes(action)) {
                    const reopened = context(s);
                    assertAnsiGrid(before.state.cells, reopened.state.cells);
                    assert.deepEqual({...reopened, state: {...reopened.state, cells: before.state.cells, source: before.state.source}}, before);
                } else assert.deepEqual(context(s), action === "redo" ? redone : before);
                assert.deepEqual(s.snapshot().inputFeedback, initialFeedback, "cancellation publishes no darkening/failure notice");
                assert.equal(notifications.slice(initialNotices).some(n => n.line?.render), false);
                for (const state of [...saved, ...exported]) assert.deepEqual(state, before.state);
                const after = context(s); await s.dispatch(end()); assert.deepEqual(context(s), after);
            }
        });
    }
    test(`${family} render failure discards candidate, retains Redo and reports family failure`, async () => {
        const {s, options, begin, update} = setup(family);
        await ok(s, {type: "place", x: 20, y: 0, bytes: [66]}); await ok(s, {type: "undo"});
        const before = context(s); await ok(s, begin({from: 0})); options.fail = true;
        assert.equal((await s.dispatch(update({x: 6, y: 1}))).ok, false);
        assert.deepEqual(context(s), before); assert.equal(s.snapshot().canRedo, true); assert.equal(s.snapshot().line, null);
        assert.equal(s.snapshot().inputFeedback.at(-1).diagnostics[0].code, `${family.toUpperCase()}_FAILED`);
    });
    test(`${family} stale identities and rectangle admission cannot bypass captured shape ownership`, async () => {
        const {s, begin, update, end} = setup(family), before = context(s);
        for (const extra of [{documentEpoch: 99}, {profileHash: "0".repeat(64)}, {lineId: 0}])
            assert.equal((await s.dispatch(begin(extra))).ok, false);
        await ok(s, {type: "selectAll"}); assert.equal((await s.dispatch(begin())).error.code, "RECTANGLE_ACTIVE"); await ok(s, {type: "deselect"});
        await ok(s, begin());
        assert.equal((await s.dispatch(update({x: 80, y: 1}))).ok, false);
        await ok(s, end(true)); assert.equal((await s.dispatch(begin())).ok, false);
        assert.deepEqual(context(s).state, before.state);
    });
}
test("Replace latest endpoint coalesces1000 updates and never publishes obsolete conversion", async t => {
    const {s, options, begin, update, end, renders, notifications} = setup(), before = context(s), g = gate(t, options);
    const b = s.dispatch(begin({from: 0})); await g.reached(b);
    const u = s.dispatch(update({x: 5, y: 1}));
    for (let i = 0; i < 1000; i++) await ok(s, update({x: i % 2 ? 3 : 9, y: 1}));
    const c = s.dispatch(end()); g.release(); await Promise.all([b, u, c]);
    const want = structuredClone(before);
    want.state.cells[82] = {owner: 82, bytes: [0xa2, 0x69], fg: 0, bg: 0, blink: false};
    want.state.cells[83] = {owner: 82, bytes: null, fg: 12, bg: 4, blink: false};
    assert.deepEqual(context(s), want); assert.equal(renders.length, 2);
    assert.equal(notifications.some(n => n.line?.render?.state.cells[85].fg === 12), false);
});
test("Replace full 80x300 filled candidate uses bounded batches and restores all helper/context state on shrink", {timeout: 120000}, async () => {
    const {s, options, begin, update, end} = setup("Rectangle", "filled");
    const {createBlank} = require("../../app/big5/model");
    options.openState = createBlank({columns: 80, rows: 300, profile: profile(), rendering: rendering()});
    await ok(s, {type: "open", path: "/large.ans", kind: "ansi"});
    const before = context(s); await ok(s, begin({origin: {x: 0, y: 0}, from: 0}));
    await ok(s, update({x: 79, y: 299}));
    const full = s.snapshot().line.render.state;
    for (let i = 0; i < 24000; i++) assert.deepEqual(full.cells[i], {owner: i - i % 2, bytes: i % 2 ? null : [0xa2, 0x69], fg: 12, bg: 4, blink: false});
    await ok(s, update({x: 0, y: 0})); await ok(s, end());
    assert.deepEqual(s.snapshot().state.cells.slice(2), before.state.cells.slice(2));
    await ok(s, {type: "undo"}); assert.deepEqual(context(s), before);
});
