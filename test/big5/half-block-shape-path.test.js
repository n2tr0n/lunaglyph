"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
let api = {};
try { api = require("../../app/big5/half-block-shape-path"); } catch (e) { if (e.code !== "MODULE_NOT_FOUND") throw e; }
function targets(family, origin, endpoint, fill = "outline", columns = 8, rows = 5) {
    assert.equal(typeof api.createHalfBlockShapeTargets, "function", "Half Block shape geometry is missing");
    return api.createHalfBlockShapeTargets({family, origin, endpoint, fill, columns, rows});
}
const p = (x, hy) => ({x, hy});
test("click, inclusive lines and opposite-corner rectangles use square half cells", () => {
    assert.deepEqual(targets("Line", p(2, 3), p(2, 3)), [p(2, 3)]);
    assert.deepEqual(targets("Line", p(2, 3), p(2, 5)), [p(2, 3), p(2, 4), p(2, 5)]);
    assert.deepEqual(targets("Line", p(2, 5), p(2, 3)), [p(2, 5), p(2, 4), p(2, 3)]);
    const outline = [p(2,2),p(3,2),p(4,2),p(2,3),p(4,3),p(2,4),p(3,4),p(4,4)];
    assert.deepEqual(targets("Rectangle", p(2,2),p(4,4)), outline);
    assert.deepEqual(targets("Rectangle", p(4,4),p(2,2)), outline);
    assert.deepEqual(targets("Rectangle", p(2,2),p(4,4),"filled"), [p(2,2),p(3,2),p(4,2),p(2,3),p(3,3),p(4,3),p(2,4),p(3,4),p(4,4)]);
});
test("centre-out ellipse, degeneracy and clipping never recenter", () => {
    const circle = [p(4,3),p(3,4),p(5,4),p(4,5)];
    assert.deepEqual(targets("Ellipse",p(4,4),p(5,5)), circle);
    assert.deepEqual(targets("Ellipse",p(4,4),p(3,3)), circle);
    assert.deepEqual(targets("Ellipse",p(4,4),p(5,5),"filled"), [p(4,3),p(3,4),p(4,4),p(5,4),p(4,5)]);
    assert.deepEqual(targets("Ellipse",p(0,0),p(1,1)), [p(1,0),p(0,1)]);
    for (const fill of ["outline","filled"]) {
        assert.deepEqual(targets("Ellipse",p(2,2),p(2,4),fill),[p(2,0),p(2,1),p(2,2),p(2,3),p(2,4)]);
        assert.deepEqual(targets("Rectangle",p(2,2),p(2,4),fill),[p(2,2),p(2,3),p(2,4)]);
    }
});
test("integer-line ties and all octants match the accepted stepping convention", () => {
    for (const [end,want] of [
        [p(6,5),[p(4,4),p(5,4),p(6,5)]], [p(5,6),[p(4,4),p(4,5),p(5,6)]],
        [p(2,5),[p(4,4),p(3,4),p(2,5)]], [p(3,6),[p(4,4),p(4,5),p(3,6)]],
        [p(6,3),[p(4,4),p(5,4),p(6,3)]], [p(5,2),[p(4,4),p(4,3),p(5,2)]],
        [p(2,3),[p(4,4),p(3,4),p(2,3)]], [p(3,2),[p(4,4),p(4,3),p(3,2)]]
    ]) assert.deepEqual(targets("Line",p(4,4),end),want);
});
test("maximum domain is bounded and ordinary or malformed coordinates are rejected", () => {
    const all=targets("Rectangle",p(0,0),p(79,599),"filled",80,300);
    assert.equal(all.length,48000);assert.deepEqual(all.at(-1),p(79,599));assert.equal(Object.isFrozen(all),true);
    const ellipse=targets("Ellipse",p(0,0),p(79,599),"filled",80,300);
    assert.ok(ellipse.length<=48000);assert.ok(ellipse.every(q=>q.x>=0&&q.x<80&&q.hy>=0&&q.hy<600));
    for(const q of [{x:1,y:1},p(-1,0),p(80,0),p(0,600),p(1.5,0)]) assert.throws(()=>targets("Line",q,p(0,0)));
});
