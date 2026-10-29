const test = require("node:test"), assert = require("node:assert/strict");
const input = require("../../app/big5/input");

// Break caught: cell-centre snapping, double rounding, or viewport coordinates
// used as native pixels selects the wrong side of a block edge after zoom/scroll.
test("Fill pointer resolves literal native block edges through scaled and scrolled container bounds", () => {
    assert.equal(typeof input.fillPointFromPointer, "function", "Fill-specific native point capture exists");
    const state = {columns: 80, rows: 23};
    for (const scale of [0.75, 1, 1.5]) {
        const rect = {left: -37.125, top: -91.625, width: 800 * scale, height: 460 * scale};
        const element = {getBoundingClientRect: () => rect};
        for (const [nativeX, nativeY, want] of [
            [57.5, 49.5, {x: 5, y: 2, pixelX: 7, pixelY: 9}],
            [58.5, 50.5, {x: 5, y: 2, pixelX: 8, pixelY: 10}],
            [60.5, 40.5, {x: 6, y: 2, pixelX: 0, pixelY: 0}],
            [799.5, 459.5, {x: 79, y: 22, pixelX: 9, pixelY: 19}]
        ]) assert.deepEqual(input.fillPointFromPointer({clientX: rect.left + nativeX * scale, clientY: rect.top + nativeY * scale}, element, state), want);
        for (const [nativeX, nativeY] of [[-0.5, 0], [800, 0], [0, -0.5], [0, 460]]) {
            assert.equal(input.fillPointFromPointer({clientX: rect.left + nativeX * scale, clientY: rect.top + nativeY * scale}, element, state), null);
        }
    }
});

test("Fill point refuses nonfinite and empty bounds without changing ordinary cell snapping", () => {
    assert.equal(typeof input.fillPointFromPointer, "function");
    const state = {columns: 80, rows: 23}, rect = {left: 10.25, top: 20.75, width: 800, height: 460};
    for (const value of [NaN, Infinity, -Infinity]) {
        assert.equal(input.fillPointFromPointer({clientX: value, clientY: 30}, {getBoundingClientRect: () => rect}, state), null);
        assert.equal(input.fillPointFromPointer({clientX: 20, clientY: value}, {getBoundingClientRect: () => rect}, state), null);
    }
    for (const change of [{width: 0}, {height: 0}, {width: -1}, {height: Infinity}]) {
        assert.equal(input.fillPointFromPointer({clientX: 20, clientY: 30}, {getBoundingClientRect: () => ({...rect, ...change})}, state), null);
    }
    const element = {getBoundingClientRect: () => rect}, event = {clientX: 28.75, clientY: 51.25};
    assert.deepEqual(input.cellFromPointer(event, element, state), {x: 1, y: 1});
    assert.deepEqual(input.fillPointFromPointer(event, element, state), {x: 1, y: 1, pixelX: 8, pixelY: 10});
});
