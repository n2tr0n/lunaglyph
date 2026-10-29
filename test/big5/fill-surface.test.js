const test = require("node:test"), assert = require("node:assert/strict");
const {existsSync} = require("node:fs");
const {profileData, rendering} = require("./helpers");
const {createProfile} = require("../../app/big5/profile");
const {createBlank} = require("../../app/big5/model");
const {createEditorSnapshot} = require("../../app/big5/edit-cursor");
const {planFill} = require("../../app/big5/fill-edit");
const data = profileData();
Array.from("▁▂▃▄▅▆▇█▏▎▍▌▋▊▉").forEach((unicode, i) => { data.pairs[(0xa262 + i).toString(16)] = unicode; });
Object.assign(data.pairs, {a1a1: "▀", a1a2: "▔", a1a3: "▕", a1a4: "░"});
const p = createProfile(data);
const point = (x = 0, y = 0, pixelX = 5, pixelY = 5) => ({x, y, pixelX, pixelY});
function blank(columns, rows = 1) { return structuredClone(createBlank({columns, rows, profile: p, rendering: rendering()})); }
function glyph(s, index, bytes, attrs = [{fg: 2, bg: 0}, {fg: 2, bg: 0}]) {
    for (let half = 0; half < bytes.length; half++) s.cells[index + half] = {owner: index, bytes: half ? null : bytes, ...attrs[half]};
    return s;
}
function region(state, seed) {
    const api = existsSync(require("node:path").resolve("app/big5/fill-surface.js")) ? require("../../app/big5/fill-surface") : {};
    assert.equal(typeof api.findFillRegion, "function", "visible surface traversal exists");
    return api.findFillRegion(state, seed, p);
}
function fill(state, seed, color = 1) {
    return planFill(createEditorSnapshot(state, {}, p), {type: "fillColor", ...seed, color, documentEpoch: 0, profileHash: p.fingerprint}, p);
}

// Break caught: treating FG/BG as separate buckets or using byte ownership as a barrier.
test("green space and full-block foreground form one component from every physical seed", () => {
    const s = glyph(blank(3), 1, [0xa2, 0x69]); s.cells[0].bg = 2;
    s.source = {rawBytes: [0xa2, 0x69, 27], diagnostics: ["retained"]};
    const expected = structuredClone(s); expected.cells[0].bg = 1; expected.cells[1].fg = expected.cells[2].fg = 1;
    for (let x = 0; x < 3; x++) {
        assert.deepEqual(region(s, point(x)), {color: 2, writes: [{index: 0, channels: ["bg"]}, {index: 1, channels: ["fg"]}, {index: 2, channels: ["fg"]}]});
        const r = fill(s, point(x)); assert.deepEqual(r.snapshot.state, expected); assert.deepEqual(r.transaction.before.state, s);
    }
    assert.equal(s.cells[0].bg, 2); assert.equal(s.cells[1].fg, 2);
});

test("split solid block edits only connected green half and preserves unused backgrounds", () => {
    const s = glyph(blank(3), 1, [0xa2, 0x69], [{fg: 2, bg: 5}, {fg: 4, bg: 2}]); s.cells[0].bg = 2;
    const expected = structuredClone(s); expected.cells[0].bg = expected.cells[1].fg = 1;
    assert.deepEqual(fill(s, point()).snapshot.state, expected);
    assert.deepEqual(region(s, point(2)), {color: 4, writes: [{index: 2, channels: ["fg"]}]});
});

test("vertical partial coverage joins on its left but a black gap separates right green spaces", () => {
    const s = glyph(blank(4), 1, [0xa2, 0x6d]); s.cells[0].bg = s.cells[3].bg = 2;
    const expected = structuredClone(s); expected.cells[0].bg = expected.cells[1].fg = expected.cells[2].fg = 1;
    expected.cells[1].bytes = [0xa2,0x69];
    assert.deepEqual(fill(s, point(1, 0, 7)).snapshot.state, expected);
    assert.deepEqual(region(s, point(1, 0, 8)), {color: 0, writes: [{index: 1, channels: ["bg"]}, {index: 2, channels: ["bg"]}]});
    assert.deepEqual(region(s, point(3)), {color: 2, writes: [{index: 3, channels: ["bg"]}]});
});

test("all fifteen rectangular masks use literal edges and never recolour unused channels", () => {
    const cases = [
        [0x62, 0, 17, 19, 19], [0x63, 0, 15, 19, 19], [0x64, 0, 12, 19, 19],
        [0x65, 0, 10, 19, 19], [0x66, 0, 7, 19, 19], [0x67, 0, 5, 19, 19],
        [0x68, 0, 2, 19, 19], [0x69, 0, 0, 19, 19], [0x6a, 0, 0, 0, 19],
        [0x6b, 0, 0, 2, 19], [0x6c, 0, 0, 5, 19], [0x6d, 0, 0, 7, 19],
        [0x6e, 0, 0, 10, 19], [0x6f, 0, 0, 12, 19], [0x70, 0, 0, 15, 19]
    ];
    for (const [trail, x0, y0, x1, y1] of cases) {
        const s = glyph(blank(2), 0, [0xa2, trail]);
        // Every native seed must choose the literal foreground or background, not
        // an ideal Unicode fraction or a region derived from the production mask.
        for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) {
            const foreground = x >= x0 && x <= x1 && y >= y0 && y <= y1;
            const expectedWrites = [];
            for (let half = 0; half < 2; half++) {
                const fgArea = Math.max(0, Math.min(x1, half * 10 + 9) - Math.max(x0, half * 10) + 1) * (y1 - y0 + 1);
                if (foreground ? fgArea > 0 : fgArea < 200) expectedWrites.push({index: half, channels: [foreground ? "fg" : "bg"]});
            }
            assert.deepEqual(region(s, point(Math.floor(x / 10), 0, x % 10, y)), {color: foreground ? 2 : 0, writes: expectedWrites}, `A2${trail.toString(16)} at ${x},${y}`);
        }
    }
});

test("partial-block background joins neighbouring full-block foreground across channel types", () => {
    const s = glyph(glyph(blank(4), 0, [0xa2, 0x65], [{fg: 4, bg: 2}, {fg: 4, bg: 2}]), 2, [0xa2, 0x69]);
    const expected = structuredClone(s); expected.cells[0].fg = expected.cells[1].fg = expected.cells[2].fg = expected.cells[3].fg = 1;
    expected.cells[0].bytes = [0xa2,0x69];
    assert.deepEqual(fill(s, point(0, 0, 5, 9)).snapshot.state, expected);
});

test("same-colour FG and BG join internally and touched partial replaces unrelated split colours", () => {
    const s = glyph(blank(2), 0, [0xa2, 0x65], [{fg: 2, bg: 2}, {fg: 4, bg: 2}]);
    const expected = structuredClone(s); expected.cells[0].fg = expected.cells[1].fg = 1;
    expected.cells[0].bytes = [0xa2,0x69];
    assert.deepEqual(fill(s, point(0, 0, 5, 15)).snapshot.state, expected);
});

test("hidden non-block halves are independent flat surfaces; visible unsupported units are whole barriers", () => {
    const s = glyph(blank(2), 0, [0xa4, 0x40], [{fg: 2, bg: 2}, {fg: 4, bg: 4}]);
    const expected = structuredClone(s); expected.cells[0].fg = expected.cells[0].bg = 1;
    assert.deepEqual(fill(s, point()).snapshot.state, expected);
    for (const bytes of [[65], [0xa4,0x40], [0xa2,0xab], [0xa1,0xa1], [0xa1,0xa2], [0xa1,0xa3], [0xa1,0xa4]]) {
        const b = glyph(blank(bytes.length), 0, bytes);
        for (let x = 0; x < bytes.length; x++) assert.equal(region(b, point(x)), null);
    }
    s.cells[1].fg = 7; assert.equal(region(s, point()), null, "visible partner makes entire ordinary glyph a barrier");
});

test("diagonal islands, holes and physical row edges never become connecting edges", () => {
    const s = blank(3, 2);
    for (let i = 0; i < 6; i++) s.cells[i] = {owner: i, bytes: [35], fg: 7, bg: 0};
    for (const i of [2, 3, 4]) s.cells[i] = {owner: i, bytes: [32], fg: 7, bg: 2};
    assert.deepEqual(region(s, point(2)), {color: 2, writes: [{index: 2, channels: ["bg"]}]});
    assert.deepEqual(region(s, point(0, 1)), {color: 2, writes: [{index: 3, channels: ["bg"]}, {index: 4, channels: ["bg"]}]});
});

test("bright foreground-only fill and connected partial BG at far edge both succeed", () => {
    const s = glyph(blank(3), 0, [0xa2, 0x69]); s.cells[2] = {owner: 2, bytes: [35], fg: 7, bg: 0};
    const expected = structuredClone(s); expected.cells[0].fg = expected.cells[1].fg = 10;
    assert.deepEqual(fill(s, point(), 10).snapshot.state, expected);
    assert.equal(fill(expected, point(), 10).transaction, null, "same bright source is a noop");
    const large = blank(80);
    for (let i = 0; i < 78; i += 2) glyph(large, i, [0xa2, 0x69]);
    glyph(large, 78, [0xa2,0x65], [{fg:4,bg:2},{fg:4,bg:2}]);
    const before = structuredClone(large), want = structuredClone(large), r = fill(large, point(), 10);
    for (const cell of want.cells) cell.fg = 10;
    want.cells[78].bytes = [0xa2,0x69];
    assert.equal(r.refused, false); assert.deepEqual(r.snapshot.state, want); assert.deepEqual(large, before);
    assert.deepEqual(r.transaction.before.state, before);
});

test("strict local native-pixel request rejects malformed own data without reading accessors or traps", () => {
    const s = blank(2), good = {type: "fillColor", ...point(), color: 1, documentEpoch: 0, profileHash: p.fingerprint};
    let reads = 0;
    const getter = {...good}; Object.defineProperty(getter, "pixelX", {enumerable: true, get() { reads++; return 5; }});
    const proxy = new Proxy(good, {getPrototypeOf() { reads++; throw Error("trap"); }});
    for (const request of [{...good, pixelX: 10}, {...good, pixelY: -1}, {...good, pixelX: NaN}, {...good, color: 16}, {...good, bg: 3}, {...good, [Symbol()]: 1}, getter, proxy]) {
        assert.throws(() => planFill(createEditorSnapshot(s, {}, p), request, p), e => e.code === "INVALID_COMMAND");
    }
    assert.equal(reads, 0);
});
