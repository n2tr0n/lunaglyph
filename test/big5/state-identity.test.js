"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {stateIdentity} = require("../../app/big5/state-identity");
const {createBlank} = require("../../app/big5/model");
const {profile, rendering} = require("./helpers");
const blank = () => createBlank({columns: 4, rows: 1, profile: profile(), rendering: rendering()});

// Break caught: extracting the identity helper changes the existing save identity.
test("identity matches the frozen pre-extraction blank-state digest", () => {
    assert.equal(stateIdentity(blank()), "28f518291a187289cce56bd7c09a7cc980f537560967335e34d02deeaa88be46");
});

// Break caught: serialization order becomes document identity, or hashing mutates input.
test("identity ignores object key order without mutating the input", () => {
    const input = structuredClone(blank()), captured = structuredClone(input);
    const reordered = Object.fromEntries(Object.entries(input).reverse());
    reordered.rendering = Object.fromEntries(Object.entries(input.rendering).reverse());
    assert.equal(stateIdentity(reordered), stateIdentity(input));
    assert.deepEqual(input, captured);
});

// Break caught: byte aliases, individual cell colours or rendering metadata are omitted.
test("identity includes exact encoded bytes, half attributes and rendering metadata", () => {
    const original = structuredClone(blank());
    original.cells[0] = {owner: 0, bytes: [0xa2, 0xcc], fg: 7, bg: 0};
    original.cells[1] = {owner: 0, bytes: null, fg: 3, bg: 1};
    const alias = structuredClone(original); alias.cells[0].bytes = [0xa4, 0x51];
    const right = structuredClone(original); right.cells[1].fg = 4;
    const metadata = structuredClone(original); metadata.rendering.baselinePx = 16;
    for (const changed of [alias, right, metadata]) assert.notEqual(stateIdentity(changed), stateIdentity(original));
});
