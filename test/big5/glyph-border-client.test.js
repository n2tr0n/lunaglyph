const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const settings = {version: 1, visible: true, color: "#b0e8ff"};
const snap = revision => ({revision, settings: {...settings, color: revision ? "#123456" : settings.color}});
function deferred() { let resolve; const promise = new Promise(r => { resolve = r; }); return {promise, resolve}; }
function setup() {
    assert.ok(fs.existsSync(path.join(__dirname, "../../app/big5/glyph-border-client.js")), "glyph settings client contract missing");
    const {createGlyphBorderClient} = require("../../app/big5/glyph-border-client");
    const initial = deferred(), reply = deferred(), publications = [], requests = []; let listener, removed = 0;
    const client = createGlyphBorderClient({read: () => { assert.equal(typeof listener, "function", "subscribe must precede read"); return initial.promise; }, write: request => { requests.push(request); return reply.promise; }, onChanged: fn => { listener = fn; return () => { removed++; }; }, publish: value => publications.push(value)});
    return {client, initial, reply, publications, requests, event: value => listener(value), get removed() { return removed; }};
}
test("event before read prevents rollback, inconsistent equal revision and malformed events ignored", async () => {
    const s = setup(), start = s.client.start(); s.event(snap(2)); s.initial.resolve({ok: true, snapshot: snap(0)}); await start;
    assert.deepEqual(s.client.snapshot(), snap(2));
    s.event({revision: 2, settings}); s.event({revision: -1, settings}); assert.deepEqual(s.client.snapshot(), snap(2));
    const copy = s.client.snapshot(); copy.settings.color = "#000000"; assert.equal(s.client.snapshot().settings.color, "#123456");
});
test("apply publishes only committed data, captures request and ignores older successful reply", async () => {
    const s = setup(); s.initial.resolve({ok: true, snapshot: snap(0)}); await s.client.start();
    const draft = {...settings, visible: false}, apply = s.client.apply(draft, 0); draft.visible = true;
    assert.equal(s.requests[0].settings.visible, false); assert.deepEqual(s.client.snapshot(), snap(0));
    s.event(snap(3)); s.reply.resolve({ok: true, snapshot: snap(1)}); const result = await apply;
    assert.equal(result.ok, true); assert.equal(result.snapshot.revision, 1); assert.equal(s.client.snapshot().revision, 3); await s.client.idle();
});
test("conflict response remains a conflict despite newer event", async () => {
    const s = setup(); s.initial.resolve({ok: true, snapshot: snap(0)}); await s.client.start();
    const apply = s.client.apply(settings, 0); s.event(snap(4));
    s.reply.resolve({ok: false, error: {code: "GLYPH_BORDER_CONFLICT", message: "changed"}, snapshot: snap(2)});
    const result = await apply; assert.equal(result.ok, false); assert.equal(result.error.code, "GLYPH_BORDER_CONFLICT"); assert.equal(result.snapshot.revision, 2); assert.equal(s.client.snapshot().revision, 4);
});
for (const phase of ["read", "apply"]) test(`dispose during ${phase} removes listener and suppresses late publications`, async () => {
    const s = setup(), start = s.client.start(); let pending = start;
    if (phase === "apply") { s.initial.resolve({ok: true, snapshot: snap(0)}); await start; pending = s.client.apply(settings, 0); }
    const count = s.publications.length; s.client.dispose(); s.client.dispose(); s.event(snap(5));
    s.initial.resolve({ok: true, snapshot: snap(1)}); s.reply.resolve({ok: true, snapshot: snap(2)}); await pending; await s.client.idle();
    assert.equal(s.removed, 1); assert.equal(s.publications.length, count);
});
test("invalid apply and duplicate pending writes never replace committed state", async () => {
    const s = setup(); s.initial.resolve({ok: true, snapshot: snap(0)}); await s.client.start();
    assert.equal((await s.client.apply({...settings, color: "red"}, 0)).error.code, "GLYPH_BORDER_INVALID");
    assert.equal((await s.client.apply(settings, -1)).error.code, "GLYPH_BORDER_INVALID");
    const apply = s.client.apply(settings, 0);
    assert.equal((await s.client.apply(settings, 0)).error.code, "GLYPH_BORDER_PENDING"); assert.equal(s.requests.length, 1);
    s.reply.resolve({ok: false, error: {code: "GLYPH_BORDER_SAVE_FAILED", message: "disk full"}});
    assert.equal((await apply).error.code, "GLYPH_BORDER_SAVE_FAILED"); assert.deepEqual(s.client.snapshot(), snap(0));
    s.client.dispose(); assert.equal((await s.client.apply(settings, 0)).error.code, "UNAUTHORIZED");
});
test("publication failure cannot misreport a durable apply as a failed save", async () => {
    const {createGlyphBorderClient} = require("../../app/big5/glyph-border-client");
    const client = createGlyphBorderClient({read: () => ({ok: true, snapshot: snap(0)}), write: () => ({ok: true, snapshot: snap(1)}), onChanged: () => () => {}, publish: () => { throw Error("view retired"); }});
    await client.start(); const result = await client.apply(settings, 0);
    assert.equal(result.ok, true); assert.equal(result.snapshot.revision, 1); assert.equal(client.snapshot().revision, 1);
});
