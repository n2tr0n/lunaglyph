"use strict";
const {createBlank} = require("../../app/big5/model");
const {profile, rendering} = require("./helpers");

function editingFixture() {
    const p = profile();
    const state = structuredClone(createBlank({columns: 6, rows: 2, profile: p, rendering: rendering()}));
    state.cells[1] = {owner: 1, bytes: [0xa2, 0x69], fg: 3, bg: 0, blink: false};
    state.cells[2] = {owner: 1, bytes: null, fg: 4, bg: 1, blink: false};
    state.cells[6] = {owner: 6, bytes: [0xa2, 0x69], fg: 2, bg: 0, blink: false};
    state.cells[7] = {owner: 6, bytes: null, fg: 5, bg: 2, blink: false};
    return {state, profile: p};
}

module.exports = {editingFixture};
