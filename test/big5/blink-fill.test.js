"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const {profile, rendering} = require("./helpers");
const {createBlank} = require("../../app/big5/model");
const {createEditorSnapshot} = require("../../app/big5/edit-cursor");
const {planFill} = require("../../app/big5/fill-edit");
const {planColorizeBatch} = require("../../app/big5/colorize-edit");
const p = profile();
const blank = columns => structuredClone(createBlank({columns,rows:1,profile:p,rendering:rendering()}));
const fill = (state, x, color = 14, pixelY = 5) => planFill(createEditorSnapshot(state,{},p),
    {type:"fillColor",x,y:0,pixelX:5,pixelY,color,documentEpoch:0,profileHash:p.fingerprint},p);
test("fill_blink_helper_cannot_change_unselected_hidden_pixels", () => {
    const state = blank(3);
    state.cells[0].bg = 4; state.cells[0].blink = true;
    state.cells[2] = {owner:2,bytes:[65],fg:7,bg:0,blink:false};
    const result = fill(state,1);
    // A blinking helper full block with FG=BG retains both phases exactly.
    assert.equal(result.snapshot.state.cells[0].blink,true);
    assert.equal(result.snapshot.state.cells[0].fg,4);
    assert.equal(result.snapshot.state.cells[0].bg,4);
    assert.equal(result.snapshot.state.cells[1].fg,14);
    assert.equal(result.snapshot.state.cells[1].blink,false);
    assert.deepEqual(result.snapshot.state.cells[2],state.cells[2]);
});
test("partial conversion skips a blinking unselected BG that full-block ink would expose", () => {
    const state = blank(4);
    // ▌: left half is all ink; right is BG. Left FG==BG is invisible.
    state.cells[0] = {owner:0,bytes:[0xa2,0x65],fg:2,bg:2,blink:true};
    state.cells[1] = {owner:0,bytes:null,fg:4,bg:0,blink:true};
    // Lower-half block's left is flat but right has an unselected foreground.
    const result = fill(state,1,14,0);
    assert.deepEqual(result.snapshot.state.cells.slice(0,2),state.cells.slice(0,2));
    assert.ok(result.diagnostics.some(d => d.code === "FILL_SKIPPED"));
    assert.deepEqual(result.snapshot.state.cells.map(cell => cell.blink),[true,true,false,false]);
});
test("colorize_preserves_blink_from_both_clicked_halves", () => {
    const state = blank(2);
    state.cells[0] = {owner:0,bytes:[0xa2,0xcc],fg:7,bg:0,blink:true};
    state.cells[1] = {owner:0,bytes:null,fg:7,bg:0,blink:false};
    for (const x of [0,1]) for (const split of [false,true]) {
        const result = planColorizeBatch(createEditorSnapshot(state,{},p), {brush:{paintFg:true,paintBg:true,fg:14,bg:4,
            ...(split ? {right:{fg:15,bg:5}} : {})},targets:[{x,y:0}]},p);
        assert.deepEqual(result.snapshot.state.cells.map(cell=>cell.blink),[true,false]);
        assert.deepEqual(result.snapshot.state.cells[0].bytes,[0xa2,0xcc]);
    }
});
