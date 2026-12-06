const test = require("node:test");
const assert = require("node:assert/strict");
const {createSession} = require("../../app/big5/session");
const {profile, rendering} = require("./helpers");

function setup() {
    const p = profile(), options = {};
    const s = createSession({profile: p, rendering: rendering(), io: {async open() {
        if (!options.openState) throw Error("No injected project read");
        return {state: options.openState, blockedReasons: options.blockedReasons || []};
    }}, renderer: {async render() {
        if (options.fail) throw Error("injected render failure");
        if (options.gate) { options.started(); await options.gate; }
        return {canvases: []};
    }}});
    const encoded = bytes => ({type: "typeEncoded", bytes, profileHash: p.fingerprint, documentEpoch: s.snapshot().documentEpoch});
    return {s, p, options, encoded};
}
const context = s => { const {state, cursor, selection, rectangle} = s.snapshot(); return {state, cursor, selection, rectangle}; };
const point = (s, x) => s.dispatch({type: "moveCursor", action: {type: "point", x, y: 0}});

test("retired private-use bytes cannot be authored through encoded typing or direct placement", async () => {
    const {createProfile} = require("../../app/big5/profile");
    const data = require("./helpers").profileData();
    data.pairs["90fa"] = "\ue4e3";
    const p = createProfile(data);
    const s = createSession({profile: p, rendering: rendering(), renderer: {async render() { return {canvases: []}; }}});
    const before = context(s);
    for (const command of [
        {type: "typeEncoded", bytes: [0x90, 0xfa], profileHash: p.fingerprint, documentEpoch: s.snapshot().documentEpoch},
        {type: "place", x: 0, y: 0, bytes: [0x90, 0xfa]}
    ]) {
        assert.equal((await s.dispatch(command)).error?.code, "MISSING_GLYPH");
        assert.deepEqual(context(s), before);
    }
});
for (const mode of ["overwrite", "insert"]) test(`encoded aliases retain exact bytes, typing colours and one complete Undo in ${mode}`, async () => {
    const {s, encoded} = setup();
    await s.dispatch({type: "place", x: 0, y: 0, bytes: [164, 64], attrs: [{fg: 3, bg: 2, blink: false}, {fg: 4, bg: 1, blink: false}]});
    await s.dispatch({type: "setTypingColors", fg: 6, bg: 3});
    await s.dispatch({type: "setEditMode", mode});
    const before = context(s);
    assert.equal((await s.dispatch(encoded([162, 204]))).changed, true);
    assert.deepEqual(s.snapshot().state.cells.slice(0, 2).map(c => [c.bytes, c.fg, c.bg]), [[[162, 204], 6, 3], [null, 6, 3]]);
    assert.equal(s.snapshot().cursor.x, 2);
    const after = context(s);
    await s.dispatch({type: "undo"}); assert.deepEqual(context(s), before);
    await s.dispatch({type: "redo"}); assert.deepEqual(context(s), after);
    await point(s, 0);
    assert.equal((await s.dispatch(encoded([164, 81]))).ok, true);
    assert.deepEqual(s.snapshot().state.cells[0].bytes, [164, 81]);
});

test("encoded ASCII clears split continuation with original attrs; edge refusal and no-op retain redo", async () => {
    const {s, encoded} = setup();
    await s.dispatch({type: "place", x: 0, y: 0, bytes: [164, 64], attrs: [{fg: 3, bg: 2, blink: false}, {fg: 4, bg: 1, blink: false}]});
    const before = context(s);
    assert.equal((await s.dispatch(encoded([65]))).ok, true);
    assert.deepEqual(s.snapshot().state.cells.slice(0, 2).map(c => [c.bytes, c.fg, c.bg]), [[[65], 7, 0], [[32], 4, 1]]);
    await s.dispatch({type: "undo"}); assert.deepEqual(context(s), before);
    await point(s, 79);
    const edge = context(s);
    const refused = await s.dispatch(encoded([162, 204]));
    assert.equal(refused.changed, false); assert.equal(refused.diagnostics[0].code, "CHARACTER_WONT_FIT");
    assert.deepEqual(context(s), edge); assert.equal(s.snapshot().canRedo, true);
    await point(s, 10); assert.equal((await s.dispatch(encoded([32]))).changed, false);
    assert.equal(s.snapshot().canRedo, true);
});

test("encoded payload validation rejects extra fields, accessors, sparse/named arrays and stale identities atomically", async () => {
    const {s, encoded} = setup();
    const sparse = new Array(2); sparse[0] = 164;
    const named = [65]; named.extra = true;
    const accessor = [65]; Object.defineProperty(accessor, "0", {get() { throw Error("getter must not run"); }, enumerable: true});
    const hidden = encoded([65]); Object.defineProperty(hidden, "extra", {value: true});
    const getter = encoded([65]); Object.defineProperty(getter, "bytes", {get() { throw Error("getter must not run"); }, enumerable: true});
    const modeGetter = encoded([65]); Object.defineProperty(modeGetter, "mode", {get() { throw Error("getter must not run"); }, enumerable: true});
    const hiddenMode = encoded([65]); Object.defineProperty(hiddenMode, "mode", {value: "overwrite"});
    for (const cmd of [encoded([]), encoded([0]), encoded([256]), encoded([164, 32]), encoded([129, 64]), encoded(sparse), encoded(named), encoded(accessor),
        {...encoded([65]), extra: 1}, hidden, getter, modeGetter, hiddenMode,
        ...[undefined, null, "insert", false, {}].map(mode => ({...encoded([65]), mode})),
        {...encoded([65]), profileHash: "0".repeat(64)}, {...encoded([65]), documentEpoch: -1}]) {
        const before = s.snapshot(), result = await s.dispatch(cmd);
        assert.equal(result.ok, false); assert.deepEqual(s.snapshot(), before);
        assert.notEqual(result.error.message, "getter must not run");
    }
});

test("dispatch captures bytes before queued execution and render failure retains exact history", async t => {
    const {s, encoded, options} = setup();
    let release, started;
    options.gate = new Promise(resolve => { release = resolve; }); t.after(() => release());
    const reached = new Promise(resolve => { started = resolve; }); options.started = started;
    const first = s.dispatch({type: "commitText", text: "A", documentEpoch: 0}); await reached;
    const cmd = encoded([162, 204]), next = s.dispatch(cmd);
    cmd.bytes[0] = 164; cmd.bytes[1] = 81; cmd.profileHash = "0".repeat(64);
    release(); options.gate = null;
    assert.equal((await first).ok, true); assert.equal((await next).ok, true);
    assert.deepEqual(s.snapshot().state.cells[1].bytes, [162, 204]);
    const before = s.snapshot(); options.fail = true;
    assert.equal((await s.dispatch(encoded([66]))).ok, false); assert.deepEqual(s.snapshot(), before);
});

test("rectangle, preview and closed sessions refuse encoded typing without mutation", async () => {
    const {s, encoded} = setup();
    await s.dispatch({type: "selectAll"});
    const before = s.snapshot();
    assert.equal((await s.dispatch(encoded([65]))).error.code, "RECTANGLE_ACTIVE"); assert.deepEqual(s.snapshot(), before);
    await s.dispatch({type: "beginCopyBlock"}); const preview = s.snapshot();
    assert.equal((await s.dispatch(encoded([65]))).error.code, "PREVIEW_ACTIVE"); assert.deepEqual(s.snapshot(), preview);
    await s.dispatch({type: "close"}); const closed = s.snapshot();
    assert.equal((await s.dispatch(encoded([65]))).error.code, "SESSION_CLOSED"); assert.deepEqual(s.snapshot(), closed);
});

test("pending canceled Open refuses encoded receipt and retains the original document context", async t => {
    const {s, encoded, options} = setup(); options.openState = s.snapshot().state;
    await s.dispatch(encoded([65]));
    let release, entered;
    options.gate = new Promise(resolve => { release = resolve; }); t.after(() => release());
    const reached = new Promise(resolve => { entered = resolve; }); options.started = entered;
    const before = s.snapshot(), opening = s.dispatch({type: "open", kind: "project", path: "/injected-project.mb5", confirm: async () => "cancel"});
    await reached;
    assert.equal((await s.dispatch(encoded([162, 204]))).error.code, "SESSION_BUSY");
    assert.deepEqual(s.snapshot(), before); release(); options.gate = null;
    assert.equal((await opening).canceled, true); assert.deepEqual(s.snapshot(), before);
});

test("blocked project refuses encoded input before resource recovery", async () => {
    const {s, encoded, options} = setup(); options.openState = s.snapshot().state; options.blockedReasons = ["PROFILE_MISMATCH"];
    assert.equal((await s.dispatch({type: "open", kind: "project", path: "/injected-project.mb5"})).ok, true);
    const before = s.snapshot();
    assert.equal((await s.dispatch(encoded([65]))).error.code, "SESSION_BLOCKED"); assert.deepEqual(s.snapshot(), before);
});
