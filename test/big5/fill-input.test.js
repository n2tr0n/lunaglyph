const test = require("node:test"), assert = require("node:assert/strict");
const {bindInput} = require("../../app/big5/input");
const {createSession} = require("../../app/big5/session");
const {profile, rendering} = require("./helpers");

// Only the DOM boundary is supplied here: event routing, queues, admission,
// document operations and history use the real bindInput and session.
function fixture() {
    const originals = Object.fromEntries(["document", "window"].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
    const documentTarget = new EventTarget(), windowTarget = new EventTarget();
    class Element extends EventTarget {
        constructor(tag) { super(); this.tag = tag; this.dataset = {}; this.value = ""; }
        setAttribute() {}
        closest() { return this.tag === "textarea" ? this : null; }
        focus() { documentTarget.activeElement = this; }
        remove() {}
        getBoundingClientRect() { return {left: 0, top: 0, width: 800, height: 460}; }
        hasPointerCapture() { return false; }
    }
    let sink;
    documentTarget.createElement = tag => new Element(tag);
    documentTarget.body = {appendChild(element) { sink = element; }};
    documentTarget.activeElement = null;
    globalThis.document = documentTarget; globalThis.window = windowTarget;
    const p = profile(), element = new Element("div");
    const session = createSession({profile: p, rendering: rendering(), io: {}, renderer: {
        glyphStatus: () => ({available: true}), async render(state) { return {state}; }
    }});
    let tool = "fill", bg = 3;
    const input = bindInput({element, snapshot: session.snapshot, command: session.dispatch,
        getTool: () => tool,
        getStampChoice: () => ({bytes: [65], fg: 7, bg: 0, profileHash: p.fingerprint}),
        captureFill() {
            const status = session.snapshot(), capturedBg = bg;
            return (cell, admitted) => session.fillArtwork({type: "fillColor", ...cell,
                pixelX: 5, pixelY: 5, color: capturedBg, documentEpoch: status.documentEpoch, profileHash: p.fingerprint}, admitted);
        }});
    function event(target, type, pointerId = 17, x = 0) {
        const e = new Event(type, {cancelable: true});
        Object.assign(e, {pointerId, pointerType: "mouse", isPrimary: true, button: 0,
            buttons: type === "pointerup" ? 0 : 1, clientX: x * 10 + 5, clientY: 5,
            altKey: false, ctrlKey: false, metaKey: false, shiftKey: false});
        target.dispatchEvent(e);
    }
    return {session, input, element, sink, windowTarget, event,
        choose(nextTool, nextBg = bg) { tool = nextTool; bg = nextBg; },
        dispose() {
            input.dispose();
            for (const key of ["document", "window"]) {
                if (originals[key]) Object.defineProperty(globalThis, key, originals[key]);
                else delete globalThis[key];
            }
        }};
}
const context = session => {
    const {state, cursor, selection, rectangle} = session.snapshot();
    return {state, cursor, selection, rectangle};
};

for (const [reason, freshTool] of [["window blur", "fill"], ["sink blur", "stamp"],
    ["resetForDocument", "fill"], ["resetForShortcut", "stamp"]]) {
    // Break caught: a settled Fill's missing pointerup leaves fillGesture owned
    // by pointer 17, swallowing the first fresh press from pointer 29 after reset.
    test(`${reason} after settled Fill without pointerup admits the first fresh ${freshTool} click from another pointer`, async () => {
        const f = fixture(), {session, input, event, element} = f;
        try {
            const original = context(session), filled = structuredClone(original);
            for (const cell of filled.state.cells) cell.bg = 3;
            event(element, "pointerdown", 17); await input.idle();
            assert.deepEqual(context(session), filled, "old click fully settled before blur/reset; no pointerup");
            assert.equal(session.snapshot().dirty, true); assert.equal(session.snapshot().canUndo, true);
            if (reason === "window blur") event(f.windowTarget, "blur");
            else if (reason === "sink blur") event(f.sink, "blur");
            else input[reason]();
            f.choose(freshTool, 5);
            const fresh = structuredClone(filled);
            if (freshTool === "fill") for (const cell of fresh.state.cells) cell.bg = 5;
            else fresh.state.cells[4] = {owner: 4, bytes: [65], fg: 7, bg: 0, blink: false};
            event(element, "pointerdown", 29, 4); event(element, "pointerup", 29, 4);
            await input.idle();
            assert.deepEqual(context(session), fresh,
                "first fresh click must edit immediately, not wait for a swallowed press/up to clear stale ownership");

            // Missing-up recovery must not remove the exactly-one compatibility
            // suppression: the following legacy event cannot Stamp, the next can.
            f.choose("stamp"); event(element, "mousedown", 29, 6); await input.idle();
            assert.deepEqual(context(session), fresh, "one following legacy mousedown remains suppressed");
            event(element, "mousedown", 29, 6); await input.idle();
            const later = structuredClone(fresh); later.state.cells[6] = {owner: 6, bytes: [65], fg: 7, bg: 0, blink: false};
            assert.deepEqual(context(session), later, "later legacy Stamp compatibility still edits exact bytes/colours");
            await session.dispatch({type: "undo"}); assert.deepEqual(context(session), fresh);
            await session.dispatch({type: "undo"}); assert.deepEqual(context(session), filled);
            await session.dispatch({type: "redo"}); assert.deepEqual(context(session), fresh);
            await session.dispatch({type: "undo"}); await session.dispatch({type: "undo"});
            assert.deepEqual(context(session), original); assert.equal(session.snapshot().dirty, false);
            assert.equal(session.snapshot().canUndo, false); assert.equal(session.snapshot().canRedo, true);
        } finally { f.dispose(); }
    });
}
