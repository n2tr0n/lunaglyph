"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {createEditHistory} = require("../../app/big5/edit-history");
const {createEditorSnapshot, moveCursor} = require("../../app/big5/edit-cursor");
const {planTextEdit} = require("../../app/big5/text-edit");
const {freeze} = require("../../app/big5/util");
const {editingFixture} = require("./edit-helpers");

function setup() {
    const {state, profile: realProfile} = editingFixture();
    let lookups = 0;
    // Count real mapping work, without substituting validation or lookup results.
    const profile = Object.freeze({...realProfile, lookup(bytes) { lookups++; return realProfile.lookup(bytes); }});
    const initial = createEditorSnapshot(state, {}, profile);
    return {profile, initial, history: createEditHistory(initial, profile), lookups: () => lookups};
}
function type(history, profile, byte = 65) {
    return history.commit(planTextEdit(history.snapshot(), {type: "type", bytes: [byte], fg: 6, bg: 3}, profile));
}

// Break caught: repeated owned-snapshot queries still walk every cell, or a
// newly owned move/commit/context snapshot is accidentally left off the fast path.
for (const stage of ["initial", "move", "commit", "no-op commit", "undo", "redo"]) {
    test(`repeated dirty queries reuse validated owned ${stage} snapshot`, () => {
        const {history, profile, lookups} = setup();
        if (stage === "move") history.move(moveCursor(history.snapshot(), {type: "right"}, profile));
        if (["commit", "undo", "redo"].includes(stage)) type(history, profile);
        if (["undo", "redo"].includes(stage)) history.undo();
        if (stage === "redo") history.redo();
        if (stage === "no-op commit") history.commit({snapshot: history.snapshot(), transaction: null, diagnostics: []});
        const owned = history.snapshot(), expected = ["commit", "redo"].includes(stage);
        assert.equal(history.isDirty(owned), expected);
        const calls = lookups();
        for (let i = 0; i < 4; i++) {
            assert.equal(history.isDirty(), expected);
            assert.equal(history.isDirty(owned), expected);
        }
        assert.equal(lookups(), calls, "repeated status queries must not repeat mapping validation");
        assert.strictEqual(history.snapshot(), owned);
    });
}

// Break caught: stale true/false entries survive a successful checkpoint change,
// including delayed completion of a save of an older immutable snapshot.
test("successful saves invalidate cached answers for current and historical snapshots", () => {
    const {history, profile} = setup();
    const original = history.snapshot();
    assert.equal(history.isDirty(original), false);
    const edited = type(history, profile);
    assert.equal(history.isDirty(edited), true);
    history.markSaved(edited);
    assert.equal(history.isDirty(edited), false);
    assert.equal(history.isDirty(original), true);
    history.markSaved(original);
    assert.equal(history.isDirty(edited), true);
    assert.equal(history.isDirty(original), false);
    assert.equal(history.canUndo(), true);
    assert.equal(history.canRedo(), false);
    assert.strictEqual(history.snapshot(), edited);
    history.undo();
    assert.equal(history.isDirty(), false);
    history.redo();
    assert.equal(history.isDirty(), true);
});

// Break caught: a rejected checkpoint changes saved state or clears good entries.
test("failed save leaves checkpoint and cached current answer intact", () => {
    const {history, profile, lookups} = setup();
    type(history, profile);
    assert.equal(history.isDirty(), true);
    const bad = structuredClone(history.snapshot());
    bad.cursor.x = -1;
    assert.throws(() => history.markSaved(bad), {code: "INVALID_CONTEXT"});
    const calls = lookups();
    assert.equal(history.isDirty(), true);
    assert.equal(lookups(), calls);
    history.undo();
    assert.equal(history.isDirty(), false);
});

// Break caught: using object identity or Object.isFrozen as sufficient trust
// lets a caller mutate a previously checked external candidate without rechecking.
for (const kind of ["mutable", "shallow-frozen", "deeply-frozen", "other-history"]) {
    test(`${kind} candidates stay on the validating path`, () => {
        const {history, initial, profile, lookups} = setup();
        let candidate = structuredClone(initial);
        if (kind === "shallow-frozen") Object.freeze(candidate);
        if (kind === "deeply-frozen") freeze(candidate);
        if (kind === "other-history") candidate = createEditHistory(initial, profile).snapshot();
        assert.equal(history.isDirty(candidate), false);
        const calls = lookups();
        assert.equal(history.isDirty(candidate), false);
        assert(lookups() > calls, "external candidates must be revalidated even when frozen");
        if (["mutable", "shallow-frozen"].includes(kind)) {
            candidate.state.cells[0].bytes[0] = 65;
            assert.equal(history.isDirty(candidate), true);
            candidate.state.cells[0].bytes[0] = 0;
            assert.throws(() => history.isDirty(candidate), {code: "INVALID_STATE"});
        }
        assert.equal(history.isDirty(), false);
    });
}

// Break caught: a state-keyed shortcut bypasses validation of caller context.
test("external wrappers around owned state cannot bypass cursor or rectangle validation", () => {
    const {history} = setup();
    const owned = history.snapshot();
    assert.equal(history.isDirty(owned), false);
    const candidate = {...owned, cursor: {...owned.cursor}};
    assert.equal(history.isDirty(candidate), false);
    candidate.cursor.x = -1;
    assert.throws(() => history.isDirty(candidate), {code: "INVALID_CONTEXT"});
    assert.throws(() => history.isDirty({...owned, rectangle: {}}), {code: "INVALID_CONTEXT"});
    assert.equal(history.isDirty(), false);
});

// Break caught: candidate validation results or saved answers leak between
// instances/profiles, or failed candidate queries poison the current entry.
test("instances keep separate checkpoints and reject foreign mapping identities", () => {
    const {history, initial, profile} = setup();
    const other = createEditHistory(initial, profile);
    const edited = type(other, profile);
    other.markSaved(edited);
    assert.equal(history.isDirty(), false);
    assert.equal(other.isDirty(history.snapshot()), true);
    assert.equal(history.isDirty(edited), true);
    const foreign = structuredClone(initial);
    foreign.state.profileHash = "f".repeat(64);
    assert.throws(() => history.isDirty(foreign), {code: "RESOURCE_MISMATCH"});
    assert.equal(history.isDirty(), false);
    assert.equal(other.isDirty(), false);
});

// Break caught: accepting inputs registers caller-owned references or freezes
// them, rather than owning a detached immutable copy.
test("cached owned snapshots remain detached from caller-owned inputs", () => {
    const {initial, profile} = setup();
    const input = structuredClone(initial);
    const history = createEditHistory(input, profile);
    assert.equal(history.isDirty(), false);
    input.state.cells[0].bytes[0] = 65;
    assert.equal(history.isDirty(input), true);
    assert.equal(history.isDirty(), false);
    assert.equal(history.snapshot().state.cells[0].bytes[0], 32);
    assert.equal(Object.isFrozen(input.state.cells[0].bytes), false);
    assert.throws(() => { history.snapshot().state.cells[0].bytes[0] = 66; }, TypeError);
});
