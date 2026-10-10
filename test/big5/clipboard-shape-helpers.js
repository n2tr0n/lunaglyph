"use strict";
const {editingFixture} = require("./edit-helpers");
function shapedFixture() {
    const {profile} = editingFixture();
    const block = {columns: 5, rows: 2, profileId: profile.id, profileHash: profile.fingerprint,
        reference: {x: 1, y: 1}, cells: [
            null, {owner: 1, bytes: [0xa4, 0x51], fg: 2, bg: 1}, {owner: 1, bytes: null, fg: 4, bg: 3},
            {owner: 3, bytes: [32], fg: 15, bg: 7}, null,
            {owner: 5, bytes: [0xa2, 0xcc], fg: 6, bg: 5}, {owner: 5, bytes: null, fg: 8, bg: 7},
            null, {owner: 8, bytes: [65], fg: 3, bg: 2}, null
        ]};
    return {profile, block, text: " 十  \n十 A "};
}
function htmlFor(payload) {
    return `<div data-moeb5-clipboard="${Buffer.from(JSON.stringify(payload)).toString("base64")}"></div>`;
}
function envelope(block, version = 2) { return {format: "moeb5ius-clipboard", version, block}; }
module.exports = {shapedFixture, htmlFor, envelope};
