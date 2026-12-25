const test = require("node:test");
const assert = require("node:assert/strict");
const pages = require("./bank-page-fixture");
const nav = page => ({group: "all", pages: pages({all: page})});
const pageCounts = pages({drawing:1, punctuation:1, ascii:8, all:9});
function create(options) {
    let factory;
    try { factory = require("../../app/big5/bank-navigation").createBankNavigationPersistence; } catch (error) { if (error.code !== "MODULE_NOT_FOUND") throw error; }
    assert.equal(typeof factory, "function", "Navigation persistence lifecycle must be implemented");
    return factory({profileHash: "a".repeat(64), pageCounts, ...options});
}
test("late read cannot overwrite newer navigation and ordered writes capture caller data", async () => {
    let release, restored = [], writes = [], feedback = [];
    const p = create({read: () => new Promise(resolve => { release = resolve; }), write: async (hash, value) => { writes.push(value); return {ok: true, navigation: value}; },
        restore: value => { restored.push(value); return true; }, feedback: value => feedback.push(value)});
    await Promise.resolve();
    const value = nav(2); p.changed(value); value.pages.all = 8;
    p.changed(nav(3)); release({ok: true, navigation: nav(1)});
    await p.idle(); assert.deepEqual(restored, []); assert.deepEqual(writes, [nav(2), nav(3)]);
    p.dispose();
});
test("validated remembered navigation restores; malformed/bounds/failure records show recovery feedback", async () => {
    for (const response of [{ok: true, navigation: nav(4)}, {ok: true, navigation: nav(1657)}, {ok: false, error: {message: "malformed saved data"}}]) {
        const restored = [], feedback = [];
        const p = create({read: async () => response, write: async () => {}, restore: value => { restored.push(value); return true; }, feedback: value => feedback.push(value)});
        await p.idle();
        assert.equal(restored.length, response.ok && response.navigation.pages.all === 4 ? 1 : 0);
        if (!restored.length) assert.ok(feedback.some(message => /not restored/i.test(message)));
        p.dispose();
    }
});
test("disposed resource activation ignores old reads; failed writes leave local choice usable with warning", async () => {
    let release, restores = 0, warning;
    const p = create({read: () => new Promise(resolve => { release = resolve; }), write: async () => { throw Error("disk full"); }, restore: () => { restores++; }, feedback: value => { warning = value; }});
    await Promise.resolve(); p.changed(nav(3)); await p.writesIdle(); assert.match(warning, /not remembered.*disk full/i);
    p.dispose(); release({ok: true, navigation: nav(1)}); await p.idle(); assert.equal(restores, 0);
});

test("resource disposal cancels publication but drains every already-captured navigation write", async () => {
    let release, entered, writes = [];
    const gate = new Promise(resolve => { release = resolve; }), reached = new Promise(resolve => { entered = resolve; });
    const p = create({read: async () => ({ok: true, navigation: null}),
        write: async (hash, value) => { writes.push(value.pages.all); if (writes.length === 1) { entered(); await gate; } return {ok: true, navigation: value}; },
        restore: () => true, feedback: () => assert.fail("Disposed UI cannot publish feedback")});
    p.changed(nav(1)); p.changed(nav(2)); await reached;
    p.dispose(); release(); await p.writesIdle();
    assert.deepEqual(writes, [1, 2], "Profile replacement must not silently drop queued navigation");
});

test("a saved private bank falls back without writing when its rendering policy is absent", async () => {
    const p = create({read: async () => ({ok:true, navigation:{group:"private-slots", pages:pages({all:2,"private-slots":4})}}),
        write: async () => assert.fail("restore must not write"), feedback: assert.fail,
        restore: value => { assert.deepEqual(value, nav(2)); return true; }});
    await p.idle();
});

test("same-profile private slots cannot invalidate a valid saved active bank", async () => {
    let restored;
    const p = create({pageCounts:pages({all:1644,"private-slots":13}),
        read: async () => ({ok:true,navigation:{group:"private-slots",pages:pages({all:1656,"private-slots":3})}}),
        write: async () => assert.fail("restore must not write"), feedback: assert.fail,
        restore: value => { restored=value; return true; }});
    await p.idle();
    assert.deepEqual(restored,{group:"private-slots",pages:pages({all:1643,"private-slots":3})});
});

test("a smaller Other bank cannot invalidate the saved ASCII bank", async () => {
    const p = create({pageCounts:pages({ascii:8,all:1646,other:58}),
        read: async () => ({ok:true,navigation:{group:"ascii", pages:pages({ascii:3,all:1656,other:68})}}),
        write: async () => assert.fail("restore must not write"), feedback: assert.fail,
        restore: value => {
            assert.deepEqual(value,{group:"ascii",pages:pages({ascii:3,all:1645,other:57})});
            return true;
        }});
    await p.idle();
});
