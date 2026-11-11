"use strict";
const {editingFixture} = require("./edit-helpers");
function shapedFixture() {
    const {profile} = editingFixture();
    const block = {columns: 5, rows: 2, profileId: profile.id, profileHash: profile.fingerprint,
        reference: {x: 1, y: 1}, cells: [
            null, {owner: 1, bytes: [0xa4, 0x51], fg: 2, bg: 1, blink: false}, {owner: 1, bytes: null, fg: 4, bg: 3, blink: false},
            {owner: 3, bytes: [32], fg: 15, bg: 7, blink: false}, null,
            {owner: 5, bytes: [0xa2, 0xcc], fg: 6, bg: 5, blink: false}, {owner: 5, bytes: null, fg: 8, bg: 7, blink: false},
            null, {owner: 8, bytes: [65], fg: 3, bg: 2, blink: false}, null
        ]};
    return {profile, block, text: " 十  \n十 A "};
}
function htmlFor(payload) {
    return `<div data-moeb5-clipboard="${Buffer.from(JSON.stringify(payload)).toString("base64")}"></div>`;
}
function envelope(block, version = 3) { return {format: "moeb5ius-clipboard", version, block}; }
// Construct genuine pre-blink input before applying malformed-payload mutations.
function legacyBlock(block) {
    const value = structuredClone(block);
    for (const cell of value.cells) if (cell !== null) delete cell.blink;
    return value;
}
module.exports = {shapedFixture, htmlFor, envelope, legacyBlock};
