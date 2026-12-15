const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const {createSession} = require("../../app/big5/session");
const {createProjectIO} = require("../../app/big5/project-io");
const {createBlank} = require("../../app/big5/model");
const {applyOperation} = require("../../app/big5/operations");
const {createProfile} = require("../../app/big5/profile");
const {profile, profileData, rendering} = require("./helpers");

async function setup(t, options = {}) {
    const p = options.profile || profile(), r = rendering();
    const dir = await fs.mkdtemp("/tmp/opencode/moeb5-session-editing-");
    t.after(() => fs.rm(dir, {recursive: true, force: true}));
    const bundle = {profile: p, rendering: r, renderer: {glyphStatus: () => ({available: true}), async render() {
        if (options.failRender) throw Error("injected render failure");
        if (options.renderGate) { options.renderStarted(); await options.renderGate; }
        return {canvases: []};
    }}};
    const realIO = createProjectIO({fs, resolveResources: async () => ({profile: p,
        font: {fontHash: r.fontHash, faceIndex: 0}, runtimeFingerprint: r.runtimeFingerprint})});
    let state = createBlank({columns: 6, rows: 2, profile: p, rendering: r});
    for (const command of [
        {type: "place", x: 0, y: 0, bytes: [88], attrs: [{fg: 2, bg: 0, blink: false}]},
        {type: "place", x: 1, y: 0, bytes: [0xa4, 0x40], attrs: [{fg: 3, bg: 2, blink: false}, {fg: 4, bg: 1, blink: false}]},
        {type: "place", x: 3, y: 0, bytes: [89], attrs: [{fg: 5, bg: 4, blink: false}]},
        {type: "place", x: 4, y: 0, bytes: [0xa4, 0x51], attrs: [{fg: 8, bg: 5, blink: false}, {fg: 9, bg: 6, blink: !!options.resizeBlink}]},
        {type: "place", x: 2, y: 1, bytes: [90], attrs: [{fg: 10, bg: 1, blink: false}]}
    ]) state = applyOperation(state, command, p).state;
    const file = path.join(dir, "fixture.mb5");
    await realIO.save({state, profile: p, destination: file});
    const s = createSession({defaultBundle: bundle, io: options.io || realIO,
        ...(options.resolveBundle ? {resolveBundle: options.resolveBundle} : {})});
    assert.equal((await s.dispatch({type: "open", kind: "project", path: file})).ok, true);
    return {s, file, dir, options, bundle, realIO};
}
const context = s => { const {state, cursor, selection} = s.snapshot(); return {state, cursor, selection}; };
const point = (s, x, y = 0) => s.dispatch({type: "moveCursor", action: {type: "point", x, y}});
const text = (s, value, epoch = s.snapshot().documentEpoch) => s.dispatch({type: "commitText", text: value, documentEpoch: epoch});
const cells = s => s.snapshot().state.cells.map(c => [c.bytes, c.fg, c.bg]);
const resize = (s, columns, rows) => s.dispatch({type: "resizeCanvas", columns, rows});

test("resize is one edit and Undo restores exact cut artwork and editor context", async t => {
    const {s} = await setup(t, {resizeBlink: true});
    await point(s, 5, 1);
    await s.dispatch({type: "selectRectangle", anchor: {x: 4, y: 0}, focus: {x: 5, y: 1}});
    const before = s.snapshot();
    assert.equal((await resize(s, 5, 1)).changed, true);
    const after = s.snapshot();
    assert.deepEqual(after.state.cells[4], {owner: 4, bytes: [32], fg: 7, bg: 0, blink: false});
    assert.deepEqual(after.cursor, {x: 4, y: 0, preferredX: 4});
    assert.equal(after.rectangle, null);
    assert.equal(after.dirty, true);
    assert.equal(after.documentEpoch, before.documentEpoch);
    assert.equal(after.projectPath, before.projectPath);
    await s.dispatch({type: "undo"});
    assert.deepEqual(s.snapshot().state, before.state);
    assert.equal(s.snapshot().state.cells[5].blink, true);
    assert.deepEqual(s.snapshot().rectangle, before.rectangle);
    assert.deepEqual(s.snapshot().cursor, before.cursor);
    assert.equal(s.snapshot().dirty, false);
    await s.dispatch({type: "redo"});
    assert.deepEqual(s.snapshot().state, after.state);
    assert.equal(s.snapshot().rectangle, null);
});

test("invalid, no-op, and failed-render resize preserve artwork and the redo branch", async t => {
    const options = {};
    const {s} = await setup(t, options);
    await s.dispatch({type: "place", x: 0, y: 1, bytes: [65]});
    await s.dispatch({type: "undo"});
    const before = s.snapshot().state;
    assert.equal(s.snapshot().canRedo, true);
    assert.equal((await resize(s, 6, 2)).changed, false);
    assert.equal((await resize(s, 301, 2)).error.code, "INVALID_STATE");
    options.failRender = true;
    assert.match((await resize(s, 4, 1)).error.message, /injected render failure/);
    assert.equal(s.snapshot().state, before);
    assert.equal(s.snapshot().dirty, false);
    assert.equal(s.snapshot().canRedo, true);
});

test("typing at the last pair on a maximum-size canvas supports Undo and Redo", async t => {
    const {s} = await setup(t);
    assert.equal((await resize(s, 300, 1000)).ok, true);
    assert.equal((await point(s, 298, 999)).ok, true);
    const typed = await text(s, "一");
    assert.equal(typed.ok, true, typed.error?.message);
    assert.deepEqual(s.snapshot().state.cells.slice(-2), [
        {owner: 299_998, bytes: [0xa4, 0x40], fg: 7, bg: 0, blink: false},
        {owner: 299_998, bytes: null, fg: 7, bg: 0, blink: false}
    ]);
    assert.equal((await s.dispatch({type: "undo"})).ok, true);
    assert.deepEqual(s.snapshot().state.cells.at(-1).bytes, [32]);
    assert.equal((await s.dispatch({type: "redo"})).ok, true);
    assert.equal(s.snapshot().state.cells.at(-1).bytes, null);
});

test("drawing gesture admissions reach the new lower-right cell", async t => {
    const mapping = profile();
    let lookups = 0;
    const counted = Object.freeze({...mapping, lookup(bytes) { lookups++; return mapping.lookup(bytes); }});
    const {s} = await setup(t, {profile: counted});
    assert.equal((await resize(s, 300, 1000)).ok, true);
    const {documentEpoch, state} = s.snapshot();
    const identity = {documentEpoch, profileHash: state.profileHash};
    const origin = {x: 298, y: 999}, endpoint = {x: 299, y: 999};
    async function dispatch(command) {
        const result = await s.dispatch({...identity, ...command});
        assert.equal(result.ok, true, JSON.stringify(result.error));
    }
    await dispatch({type: "beginFreehand", strokeId: 1, origin, bytes: [65], fg: 9, bg: 0});
    const calls = lookups;
    for (let i = 0; i < 3; i++) assert.equal(s.snapshot().dirty, true);
    assert.equal(lookups, calls, "reading one immutable live edit must not validate the grid again");
    await dispatch({type: "extendFreehand", strokeId: 1, targets: [endpoint]});
    await dispatch({type: "endFreehand", strokeId: 1});
    assert.deepEqual(s.snapshot().state.cells.at(-1).bytes, [65]);
    await dispatch({type: "beginColorize", strokeId: 2, origin: endpoint, paintFg: true, paintBg: false, fg: 12, bg: 0});
    await dispatch({type: "endColorize", strokeId: 2});
    assert.equal(s.snapshot().state.cells.at(-1).fg, 12);
    for (const [i, family] of ["Line", "Rectangle", "Ellipse"].entries()) {
        const lineId = i + 1;
        await dispatch({type: `begin${family}`, lineId, mode: "character", origin, bytes: [66 + i], fg: 10, bg: 0,
            ...(i ? {fill: "filled"} : {})});
        await dispatch({type: `update${family}`, lineId, endpoint});
        await dispatch({type: `commit${family}`, lineId});
        assert.deepEqual(s.snapshot().state.cells.at(-1).bytes, [66 + i]);
    }
});

test("resize rejects a floating block without changing its preview or artwork", async t => {
    const {s} = await setup(t);
    await s.dispatch({type: "selectRectangle", anchor: {x: 1, y: 0}, focus: {x: 2, y: 0}});
    assert.equal((await s.dispatch({type: "beginCopyBlock"})).ok, true);
    const before = s.snapshot();
    assert.equal((await resize(s, 4, 1)).error.code, "PREVIEW_ACTIVE");
    assert.equal(s.snapshot().preview, before.preview);
    assert.equal(s.snapshot().state, before.state);
});

test("resize refuses artwork changed by an earlier queued edit", async t => {
    const options = {};
    const {s} = await setup(t, options);
    let release;
    options.renderGate = new Promise(resolve => { release = resolve; });
    t.after(() => release());
    const started = new Promise(resolve => { options.renderStarted = resolve; });
    const edit = s.dispatch({type: "place", x: 0, y: 1, bytes: [65]});
    await started;
    const resizeRequest = resize(s, 4, 1);
    release();
    options.renderGate = null;
    assert.equal((await edit).ok, true);
    assert.equal((await resizeRequest).error?.code, "STALE_RESIZE");
    assert.equal(s.snapshot().state.columns, 6);
    assert.deepEqual(s.snapshot().state.cells[6].bytes, [65]);
});

test("bank click overwrite preserves typing mode, advances by width and stops at row edge with undo/redo", async t => {
    const {s} = await setup(t);
    await s.dispatch({type: "setEditMode", mode: "insert"});
    await s.dispatch({type: "setTypingColors", fg: 12, bg: 3});
    const click = bytes => s.dispatch({type: "typeEncoded", bytes, mode: "overwrite", profileHash: s.snapshot().state.profileHash, documentEpoch: s.snapshot().documentEpoch});
    const before = context(s);
    assert.equal((await click([65])).ok, true);
    assert.deepEqual(s.snapshot().state.cells[0].bytes, [65]);
    assert.deepEqual(s.snapshot().state.cells[1].bytes, [164, 64], "Overwrite does not shift the following character");
    assert.equal(s.snapshot().cursor.x, 1);
    assert.equal(s.snapshot().editMode, "insert");
    assert.equal((await click([164, 64])).ok, true);
    assert.equal(s.snapshot().cursor.x, 3);
    assert.deepEqual(s.snapshot().state.cells.slice(1, 3).map(c => [c.fg, c.bg]), [[12, 3], [12, 3]]);
    await s.dispatch({type: "undo"}); await s.dispatch({type: "undo"});
    assert.deepEqual(context(s), before);
    await s.dispatch({type: "redo"}); await s.dispatch({type: "redo"});
    assert.equal(s.snapshot().cursor.x, 3);
    await point(s, 4, 1);
    assert.equal((await click([164, 64])).ok, true);
    assert.deepEqual(s.snapshot().cursor, {x: 4, y: 1, preferredX: 4});
    await point(s, 3, 1); await click([65]); await click([65]); await click([65]);
    assert.equal(s.snapshot().cursor.x, 5);
    const edge = context(s);
    assert.equal((await click([164, 64])).ok, true);
    assert.deepEqual(context(s), edge, "Two-cell glyph cannot fit at the last cell");
    await click([66]);
    assert.equal(s.snapshot().cursor.x, 5);
    assert.equal(s.snapshot().cursor.y, 1);
});

test("ordinary point snaps continuation with half zero; preferred column survives vertical movement", async t => {
    const {s} = await setup(t);
    assert.deepEqual(s.snapshot().typingColors, {fg: 7, bg: 0});
    assert.equal(s.snapshot().editMode, "overwrite");
    assert.equal((await point(s, 2)).ok, true);
    assert.deepEqual(s.snapshot().cursor, {x: 1, y: 0, preferredX: 2});
    assert.deepEqual(s.snapshot().selection, {x: 1, y: 0, half: 0});
    await s.dispatch({type: "moveCursor", action: {type: "down"}});
    assert.deepEqual(s.snapshot().cursor, {x: 2, y: 1, preferredX: 2});
    await s.dispatch({type: "navigate", dx: 0, dy: -1});
    assert.deepEqual(s.snapshot().cursor, {x: 1, y: 0, preferredX: 2});
    await s.dispatch({type: "navigate", dx: 1});
    assert.deepEqual(s.snapshot().cursor, {x: 3, y: 0, preferredX: 3});
    await s.dispatch({type: "moveCursor", action: {type: "end"}});
    assert.deepEqual(s.snapshot().cursor, {x: 4, y: 0, preferredX: 4});
    await s.dispatch({type: "moveCursor", action: {type: "home"}});
    assert.deepEqual(s.snapshot().cursor, {x: 0, y: 0, preferredX: 0});
    await s.dispatch({type: "select", x: 2, y: 0});
    assert.deepEqual(s.snapshot().selection, {x: 1, y: 0, half: 1});
    await point(s, 5, 1);
    const before = context(s);
    const result = await s.dispatch({type: "enterText"});
    assert.deepEqual(context(s), before);
    assert.deepEqual(result.diagnostics, [{code: "BOTTOM_TRUNCATION", x: 5, y: 1}]);
});

test("overwrite clears the other split half with its own attrs and records complete undo/redo context", async t => {
    const {s} = await setup(t);
    await point(s, 1);
    await s.dispatch({type: "setTypingColors", fg: 6, bg: 3});
    const before = context(s);
    const result = await text(s, "A");
    assert.equal(result.ok, true); assert.equal(result.originalText, "A");
    assert.deepEqual(cells(s).slice(1, 3), [[[65], 6, 3], [[32], 4, 1]]);
    const after = context(s);
    assert.deepEqual(after.cursor, {x: 2, y: 0, preferredX: 2});
    await point(s, 5, 1); await s.dispatch({type: "undo"});
    assert.deepEqual(context(s), before);
    await point(s, 3, 1); await s.dispatch({type: "redo"});
    assert.deepEqual(context(s), after);
    assert.deepEqual(s.snapshot().typingColors, {fg: 6, bg: 3});
});

test("insert loses an edge pair whole; delete and backspace shift row-local independent attrs", async t => {
    const {s} = await setup(t);
    await point(s, 1); await s.dispatch({type: "setTypingColors", fg: 6, bg: 3});
    await s.dispatch({type: "setEditMode", mode: "insert"});
    assert.equal((await text(s, "A")).ok, true);
    assert.deepEqual(cells(s).slice(0, 6), [[[88], 2, 0], [[65], 6, 3], [[164, 64], 3, 2], [null, 4, 1], [[89], 5, 4], [[32], 6, 3]]);
    await s.dispatch({type: "undo"});
    await s.dispatch({type: "deleteText"});
    assert.deepEqual(cells(s).slice(0, 6), [[[88], 2, 0], [[89], 5, 4], [[164, 81], 8, 5], [null, 9, 6], [[32], 6, 3], [[32], 6, 3]]);
    assert.deepEqual(cells(s)[8], [[90], 10, 1]);
    await s.dispatch({type: "undo"}); await point(s, 3);
    await s.dispatch({type: "backspaceText"});
    assert.deepEqual(cells(s).slice(0, 6), [[[88], 2, 0], [[89], 5, 4], [[164, 81], 8, 5], [null, 9, 6], [[32], 6, 3], [[32], 6, 3]]);
    assert.deepEqual(s.snapshot().cursor, {x: 1, y: 0, preferredX: 1});
});

test("whole batch is one undo; controls and unsupported text produce retained immutable feedback", async t => {
    const {s} = await setup(t); await point(s, 0, 1);
    const before = context(s), source = s.snapshot().state.source;
    assert.equal((await text(s, "AB一")).ok, true);
    assert.deepEqual(cells(s).slice(6, 10), [[[65], 7, 0], [[66], 7, 0], [[164, 64], 7, 0], [null, 7, 0]]);
    await s.dispatch({type: "undo"}); assert.deepEqual(context(s), before); assert.equal(s.snapshot().canUndo, false);
    const rejected = await text(s, "A\nB");
    assert.equal(rejected.ok, false);
    assert.deepEqual(rejected.diagnostics, [{code: "CONTROL_INPUT_REJECTED", tokenIndex: 1, original: "\n"}]);
    assert.deepEqual(context(s), before); assert.equal(s.snapshot().canRedo, true);
    const substituted = await text(s, "🙂"); assert.equal(substituted.ok, true);
    assert.deepEqual(cells(s)[6], [[63], 7, 0]);
    assert.deepEqual(substituted.diagnostics, [{code: "SUBSTITUTED_INPUT", tokenIndex: 0, original: "🙂", x: 0, y: 1}]);
    assert.deepEqual(s.snapshot().inputFeedback.map(f => [f.id, f.originalText]), [[1, "A\nB"], [2, "🙂"]]);
    assert.ok(Object.isFrozen(s.snapshot().inputFeedback[0].diagnostics));
    assert.deepEqual(s.snapshot().state.source, source);
    await s.dispatch({type: "dismissInputFeedback"}); assert.deepEqual(s.snapshot().inputFeedback, []);
    await s.dispatch({type: "reportInputFeedback", code: "IME_NOT_ENABLED"});
    assert.deepEqual(s.snapshot().inputFeedback, [{id: 3, diagnostics: [{code: "IME_NOT_ENABLED"}]}]);
    assert.equal((await s.dispatch({type: "reportInputFeedback", code: "invented"})).ok, false);
    await s.dispatch({type: "reportInputFeedback", code: "INPUT_ROUTE_DISABLED"});
    assert.equal(s.snapshot().inputFeedback[1].id, 4);
});

test("no-op input, empty text, settings and navigation preserve redo and warnings on no-op remain visible", async t => {
    const {s} = await setup(t);
    assert.equal((await resize(s, 6, 3)).changed, true);
    await point(s, 0, 1);
    await text(s, "A"); await s.dispatch({type: "undo"});
    await text(s, "");
    assert.equal((await text(s, " ")).changed, false);
    await s.dispatch({type: "setTypingColors", fg: 7, bg: 0});
    await s.dispatch({type: "setEditMode", mode: "insert"});
    await point(s, 1, 2);
    await s.dispatch({type: "enterText"});
    assert.equal(s.snapshot().canRedo, true);
    await point(s, 5, 1);
    assert.equal((await text(s, "一")).changed, false);
    assert.equal(s.snapshot().canRedo, true);
    assert.equal(s.snapshot().inputFeedback.length, 2);
    await s.dispatch({type: "redo"}); assert.deepEqual(cells(s)[6], [[65], 7, 0]);
});

for (const operation of ["edit", "undo", "redo"]) test(`render failure on ${operation} retains complete snapshot and stack targets`, async t => {
    const {s, options} = await setup(t); await point(s, 1);
    if (operation !== "edit") await text(s, "A");
    if (operation === "redo") await s.dispatch({type: "undo"});
    const before = s.snapshot(); options.failRender = true;
    const result = await (operation === "edit" ? text(s, "B") : s.dispatch({type: operation}));
    assert.equal(result.ok, false); assert.deepEqual(s.snapshot(), before);
    options.failRender = false;
    assert.equal((await (operation === "edit" ? text(s, "B") : s.dispatch({type: operation}))).ok, true);
});

test("legacy operations preserve independent valid contexts and snap a newly covered owner", async t => {
    const {s} = await setup(t);
    await s.dispatch({type: "select", x: 2, y: 0});
    const before = context(s);
    assert.equal((await s.dispatch({type: "colors", x: 2, y: 0, target: "right", fg: 14, bg: 6})).ok, true);
    assert.deepEqual(s.snapshot().cursor, before.cursor); assert.deepEqual(s.snapshot().selection, before.selection);
    assert.equal((await s.dispatch({type: "replace", x: 1, y: 0, bytes: [0xa4, 0x51]})).ok, true);
    assert.deepEqual(s.snapshot().selection, before.selection);
    await point(s, 5, 1);
    assert.equal((await s.dispatch({type: "place", x: 4, y: 1, bytes: [0xa4, 0x40]})).ok, true);
    assert.deepEqual(s.snapshot().cursor, {x: 4, y: 1, preferredX: 5});
    assert.deepEqual(s.snapshot().selection, {x: 4, y: 1, half: 0});
    await s.dispatch({type: "undo"}); assert.deepEqual(s.snapshot().cursor, {x: 5, y: 1, preferredX: 5});
});

test("ordered settings are captured when queued typing executes and bad actions/settings are atomic", async t => {
    const {s} = await setup(t); await point(s, 0, 1);
    const commands = [s.dispatch({type: "setTypingColors", fg: 6, bg: 3}), text(s, "A"),
        s.dispatch({type: "setTypingColors", fg: 12, bg: 2}), text(s, "B")];
    assert.ok((await Promise.all(commands)).every(r => r.ok));
    assert.deepEqual(cells(s).slice(6, 8), [[[65], 6, 3], [[66], 12, 2]]);
    const before = s.snapshot();
    for (const command of [{type: "setTypingColors", fg: 16, bg: 0}, {type: "setTypingColors", fg: 1, bg: 16},
        {type: "setEditMode", mode: "Insert"}, {type: "moveCursor", action: {type: "point", x: 1.5, y: 0}},
        {type: "moveCursor", action: {type: "left", x: 0}}, {type: "navigate", dx: 1, dy: 1},
        {type: "paste", tokens: []}]) {
        assert.equal((await s.dispatch(command)).ok, false); assert.deepEqual(s.snapshot(), before);
    }
});

test("activation epoch/reset and cancellation/failure preserve settings, feedback and context", async t => {
    const {s, file, options} = await setup(t); const epoch = s.snapshot().documentEpoch;
    await point(s, 0, 1); await s.dispatch({type: "setTypingColors", fg: 6, bg: 3});
    await s.dispatch({type: "setEditMode", mode: "insert"}); await text(s, "🙂");
    const before = s.snapshot();
    assert.equal((await s.dispatch({type: "open", kind: "project", path: file, confirm: async () => "cancel"})).canceled, true);
    assert.deepEqual(s.snapshot(), before);
    options.failRender = true;
    assert.equal((await s.dispatch({type: "open", kind: "project", path: file, confirm: async () => "discard"})).ok, false);
    assert.deepEqual(s.snapshot(), before); options.failRender = false;
    assert.equal((await s.dispatch({type: "open", kind: "project", path: file, confirm: async () => "discard"})).ok, true);
    assert.equal(s.snapshot().documentEpoch, epoch + 1); assert.equal(s.snapshot().editMode, "overwrite");
    assert.deepEqual(s.snapshot().typingColors, {fg: 6, bg: 3}); assert.deepEqual(s.snapshot().inputFeedback, []);
    assert.deepEqual(s.snapshot().cursor, {x: 0, y: 0, preferredX: 0}); assert.equal(s.snapshot().canUndo, false);
    const activated = s.snapshot(); assert.equal((await text(s, "A", epoch)).error.code, "STALE_INPUT");
    assert.deepEqual(s.snapshot(), activated);
    await s.dispatch({type: "reportInputFeedback", code: "IME_NOT_ENABLED"}); assert.equal(s.snapshot().inputFeedback[0].id, 2);
});

test("save captures written editor checkpoint during later typing, and undo reaches that checkpoint", async t => {
    const {s, file, realIO} = await setup(t);
    let release, reached; const gate = new Promise(resolve => { release = resolve; }); t.after(() => release());
    const started = new Promise(resolve => { reached = resolve; });
    const delayedIO = {...realIO, async save(command) { reached(); await gate; return realIO.save(command); }};
    const other = createSession({profile: profile(), rendering: rendering(), renderer: {async render() { return {}; }}, io: delayedIO});
    await other.dispatch({type: "open", kind: "project", path: file}); await point(other, 0, 1);
    await text(other, "A"); const written = context(other);
    const saving = other.dispatch({type: "save"}); await started;
    await text(other, "B"); const later = context(other); release();
    assert.equal((await saving).ok, true); assert.deepEqual(context(other), later); assert.equal(other.snapshot().dirty, true);
    assert.deepEqual((await realIO.open(file)).state, written.state);
    await other.dispatch({type: "undo"}); assert.deepEqual(context(other), written); assert.equal(other.snapshot().dirty, false);
    await other.dispatch({type: "redo"}); assert.equal(other.snapshot().dirty, true);
    assert.equal(s.snapshot().dirty, false);
});

test("blocked projects retain document and protect editing/settings until validated recovery", async t => {
    const {file, bundle, realIO} = await setup(t);
    const unresolved = createProjectIO({fs, resolveResources: async () => null});
    const s = createSession({defaultBundle: bundle, io: unresolved});
    assert.equal((await s.dispatch({type: "open", kind: "project", path: file})).ok, true);
    const before = s.snapshot();
    for (const command of [{type: "commitText", text: "A", documentEpoch: before.documentEpoch},
        {type: "setTypingColors", fg: 6, bg: 3}, {type: "setEditMode", mode: "insert"},
        {type: "deleteText"}, {type: "backspaceText"}, {type: "enterText"}]) {
        assert.equal((await s.dispatch(command)).error.code, "SESSION_BLOCKED"); assert.deepEqual(s.snapshot(), before);
    }
    assert.equal((await s.dispatch({type: "resolveResources", bundle})).ok, true);
    assert.deepEqual(s.snapshot().state, before.state); assert.equal(s.snapshot().dirty, false); assert.equal(s.snapshot().canUndo, false);
    await text(s, "A"); assert.deepEqual(cells(s)[0], [[65], 7, 0]);
    assert.deepEqual((await realIO.open(file)).state, before.state);
});

test("reverse lookup follows the activated profile rather than the default", async t => {
    const first = profile(); const data = profileData(); data.pairs.a440 = "乙"; data.pairs.a451 = "一";
    const second = createProfile({...data, id: "second"});
    const {s, dir, bundle} = await setup(t, {profile: first});
    const otherBundle = {...bundle, profile: second};
    const file = path.join(dir, "second.mb5");
    const io = createProjectIO({fs, resolveResources: async () => ({profile: second, font: {fontHash: bundle.rendering.fontHash, faceIndex: 0}, runtimeFingerprint: bundle.rendering.runtimeFingerprint})});
    await io.save({state: createBlank({columns: 6, rows: 2, profile: second, rendering: bundle.rendering}), profile: second, destination: file});
    const switched = createSession({defaultBundle: bundle, resolveBundle: async state => state.profileHash === first.fingerprint ? bundle : otherBundle, io});
    await switched.dispatch({type: "open", kind: "project", path: file});
    assert.equal((await text(switched, "一")).ok, true); assert.deepEqual(cells(switched)[0][0], [164, 81]);
    await point(s, 0, 1); await text(s, "一"); assert.deepEqual(cells(s)[6][0], [164, 64]);
});

test("pending text render exposes neither new document nor history and queues ordered context updates", async t => {
    const {s, options} = await setup(t); await point(s, 0, 1);
    let release, reached;
    options.renderGate = new Promise(resolve => { release = resolve; }); t.after(() => release());
    const started = new Promise(resolve => { reached = resolve; }); options.renderStarted = reached;
    const before = s.snapshot(), pending = text(s, "AB"); await started;
    assert.deepEqual(s.snapshot(), before);
    const movement = point(s, 5, 1), settings = s.dispatch({type: "setTypingColors", fg: 6, bg: 3});
    assert.deepEqual(s.snapshot(), before); release(); options.renderGate = null;
    assert.equal((await pending).changed, true); assert.equal((await movement).ok, true); await settings;
    assert.deepEqual(s.snapshot().cursor, {x: 5, y: 1, preferredX: 5});
    await s.dispatch({type: "undo"}); assert.deepEqual(context(s), context({snapshot: () => before}));
    assert.deepEqual(s.snapshot().typingColors, {fg: 6, bg: 3});
});

test("new commands obey destructive busy and closed gates without changing the active snapshot", async t => {
    const {s, file, options} = await setup(t);
    let release, reached;
    options.renderGate = new Promise(resolve => { release = resolve; }); t.after(() => release());
    const started = new Promise(resolve => { reached = resolve; }); options.renderStarted = reached;
    const before = s.snapshot(), opening = s.dispatch({type: "open", kind: "project", path: file}); await started;
    const commands = [{type: "moveCursor", action: {type: "home"}},
        {type: "commitText", text: "A", documentEpoch: before.documentEpoch},
        {type: "deleteText"}, {type: "backspaceText"}, {type: "enterText"},
        {type: "setTypingColors", fg: 6, bg: 3}, {type: "setEditMode", mode: "insert"},
        {type: "dismissInputFeedback"}, {type: "reportInputFeedback", code: "IME_NOT_ENABLED"}];
    for (const command of commands) {
        assert.equal((await s.dispatch(command)).error.code, "SESSION_BUSY"); assert.deepEqual(s.snapshot(), before);
    }
    release(); options.renderGate = null; assert.equal((await opening).ok, true);
    assert.equal((await s.dispatch({type: "close"})).closed, true); const closed = s.snapshot();
    for (const command of commands) {
        assert.equal((await s.dispatch(command)).error.code, "SESSION_CLOSED"); assert.deepEqual(s.snapshot(), closed);
    }
});

test("substitution warnings are appended even for unchanged documents and settings never sample split attrs", async t => {
    const {s} = await setup(t); await point(s, 0, 1); await text(s, "?");
    await point(s, 0, 1); const before = context(s);
    const result = await text(s, "🙂"); assert.equal(result.changed, false);
    assert.deepEqual(s.snapshot().state, before.state); assert.equal(s.snapshot().inputFeedback[0].originalText, "🙂");
    await s.dispatch({type: "select", x: 2, y: 0});
    await s.dispatch({type: "colors", x: 1, y: 0, target: "split", attrs: [{fg: 15, bg: 7}, {fg: 14, bg: 6}]});
    assert.deepEqual(s.snapshot().typingColors, {fg: 7, bg: 0});
    await text(s, "B"); assert.deepEqual(cells(s).slice(1, 3), [[[66], 7, 0], [[32], 14, 6]]);
});

test("failed save preserves complete editor context and history; saved checkpoint after undo remains valid", async t => {
    const {s, file, dir} = await setup(t); await point(s, 0, 1);
    await text(s, "A"); await text(s, "B"); await s.dispatch({type: "undo"});
    const before = s.snapshot();
    assert.equal((await s.dispatch({type: "saveAs", destination: path.join(dir, "missing", "fail.mb5")})).ok, false);
    assert.deepEqual(s.snapshot(), before);
    assert.equal((await s.dispatch({type: "save", destination: file})).ok, true);
    assert.deepEqual(context(s), context({snapshot: () => before})); assert.equal(s.snapshot().dirty, false); assert.equal(s.snapshot().canRedo, true);
    await s.dispatch({type: "redo"}); assert.equal(s.snapshot().dirty, true);
    await s.dispatch({type: "undo"}); assert.equal(s.snapshot().dirty, false);
});
