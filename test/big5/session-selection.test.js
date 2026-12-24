const test = require("node:test");
const assert = require("node:assert/strict");
const {createSession} = require("../../app/big5/session");
const {createBlank} = require("../../app/big5/model");
const {applyOperation} = require("../../app/big5/operations");
const {encodeAnsi} = require("../../app/big5/ansi-write");
const {profile, rendering} = require("./helpers");
const {encodeClipboard} = require("../../app/big5/clipboard-codec");
const {extractBlock} = require("../../app/big5/block-edit");

async function setup() {
    const p = profile(), r = rendering();
    let state = createBlank({columns: 6, rows: 2, profile: p, rendering: r});
    for (const command of [
        {type: "place", x: 0, y: 0, bytes: [88], attrs: [{fg: 2, bg: 0, blink: false}]},
        {type: "place", x: 1, y: 0, bytes: [164, 64], attrs: [{fg: 3, bg: 2, blink: false}, {fg: 4, bg: 1, blink: false}]},
        {type: "place", x: 3, y: 0, bytes: [89], attrs: [{fg: 5, bg: 4, blink: false}]},
        {type: "place", x: 4, y: 0, bytes: [164, 81], attrs: [{fg: 8, bg: 5, blink: false}, {fg: 9, bg: 6, blink: false}]}
    ]) state = applyOperation(state, command, p).state;
    const options = {}, calls = [], clipboard = {value: {text: "A", html: ""}, async read() {
        calls.push("read"); if (options.readFailure) throw Error("read failure");
        if (options.readGate) { options.readStarted(); await options.readGate; }
        return this.value;
    }, async write(value) {
        calls.push("write"); if (options.writeFailure) throw Object.assign(Error("verify failure"), {code: "CLIPBOARD_VERIFY_FAILED"});
        if (options.writeGate) { options.writeStarted(); await options.writeGate; }
        this.value = value;
        if (options.verifyFailure) throw Object.assign(Error("readback failure"), {code: "CLIPBOARD_VERIFY_FAILED"});
        return true;
    }};
    const renderer = {async render(value) {
        calls.push("render"); if (options.renderFailure) throw Error("render failure");
        if (options.renderGate) { options.renderStarted(); await options.renderGate; }
        return {state: value, revision: calls.length};
    }, async exportPng(value) { calls.push("png"); if (options.pngFailure) throw Error("png failure"); options.exported = value; return Buffer.from("png"); }};
    const defaults = {profile: p, rendering: r};
    const bytes = encodeAnsi(state, defaults);
    const io = {async openAnsi(file) { if (options.openFailure) throw Error("open failure"); return {bytes, canonicalPath: file}; },
        async saveAnsi(command) {
            calls.push("save"); options.saved = command.state;
            if (options.saveGate) { options.saveStarted(); await options.saveGate; }
            if (options.saveFailure) throw Error("save failure");
            return {path: command.destination, canonicalPath: command.destination};
        }};
    const s = createSession({...defaults, ansiDefaults: defaults, renderer, io, clipboard});
    assert.equal((await s.dispatch({type: "open", kind: "ansi", path: "/fixture.ans"})).ok, true);
    state = s.snapshot().state;
    calls.length = 0;
    return {s, p, state, options, clipboard, calls};
}
const rect = (s, x = 1, y = 0, fx = 2, fy = y) => s.dispatch({type: "selectRectangle", anchor: {x, y}, focus: {x: fx, y: fy}});
const context = s => { const {state, cursor, selection, rectangle} = s.snapshot(); return {state, cursor, selection, rectangle}; };
const expectOk = async result => assert.equal((await result).ok, true);

test("A no-op Stamp retains the committed state as the floating base", async () => {
    const {s} = await setup();
    await expectOk(rect(s));
    const before = s.snapshot().state;
    await expectOk(s.dispatch({type: "beginCopyBlock"}));
    const result = await s.dispatch({type: "stampPreview"});
    assert.equal(result.ok, true);
    assert.equal(result.changed, false);
    assert.equal(s.snapshot().preview.preSnapshot.state, before);
    await expectOk(s.dispatch({type: "positionPreview", x: 4, y: 0}));
});

test("cursor copy pastes a whole split Big5 character in place with one undo", async () => {
    const {s, clipboard} = await setup();
    await expectOk(s.dispatch({type: "moveCursor", action: {type: "point", x: 2, y: 0}}));
    const source = context(s);
    await expectOk(s.dispatch({type: "copySelection", cursorFallback: true}));
    assert.equal(clipboard.value.text, "一");
    assert.deepEqual(context(s), source);
    await expectOk(s.dispatch({type: "moveCursor", action: {type: "down"}}));
    await expectOk(s.dispatch({type: "moveCursor", action: {type: "right"}}));
    await expectOk(s.dispatch({type: "setEditMode", mode: "insert"}));
    const before = context(s);
    await expectOk(s.dispatch({type: "beginPaste", cursorFallback: true}));
    assert.equal(s.snapshot().selectionMode, "unit");
    assert.deepEqual(s.snapshot().state.cells.slice(9, 11), source.state.cells.slice(1, 3).map(cell => ({...cell, owner: 9})));
    assert.deepEqual(s.snapshot().cursor, before.cursor);
    await expectOk(s.dispatch({type: "undo"}));
    assert.deepEqual(context(s), before);
    assert.equal(s.snapshot().canUndo, false);

    await expectOk(s.dispatch({type: "moveCursor", action: {type: "end"}}));
    const edge = context(s);
    assert.equal((await s.dispatch({type: "beginPaste", cursorFallback: true})).error?.code, "NO_FITTING_CONTENT");
    assert.deepEqual(context(s), edge);
    assert.equal(s.snapshot().canUndo, false);
});

test("cursor paste preserves colored blanks and keeps block and external-text previews", async () => {
    const {s, clipboard} = await setup();
    await expectOk(s.dispatch({type: "place", x: 0, y: 1, bytes: [32], attrs: [{fg: 6, bg: 5, blink: true}]}));
    await expectOk(s.dispatch({type: "moveCursor", action: {type: "point", x: 0, y: 1}}));
    await expectOk(s.dispatch({type: "copySelection", cursorFallback: true}));
    await expectOk(s.dispatch({type: "moveCursor", action: {type: "right"}}));
    const blank = s.snapshot().state.cells[6];
    await expectOk(s.dispatch({type: "beginPaste", cursorFallback: true}));
    assert.deepEqual(s.snapshot().state.cells[7], {...blank, owner: 7});
    assert.equal(s.snapshot().preview, null);

    await expectOk(rect(s, 0, 0, 0));
    await expectOk(s.dispatch({type: "copySelection", cursorFallback: true}));
    await expectOk(s.dispatch({type: "deselect"}));
    await expectOk(s.dispatch({type: "beginPaste", cursorFallback: true}));
    assert.equal(s.snapshot().preview.kind, "paste");
    await expectOk(s.dispatch({type: "cancelPreview"}));
    clipboard.value = {text: "A", html: ""};
    await expectOk(s.dispatch({type: "beginPaste", cursorFallback: true}));
    assert.equal(s.snapshot().preview.kind, "paste");
});

test("a floating transform and center preserve an uncommitted move until stamp", async () => {
    const {s, calls} = await setup();
    await expectOk(rect(s, 0, 0, 3));
    const before = context(s);
    await expectOk(s.dispatch({type: "beginMoveBlock"}));
    await expectOk(s.dispatch({type: "transformPreview", direction: "x"}));
    assert.deepEqual(s.snapshot().preview.block.cells.map(c => c.bytes), [[89], [164, 64], null, [88]]);
    assert.deepEqual(context(s), before);
    const previousRender = s.snapshot().preview.display.blockRender;
    calls.length = 0;
    await expectOk(s.dispatch({type: "centerPreview"}));
    assert.deepEqual(s.snapshot().preview.position, {x: 1, y: 0});
    assert.equal(s.snapshot().preview.display.blockRender, previousRender);
    assert.deepEqual(calls, ["render"]);
});

test("failed stamp is atomic, and Escape keeps two independent successful stamps", async () => {
    const {s, options} = await setup();
    await expectOk(rect(s, 0, 0, 0));
    const original = context(s);
    await expectOk(s.dispatch({type: "beginMoveBlock"}));
    await expectOk(s.dispatch({type: "setPreviewPlacementMode", mode: "underneath"}));
    await expectOk(s.dispatch({type: "positionPreview", x: 1, y: 1}));
    const floating = s.snapshot();
    options.renderFailure = true;
    assert.equal((await s.dispatch({type: "stampPreview"})).ok, false);
    assert.equal(s.snapshot().preview, floating.preview);
    assert.deepEqual(context(s), original);
    options.renderFailure = false;
    await expectOk(s.dispatch({type: "stampPreview"}));
    const first = context(s);
    assert.deepEqual(first.state.cells[0].bytes, [32]);
    assert.deepEqual(first.state.cells[7].bytes, [88]);
    assert.equal(s.snapshot().preview.kind, "copy");
    assert.equal(s.snapshot().preview.mode, "underneath");
    await expectOk(s.dispatch({type: "positionPreview", x: 2, y: 1}));
    await expectOk(s.dispatch({type: "stampPreview"}));
    await expectOk(s.dispatch({type: "cancelPreview"}));
    const second = context(s);
    assert.deepEqual(second.state.cells[8].bytes, [88]);
    await expectOk(s.dispatch({type: "undo"}));
    assert.deepEqual(context(s), first);
    await expectOk(s.dispatch({type: "undo"}));
    assert.deepEqual(context(s), original);
    await expectOk(s.dispatch({type: "redo"}));
    await expectOk(s.dispatch({type: "redo"}));
    assert.deepEqual(context(s), second);
});

test("a filtered Move remains floating and leaves the source untouched", async () => {
    const {s} = await setup();
    await expectOk(rect(s, 0, 0, 0));
    const before = context(s);
    await expectOk(s.dispatch({type: "beginMoveBlock"}));
    await expectOk(s.dispatch({type: "setPreviewPlacementMode", mode: "underneath"}));
    await expectOk(s.dispatch({type: "positionPreview", x: 1, y: 0}));
    assert.equal(s.snapshot().preview.valid, false);
    assert.equal((await s.dispatch({type: "placePreview"})).ok, false);
    assert.equal((await s.dispatch({type: "stampPreview"})).ok, false);
    assert.deepEqual(context(s), before);
    assert.equal(s.snapshot().preview.kind, "move");
});

test("rectangle expands, copy retains context, clear/cut retain rectangle and complete history", async () => {
    const {s, clipboard, calls} = await setup();
    await expectOk(rect(s, 2, 0, 2));
    assert.deepEqual(s.snapshot().rectangle.bounds, {x: 2, y: 0, columns: 1, rows: 1});
    const before = context(s);
    await expectOk(s.dispatch({type: "copySelection"})); assert.deepEqual(context(s), before);
    assert.equal(clipboard.value.text, "一");
    calls.length = 0; await expectOk(s.dispatch({type: "cutSelection"}));
    assert.deepEqual(calls, ["render", "write"]);
    assert.deepEqual(s.snapshot().rectangle.bounds, before.rectangle.bounds);
    assert.deepEqual(s.snapshot().state.cells.slice(1, 3).map(c => [c.bytes, c.fg, c.bg]), [[[32], 7, 0], [[32], 7, 0]]);
    const after = context(s);
    await expectOk(s.dispatch({type: "undo"})); assert.deepEqual(context(s), before);
    await expectOk(s.dispatch({type: "redo"})); assert.deepEqual(context(s), after);
    await expectOk(s.dispatch({type: "clearSelection"})); assert.deepEqual(s.snapshot().rectangle.bounds, before.rectangle.bounds);
    await expectOk(s.dispatch({type: "selectAll"})); assert.deepEqual(s.snapshot().rectangle.bounds, {x: 0, y: 0, columns: 6, rows: 2});
    await expectOk(s.dispatch({type: "deselect"})); assert.equal(s.snapshot().rectangle, null);
});

test("copy preview is detached, physical, invalid repositionable, fresh placement and full undo/redo", async () => {
    const {s, calls} = await setup(); await expectOk(rect(s)); const before = context(s);
    await expectOk(s.dispatch({type: "beginCopyBlock"}));
    assert.deepEqual(context(s), before); assert.equal(s.snapshot().preview.kind, "copy");
    assert.ok(Object.isFrozen(s.snapshot().preview.block.cells));
    await expectOk(s.dispatch({type: "positionPreview", x: -1, y: 1}));
    assert.equal(s.snapshot().preview.valid, false); assert.deepEqual(s.snapshot().preview.position, {x: -1, y: 1});
    const invalid = s.snapshot(); assert.equal((await s.dispatch({type: "placePreview"})).error.code, "NO_FITTING_CONTENT"); assert.deepEqual(s.snapshot(), invalid);
    await expectOk(s.dispatch({type: "positionPreview", x: 4, y: 1}));
    assert.deepEqual(context(s), before); const preview = s.snapshot().preview;
    await expectOk(s.dispatch({type: "save"})); await expectOk(s.dispatch({type: "exportPng"}));
    assert.equal(s.snapshot().preview, preview);
    calls.length = 0; await expectOk(s.dispatch({type: "placePreview"})); assert.deepEqual(calls, ["render"]);
    assert.equal(s.snapshot().preview, null); assert.deepEqual(s.snapshot().rectangle.bounds, {x: 4, y: 1, columns: 2, rows: 1});
    const after = context(s); await expectOk(s.dispatch({type: "undo"})); assert.deepEqual(context(s), before);
    await expectOk(s.dispatch({type: "redo"})); assert.deepEqual(context(s), after); assert.equal(s.snapshot().preview, null);
});

test("overlap move uses captured artwork, source clear and one pre-preview history entry", async () => {
    const {s} = await setup(); await expectOk(rect(s, 0, 0, 2)); const before = context(s);
    await expectOk(s.dispatch({type: "beginMoveBlock"})); await expectOk(s.dispatch({type: "positionPreview", x: 1, y: 0}));
    await expectOk(s.dispatch({type: "placePreview"}));
    assert.deepEqual(s.snapshot().state.cells.slice(0, 4).map(c => c.bytes), [[32], [88], [164, 64], null]);
    const after = context(s); await expectOk(s.dispatch({type: "undo"})); assert.deepEqual(context(s), before); assert.equal(s.snapshot().canUndo, false);
    await expectOk(s.dispatch({type: "redo"})); assert.deepEqual(context(s), after);
});

test("preview cancel/no-op, settings and Copy preserve redo, warning feedback remains outside history", async () => {
    const {s, clipboard} = await setup();
    await expectOk(s.dispatch({type: "commitText", text: "A", documentEpoch: s.snapshot().documentEpoch})); await expectOk(s.dispatch({type: "undo"}));
    await expectOk(rect(s));
    await expectOk(s.dispatch({type: "beginMoveBlock"})); await expectOk(s.dispatch({type: "placePreview"})); assert.equal(s.snapshot().canRedo, true);
    const before = context(s);
    await expectOk(s.dispatch({type: "beginCopyBlock"})); await expectOk(s.dispatch({type: "positionPreview", x: 3, y: 1}));
    await expectOk(s.dispatch({type: "setTypingColors", fg: 12, bg: 3})); await expectOk(s.dispatch({type: "cancelPreview"}));
    assert.deepEqual(context(s), before); assert.equal(s.snapshot().canRedo, true); assert.deepEqual(s.snapshot().typingColors, {fg: 12, bg: 3});
    clipboard.value = {text: "🙂\nA", html: ""}; await expectOk(s.dispatch({type: "beginPaste"}));
    const warning = s.snapshot().inputFeedback[0];
    assert.deepEqual(warning.diagnostics, [{code: "SUBSTITUTED_INPUT", tokenIndex: 0, original: "🙂", row: 0, column: 0, x: 0, y: 0}]);
    assert.equal(warning.originalText, "🙂\nA"); assert.equal(s.snapshot().preview.block.cells[0].fg, 12);
    await expectOk(s.dispatch({type: "cancelPreview"})); assert.equal(s.snapshot().inputFeedback[0], warning); assert.equal(s.snapshot().canRedo, true);
});

test("paste captures queued typing colours and clipboard once; internal aliases/split colours retained", async () => {
    const {s, p, state, clipboard, options} = await setup();
    let release, reached; options.readGate = new Promise(r => { release = r; }); const started = new Promise(r => { reached = r; }); options.readStarted = reached;
    const setting = s.dispatch({type: "setTypingColors", fg: 6, bg: 2}), paste = s.dispatch({type: "beginPaste"});
    await Promise.race([started, paste.then(result => assert.equal(result.ok, true))]);
    const later = s.dispatch({type: "setTypingColors", fg: 14, bg: 4}); release(); await setting; await expectOk(paste); await later;
    assert.equal(s.snapshot().preview.block.cells[0].fg, 6); clipboard.value = {text: "B", html: ""};
    await expectOk(s.dispatch({type: "positionPreview", x: 0, y: 1})); await expectOk(s.dispatch({type: "placePreview"})); assert.deepEqual(s.snapshot().state.cells[6].bytes, [65]);
    const block = extractBlock(state, {x: 4, y: 0, columns: 2, rows: 1}, p); clipboard.value = encodeClipboard(block, p);
    await expectOk(s.dispatch({type: "beginPaste"})); assert.deepEqual(s.snapshot().preview.block, {...block, reference: {x: 0, y: 0}});
});

for (const type of ["commitText", "backspaceText", "deleteText", "enterText", "place", "replace", "colors", "undo", "redo", "selectRectangle", "selectAll", "deselect", "moveCursor", "select", "navigate", "beginPaste", "beginCopyBlock", "beginMoveBlock", "cutSelection", "clearSelection"]) {
    test(`preview prohibits ${type} visibly without mutation`, async () => {
        const {s} = await setup(); await expectOk(rect(s)); await expectOk(s.dispatch({type: "beginCopyBlock"})); const before = s.snapshot();
        const result = await s.dispatch({type, text: "A", documentEpoch: before.documentEpoch});
        assert.equal(result.ok, false); assert.deepEqual(s.snapshot(), before);
    });
}

test("rectangle prohibits ordinary editing; unsupported shapes/accessors never invoked", async () => {
    const {s} = await setup(); await expectOk(rect(s)); const before = s.snapshot();
    for (const type of ["commitText", "backspaceText", "deleteText", "enterText", "place", "replace", "colors"]) {
        assert.equal((await s.dispatch({type})).error.code, "RECTANGLE_ACTIVE"); assert.deepEqual(s.snapshot(), before);
    }
    let invoked = 0;
    for (const command of [Object.defineProperty({}, "type", {enumerable: true, get() { invoked++; return "beginPaste"; }}),
        {type: "beginPaste", state: {}}, {type: "positionPreview", x: 1, y: 1, extra: {}},
        {type: "selectRectangle", anchor: Object.defineProperty({y: 0}, "x", {enumerable: true, get() { invoked++; return 0; }}), focus: {x: 1, y: 0}},
        {type: "positionPreview", x: {get field() { invoked++; return 1; }}, y: 0},
        {type: "selectRectangle", anchor: {x: {get field() { invoked++; return 1; }}, y: 0}, focus: {x: 1, y: 0}}]) {
        assert.equal((await s.dispatch(command)).ok, false); assert.deepEqual(s.snapshot(), before);
    }
    assert.equal(invoked, 0);
});

test("no-op Cut still paints before verified write; failed Copy/write/read/decode do not change context", async () => {
    const {s, options, clipboard, calls} = await setup(); await expectOk(rect(s, 0, 1, 1));
    calls.length = 0; await expectOk(s.dispatch({type: "cutSelection"})); assert.deepEqual(calls, ["render", "write"]);
    const before = s.snapshot(); options.writeFailure = true;
    assert.equal((await s.dispatch({type: "copySelection"})).error.code, "CLIPBOARD_VERIFY_FAILED"); assert.deepEqual(s.snapshot(), before);
    options.writeFailure = false; const write = clipboard.write; clipboard.write = async () => false;
    assert.equal((await s.dispatch({type: "cutSelection"})).error.code, "CLIPBOARD_VERIFY_FAILED"); assert.deepEqual(s.snapshot(), before); clipboard.write = write;
    for (const value of [{text: "A\tB", html: ""}, {text: "A", html: '<div data-moeb5-clipboard="bad">A</div>'}]) {
        clipboard.value = value; assert.equal((await s.dispatch({type: "beginPaste"})).ok, false); assert.deepEqual(s.snapshot(), before);
    }
    clipboard.value = {text: "", html: ""}; assert.equal((await s.dispatch({type: "beginPaste"})).changed, false); assert.deepEqual(s.snapshot(), before);
});

test("preview display exposes destination spill and a complete unclipped block for invalid positions", async () => {
    const {s} = await setup(); await expectOk(rect(s, 0, 0, 0)); await expectOk(s.dispatch({type: "beginCopyBlock"}));
    await expectOk(s.dispatch({type: "positionPreview", x: 2, y: 0}));
    const {display} = s.snapshot().preview;
    assert.deepEqual(display.spill, [{x: 1, y: 0}]); assert.deepEqual(display.candidateRender.state.cells[1].bytes, [32]);
    assert.equal(display.blockRender.state.columns, 1); assert.deepEqual(display.blockRender.state.cells[0].bytes, [88]);
    await expectOk(s.dispatch({type: "positionPreview", x: 6, y: 0}));
    assert.deepEqual(s.snapshot().preview.validity, {valid: false, code: "NO_FITTING_CONTENT"});
    assert.deepEqual(s.snapshot().preview.display.candidateRender.state, s.snapshot().state); assert.equal(s.snapshot().preview.display.blockRender.state.columns, 1);
});

test("selection commands capture caller endpoints before queueing; pending preview rendering exposes nothing", async () => {
    const {s, options} = await setup();
    let release, reached; options.renderGate = new Promise(r => { release = r; }); const started = new Promise(r => { reached = r; }); options.renderStarted = reached;
    const before = s.snapshot(); const editing = s.dispatch({type: "commitText", text: "A", documentEpoch: before.documentEpoch}); await started;
    const command = {type: "selectRectangle", anchor: {x: 1, y: 0}, focus: {x: 2, y: 0}};
    const selection = s.dispatch(command); command.anchor.x = 5; command.focus.x = 5; release(); options.renderGate = null;
    await expectOk(editing); await expectOk(selection); assert.deepEqual(s.snapshot().rectangle.bounds, {x: 1, y: 0, columns: 2, rows: 1});
    options.renderGate = new Promise(r => { release = r; }); const painting = new Promise(r => { reached = r; }); options.renderStarted = reached;
    const retained = s.snapshot(), begin = s.dispatch({type: "beginCopyBlock"}); await painting;
    assert.deepEqual(s.snapshot(), retained); const queued = s.dispatch({type: "positionPreview", x: 4, y: 1});
    release(); options.renderGate = null; await expectOk(begin); await expectOk(queued); assert.deepEqual(s.snapshot().preview.position, {x: 4, y: 1});
});

test("new commands obey destructive-busy and closed gates with unchanged snapshots", async () => {
    const {s, options} = await setup();
    const commands = [{type: "selectRectangle", anchor: {x: 0, y: 0}, focus: {x: 1, y: 0}},
        ...["selectAll", "deselect", "copySelection", "cutSelection", "clearSelection", "beginCopyBlock", "beginMoveBlock", "beginPaste", "placePreview", "cancelPreview"].map(type => ({type})),
        {type: "positionPreview", x: 0, y: 0}];
    let release, reached; options.renderGate = new Promise(r => { release = r; }); const started = new Promise(r => { reached = r; }); options.renderStarted = reached;
    const before = s.snapshot(), opening = s.dispatch({type: "open", kind: "ansi", path: "/fixture.ans"}); await started;
    for (const command of commands) { assert.equal((await s.dispatch(command)).error.code, "SESSION_BUSY"); assert.deepEqual(s.snapshot(), before); }
    release(); options.renderGate = null; await expectOk(opening);
    await expectOk(s.dispatch({type: "close"})); const closed = s.snapshot();
    for (const command of commands) { assert.equal((await s.dispatch(command)).error.code, "SESSION_CLOSED"); assert.deepEqual(s.snapshot(), closed); }
});

test("Save/PNG failures and canceled Save As retain preview and warning lifetime", async () => {
    const {s, options, clipboard} = await setup(); clipboard.value = {text: "🙂", html: ""}; await expectOk(s.dispatch({type: "beginPaste"}));
    const before = s.snapshot(); options.saveFailure = true; assert.equal((await s.dispatch({type: "saveAs", destination: "/copy.ans"})).ok, false); assert.deepEqual(s.snapshot(), before); options.saveFailure = false;
    options.pngFailure = true; assert.equal((await s.dispatch({type: "exportPng"})).ok, false); assert.deepEqual(s.snapshot(), before); options.pngFailure = false;
    assert.equal((await s.dispatch({type: "saveAs", chooseDestination: async () => null})).canceled, true); assert.deepEqual(s.snapshot(), before);
    await expectOk(s.dispatch({type: "positionPreview", x: 0, y: 1})); await expectOk(s.dispatch({type: "placePreview"}));
    const warning = s.snapshot().inputFeedback; await expectOk(s.dispatch({type: "undo"})); await expectOk(s.dispatch({type: "redo"})); assert.equal(s.snapshot().inputFeedback, warning);
    await expectOk(s.dispatch({type: "open", kind: "ansi", path: "/fixture.ans", confirm: async () => "discard"})); assert.deepEqual(s.snapshot().inputFeedback, []);
});

test("Cut never exposes cleared context before clipboard verification and preserves Undo and Redo targets on failure", async () => {
    const {s, options, calls} = await setup();
    const initial = context(s); await expectOk(s.dispatch({type: "commitText", text: "A", documentEpoch: s.snapshot().documentEpoch})); const first = context(s);
    await expectOk(s.dispatch({type: "commitText", text: "B", documentEpoch: s.snapshot().documentEpoch})); const second = context(s); await expectOk(s.dispatch({type: "undo"}));
    await expectOk(rect(s)); const before = s.snapshot(); calls.length = 0;
    let release, reached; options.writeGate = new Promise(r => { release = r; }); const started = new Promise(r => { reached = r; }); options.writeStarted = reached;
    const cutting = s.dispatch({type: "cutSelection"}); await started; assert.deepEqual(calls, ["render", "write"]); assert.deepEqual(s.snapshot(), before);
    // Verification can fail after the external write attempt; no OS rollback claim.
    options.verifyFailure = true; release(); options.writeGate = null;
    assert.equal((await cutting).error.code, "CLIPBOARD_VERIFY_FAILED"); assert.deepEqual(s.snapshot(), before);
    options.verifyFailure = false;
    await expectOk(s.dispatch({type: "undo"})); assert.deepEqual(context(s), initial);
    await expectOk(s.dispatch({type: "redo"})); assert.deepEqual(context(s), first);
    await expectOk(s.dispatch({type: "redo"})); assert.deepEqual(context(s), second);
});

for (const stage of ["clear", "cut-render", "cut-write", "paste-read", "begin-render", "position-render", "place-render", "cancel-render"]) test(`${stage} failure preserves entire snapshot and history targets`, async () => {
    const {s, options} = await setup();
    await expectOk(s.dispatch({type: "commitText", text: "A", documentEpoch: s.snapshot().documentEpoch})); await expectOk(s.dispatch({type: "undo"})); await expectOk(rect(s));
    if (["position-render", "place-render", "cancel-render"].includes(stage)) await expectOk(s.dispatch({type: "beginCopyBlock"}));
    const before = s.snapshot();
    options.renderFailure = !["cut-write", "paste-read"].includes(stage); options.writeFailure = stage === "cut-write"; options.readFailure = stage === "paste-read";
    const command = {clear: {type: "clearSelection"}, "cut-render": {type: "cutSelection"}, "cut-write": {type: "cutSelection"}, "paste-read": {type: "beginPaste"}, "begin-render": {type: "beginCopyBlock"}, "position-render": {type: "positionPreview", x: 0, y: 1}, "place-render": {type: "placePreview"}, "cancel-render": {type: "cancelPreview"}}[stage];
    assert.equal((await s.dispatch(command)).ok, false); assert.deepEqual(s.snapshot(), before);
    options.renderFailure = options.writeFailure = options.readFailure = false;
    if (before.preview) await expectOk(s.dispatch({type: "cancelPreview"}));
    await expectOk(s.dispatch({type: "redo"})); assert.deepEqual(s.snapshot().state.cells[0].bytes, [65]);
    await expectOk(s.dispatch({type: "undo"})); assert.deepEqual(s.snapshot().state, before.state); assert.equal(s.snapshot().dirty, false);
});

test("Save captures committed checkpoint while placement proceeds, PNG only sees committed artwork", async () => {
    const {s, options} = await setup(); await expectOk(rect(s)); await expectOk(s.dispatch({type: "beginCopyBlock"})); await expectOk(s.dispatch({type: "positionPreview", x: 4, y: 1}));
    const committed = context(s), preview = s.snapshot().preview;
    await expectOk(s.dispatch({type: "exportPng"})); assert.deepEqual(options.exported, committed.state); assert.equal(s.snapshot().preview, preview);
    let release, reached; options.saveGate = new Promise(r => { release = r; }); const started = new Promise(r => { reached = r; }); options.saveStarted = reached;
    const save = s.dispatch({type: "saveAs", destination: "/copy.ans"}); await started; await expectOk(s.dispatch({type: "placePreview"})); release(); await expectOk(save);
    assert.deepEqual(options.saved, committed.state); assert.equal(s.snapshot().dirty, true);
    await expectOk(s.dispatch({type: "undo"})); assert.deepEqual(context(s), committed); assert.equal(s.snapshot().dirty, false);
});

test("failed/canceled lifecycle retains preview; success clears it; old prepared activation cannot leak", async () => {
    const {s, options} = await setup(); await expectOk(rect(s)); const old = await s.prepareOpen("/fixture.ans", "ansi");
    await expectOk(s.dispatch({type: "beginCopyBlock"})); const before = s.snapshot();
    await assert.rejects(s.activate(old), {code: "INVALID_LIFECYCLE"}); assert.deepEqual(s.snapshot(), before);
    await assert.rejects(s.activate(before.preview.display.candidateRender), {code: "INVALID_CANDIDATE"}); assert.deepEqual(s.snapshot(), before);
    options.openFailure = true; assert.equal((await s.dispatch({type: "open", kind: "ansi", path: "/fixture.ans"})).ok, false); assert.deepEqual(s.snapshot(), before); options.openFailure = false;
    await expectOk(s.dispatch({type: "cancelPreview"})); await expectOk(s.dispatch({type: "clearSelection"})); await expectOk(s.dispatch({type: "beginCopyBlock"})); const dirty = s.snapshot();
    assert.equal((await s.dispatch({type: "close", confirm: async () => "cancel"})).canceled, true); assert.deepEqual(s.snapshot(), dirty);
    assert.equal((await s.dispatch({type: "open", kind: "ansi", path: "/fixture.ans", confirm: async () => "cancel"})).canceled, true); assert.deepEqual(s.snapshot(), dirty);
    await expectOk(s.dispatch({type: "open", kind: "ansi", path: "/fixture.ans", confirm: async () => "discard"})); assert.equal(s.snapshot().preview, null);
    await expectOk(rect(s)); await expectOk(s.dispatch({type: "beginCopyBlock"})); await expectOk(s.dispatch({type: "close"})); assert.equal(s.snapshot().preview, null);
});

for (const stage of ["revert-cancel", "revert-open", "revert-confirm", "close-save", "close-confirm"]) test(`${stage} retains preview and actual Undo/Redo targets`, async () => {
    const {s, options} = await setup();
    await expectOk(s.dispatch({type: "commitText", text: "A", documentEpoch: s.snapshot().documentEpoch}));
    const first = context(s);
    await expectOk(s.dispatch({type: "commitText", text: "B", documentEpoch: s.snapshot().documentEpoch}));
    const second = context(s);
    await expectOk(s.dispatch({type: "undo"})); await expectOk(rect(s));
    const retained = context(s);
    await expectOk(s.dispatch({type: "beginCopyBlock"}));
    const before = s.snapshot();
    options.openFailure = stage === "revert-open"; options.saveFailure = stage === "close-save";
    const confirm = async () => {
        if (stage.endsWith("confirm")) throw Error("confirm failure");
        return stage === "revert-cancel" ? "cancel" : stage === "close-save" ? "save" : "discard";
    };
    const result = await s.dispatch({type: stage.startsWith("revert") ? "revert" : "close", confirm});
    if (stage === "revert-cancel") assert.equal(result.canceled, true);
    else assert.equal(result.ok, false);
    assert.deepEqual(s.snapshot(), before); assert.equal(s.snapshot().preview, before.preview);
    options.openFailure = options.saveFailure = false;
    await expectOk(s.dispatch({type: "cancelPreview"})); assert.deepEqual(context(s), retained);
    await expectOk(s.dispatch({type: "redo"})); assert.deepEqual(context(s), second);
    await expectOk(s.dispatch({type: "undo"})); assert.deepEqual(context(s), first);
});

test("Cancel restores independent half/preferred-column context; valid direct activation clears preview", async () => {
    const {s} = await setup();
    await expectOk(s.dispatch({type: "moveCursor", action: {type: "point", x: 2, y: 0}}));
    await expectOk(s.dispatch({type: "select", x: 2, y: 0})); await expectOk(rect(s)); const before = context(s);
    assert.deepEqual(before.cursor, {x: 1, y: 0, preferredX: 2}); assert.deepEqual(before.selection, {x: 1, y: 0, half: 1});
    await expectOk(s.dispatch({type: "beginMoveBlock"})); await expectOk(s.dispatch({type: "positionPreview", x: 0, y: 1}));
    await expectOk(s.dispatch({type: "cancelPreview"})); assert.deepEqual(context(s), before);
    await expectOk(s.dispatch({type: "beginCopyBlock"})); const epoch = s.snapshot().documentEpoch;
    const candidate = await s.prepareOpen("/fixture.ans", "ansi"); assert.equal((await s.activate(candidate)).ok, true);
    assert.equal(s.snapshot().preview, null); assert.equal(s.snapshot().rectangle, null); assert.equal(s.snapshot().documentEpoch, epoch + 1);
    assert.equal((await s.dispatch({type: "placePreview"})).error.code, "NO_PREVIEW");
});

test("revision session requested shape/reference extraction, black clearing and exact Undo context", async () => {
    const {s, clipboard} = await setup();
    await expectOk(rect(s, 2, 0, 2, 1));
    const before = context(s), shape = before.rectangle;
    assert.deepEqual(shape.bounds, {x: 2, y: 0, columns: 1, rows: 2});
    assert.deepEqual(shape.footprint, {x: 1, y: 0, columns: 2, rows: 2, mask: [true, true, false, true]});
    await expectOk(s.dispatch({type: "copySelection"}));
    const envelope = require("../../app/big5/clipboard-envelope").parseEnvelope(clipboard.value.html);
    assert.equal(envelope.version, 3); assert.deepEqual(envelope.block.reference, {x: 1, y: 0});
    assert.equal(envelope.block.cells[2], null);
    await expectOk(s.dispatch({type: "beginCopyBlock"}));
    assert.deepEqual(s.snapshot().preview.position, {x: 2, y: 0});
    assert.deepEqual(s.snapshot().preview.block, envelope.block);
    assert.deepEqual(s.snapshot().preview.display.blockRender.state.cells[2], {owner: 2, bytes: [32], fg: 7, bg: 0, blink: false});
    await expectOk(s.dispatch({type: "cancelPreview"}));
    await expectOk(s.dispatch({type: "cutSelection"}));
    for (const i of [1, 2, 8]) assert.deepEqual(s.snapshot().state.cells[i], {owner: i, bytes: [32], fg: 7, bg: 0, blink: false});
    assert.deepEqual(s.snapshot().state.cells[7], before.state.cells[7]);
    assert.deepEqual(s.snapshot().rectangle, shape);
    await expectOk(s.dispatch({type: "undo"})); assert.deepEqual(context(s), before);
});

for (const kind of ["copy", "move"]) test(`revision ${kind} partial clipping and all-off-grid preview/cancel/history`, async () => {
    const {s, options} = await setup(); await expectOk(rect(s, 0, 0, 2));
    const before = context(s);
    await expectOk(s.dispatch({type: kind === "move" ? "beginMoveBlock" : "beginCopyBlock"}));
    await expectOk(s.dispatch({type: "positionPreview", x: 5, y: 0}));
    assert.equal(s.snapshot().preview.valid, true);
    const candidate = s.snapshot().preview.display.candidateRender.state;
    assert.deepEqual(candidate.cells[5], {owner: 5, bytes: [88], fg: 2, bg: 0, blink: false});
    assert.deepEqual(candidate.cells[4], {owner: 4, bytes: [32], fg: 8, bg: 5, blink: false});
    if (kind === "move") for (const i of [0, 1, 2]) assert.deepEqual(candidate.cells[i], {owner: i, bytes: [32], fg: 7, bg: 0, blink: false});
    else assert.deepEqual(candidate.cells.slice(0, 3), before.state.cells.slice(0, 3));
    const retained = s.snapshot(); options.renderFailure = true;
    assert.equal((await s.dispatch({type: "placePreview"})).ok, false); assert.deepEqual(s.snapshot(), retained);
    options.renderFailure = false;
    await expectOk(s.dispatch({type: "placePreview"})); assert.deepEqual(s.snapshot().state, candidate);
    const after = context(s); await expectOk(s.dispatch({type: "undo"})); assert.deepEqual(context(s), before);
    await expectOk(s.dispatch({type: "redo"})); assert.deepEqual(context(s), after);
    await expectOk(s.dispatch({type: "undo"}));
    await expectOk(s.dispatch({type: kind === "move" ? "beginMoveBlock" : "beginCopyBlock"}));
    await expectOk(s.dispatch({type: "positionPreview", x: -10, y: -10}));
    assert.equal(s.snapshot().preview.valid, kind === "move");
    await expectOk(s.dispatch({type: "cancelPreview"})); assert.deepEqual(context(s), before);
    await expectOk(s.dispatch({type: kind === "move" ? "beginMoveBlock" : "beginCopyBlock"}));
    await expectOk(s.dispatch({type: "positionPreview", x: 10, y: 10}));
    const offgrid = s.snapshot();
    if (kind === "copy") {
        assert.equal((await s.dispatch({type: "placePreview"})).error.code, "NO_FITTING_CONTENT");
        assert.deepEqual(s.snapshot(), offgrid); // History capabilities are gated during preview.
        await expectOk(s.dispatch({type: "cancelPreview"}));
        assert.equal(s.snapshot().canRedo, true);
    } else {
        await expectOk(s.dispatch({type: "placePreview"}));
        assert.equal(s.snapshot().rectangle, null); assert.equal(s.snapshot().preview, null);
        for (const i of [0, 1, 2]) assert.deepEqual(s.snapshot().state.cells[i], {owner: i, bytes: [32], fg: 7, bg: 0, blink: false});
        await expectOk(s.dispatch({type: "undo"})); assert.deepEqual(context(s), before);
    }
});

for (const kind of ["copy", "move"]) for (const edge of ["left", "right", "top", "bottom"]) test(`revision shaped reference ${kind} ${edge} edge literal session candidate and history`, async () => {
    const {s} = await setup();
    await expectOk(s.dispatch({type: "place", x: 2, y: 1, bytes: [164,64]}));
    await expectOk(rect(s, 2, 0, 2, 1)); const before = context(s);
    assert.deepEqual(before.rectangle.footprint.mask, [true,true,false,false,true,true]);
    const expected = structuredClone(before.state);
    if (kind === "move") for (const owner of [1,2,8,9]) expected.cells[owner] = {owner, bytes: [32], fg: 7, bg: 0, blink: false};
    const positions = {left: [0,0], right: [5,0], top: [2,-1], bottom: [2,1]};
    const target = {left: 6, right: 4, top: 2, bottom: 7}[edge];
    const row0 = edge === "right" || edge === "bottom";
    if (kind === "copy" && edge === "top") expected.cells[1] = {owner: 1, bytes: [32], fg: 3, bg: 2, blink: false};
    if (kind === "copy" && edge === "bottom") expected.cells[9] = {owner: 9, bytes: [32], fg: 7, bg: 0, blink: false};
    expected.cells[target] = {owner: target, bytes: [164,64], fg: row0 ? 3 : 7, bg: row0 ? 2 : 0, blink: false};
    expected.cells[target + 1] = {owner: target, bytes: null, fg: row0 ? 4 : 7, bg: row0 ? 1 : 0, blink: false};
    await expectOk(s.dispatch({type: kind === "move" ? "beginMoveBlock" : "beginCopyBlock"}));
    const [x,y] = positions[edge]; await expectOk(s.dispatch({type: "positionPreview", x, y}));
    assert.equal(s.snapshot().preview.valid, true); assert.deepEqual(s.snapshot().preview.block.reference, {x: 1, y: 0});
    assert.deepEqual(s.snapshot().preview.display.candidateRender.state, expected);
    await expectOk(s.dispatch({type: "placePreview"})); assert.deepEqual(s.snapshot().state, expected);
    assert.deepEqual(s.snapshot().rectangle.footprint, {x: target % 6, y: Math.floor(target / 6), columns: 2, rows: 1, mask: [true,true]});
    const after = context(s); await expectOk(s.dispatch({type: "undo"})); assert.deepEqual(context(s), before);
    await expectOk(s.dispatch({type: "redo"})); assert.deepEqual(context(s), after);
});

for (const stage of ["cut-render", "cut-verify", "begin-render", "position-render", "place-render", "cancel-render"]) test(`revision shaped ${stage} keeps snapshot/checkpoint/Undo+Redo targets`, async () => {
    const {s, options} = await setup();
    await expectOk(s.dispatch({type: "commitText", text: "A", documentEpoch: s.snapshot().documentEpoch})); const redoState = s.snapshot().state;
    await expectOk(s.dispatch({type: "undo"})); await expectOk(rect(s, 2,0,2,1));
    if (["position-render", "place-render", "cancel-render"].includes(stage)) await expectOk(s.dispatch({type: "beginMoveBlock"}));
    const before = s.snapshot(); options.renderFailure = stage !== "cut-verify"; options.verifyFailure = stage === "cut-verify";
    const cmd = {"cut-render": {type: "cutSelection"}, "cut-verify": {type: "cutSelection"}, "begin-render": {type: "beginMoveBlock"},
        "position-render": {type: "positionPreview", x: -1, y: 0}, "place-render": {type: "placePreview"}, "cancel-render": {type: "cancelPreview"}}[stage];
    assert.equal((await s.dispatch(cmd)).ok, false); assert.deepEqual(s.snapshot(), before);
    options.renderFailure = options.verifyFailure = false;
    if (before.preview) await expectOk(s.dispatch({type: "cancelPreview"}));
    await expectOk(s.dispatch({type: "redo"})); assert.deepEqual(s.snapshot().state, redoState);
    await expectOk(s.dispatch({type: "undo"})); assert.deepEqual(s.snapshot().state, before.state); assert.equal(s.snapshot().dirty, false);
});
