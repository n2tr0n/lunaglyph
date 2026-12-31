const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const file = path.resolve(__dirname, "../../app/big5/personal-banks.js");
const api = fs.existsSync(file) ? require(file) : {};
const {profile} = require("./helpers");
const {createCharacterCatalog} = require("../../app/big5/character-banks");
const id = "a".repeat(32), second = "b".repeat(32), hash = "c".repeat(64);
function ready() { assert.equal(typeof api.reducePersonalBanks, "function", "Personal-bank operations must be implemented"); return api; }
function apply(state, op, options = {}) { ready(); return api.reducePersonalBanks(state, op, {createBankId: () => id, ...options}); }
function blank() { ready(); return api.emptyPersonalProfile(); }
const invalid = {code: "PERSONAL_BANK_INVALID"}, limit = {code: "PERSONAL_BANK_LIMIT"};
const keys = count => Array.from({length: count}, (_, i) => {
    const lead = 0x81 + Math.floor(i / 157), trail = i % 157;
    return Buffer.from([lead, trail < 63 ? 0x40 + trail : 0xa1 + trail - 63]).toString("hex");
});

test("favourites retain exact aliases and addition order without mutating prior snapshots", () => {
    let state = blank();
    for (const key of ["a2cc", "a451", "41"]) state = apply(state, {type: "favouriteAdd", key}).state;
    assert.equal(profile().lookup([0xa2, 0xcc]).unicode, profile().lookup([0xa4, 0x51]).unicode);
    assert.deepEqual(state.favourites, ["a2cc", "a451", "41"]);
    assert.equal(apply(state, {type: "favouriteAdd", key: "a2cc"}).changed, false);
    const removed = apply(state, {type: "favouriteRemove", key: "a2cc"}).state;
    assert.deepEqual(apply(removed, {type: "favouriteAdd", key: "a2cc"}).state.favourites, ["a451", "41", "a2cc"]);
    assert.deepEqual(state.favourites, ["a2cc", "a451", "41"]);
    assert.ok(Object.isFrozen(state.favourites));
});

test("clearing Favorites removes all glyphs, resets its page and preserves named banks", () => {
    const favourites = keys(15);
    const original = {...blank(), favourites, banks: [{id, name: "Keep", slots: [favourites[0], ...Array(11).fill(null)]}],
        navigation: {kind: "favourites", bankId: null, page: 1}};
    const operation = {type: "clearFavourites", sourceFavourites: favourites};
    const result = apply(original, operation).state;
    assert.deepEqual(result.favourites, []);
    assert.deepEqual(result.banks, original.banks);
    assert.equal(result.navigation.page, 0);
    assert.equal(result.revision, 1);
    assert.equal(apply(result, operation).changed, false);
    assert.throws(() => apply(original, {...operation, sourceFavourites: favourites.slice(0, 12)}),
        {code: "PERSONAL_BANK_CONFLICT"});
});

test("custom slots stay twelve and stable through replacement and clear; IDs survive rename/order", () => {
    let state = apply(blank(), {type: "createBank", name: " Lines "}).state;
    assert.equal(state.banks[0].name, "Lines");
    assert.deepEqual(state.banks[0].slots, Array(12).fill(null));
    state = apply(state, {type: "assignSlot", bankId: id, slot: 1, key: "41"}).state;
    state = apply(state, {type: "assignSlot", bankId: id, slot: 2, key: "41"}).state;
    state = apply(state, {type: "assignSlot", bankId: id, slot: 1, key: null}).state;
    assert.deepEqual(state.banks[0].slots.slice(0, 4), [null, null, "41", null]);
    assert.equal(apply(state, {type: "assignSlot", bankId: id, slot: 1, key: null}).changed, false);
    state = apply(state, {type: "createBank", name: "Other"}, {createBankId: () => second}).state;
    state = apply(state, {type: "renameBank", bankId: id, name: "Edges"}).state;
    state = apply(state, {type: "moveBank", bankId: id, delta: 1}).state;
    assert.deepEqual(state.banks.map(b => [b.id, b.name]), [[second, "Other"], [id, "Edges"]]);
    assert.equal(apply(state, {type: "moveBank", bankId: id, delta: 1}).changed, false);
    assert.throws(() => apply(state, {type: "assignSlot", bankId: "d".repeat(32), slot: 0, key: "41"}), {code: "PERSONAL_BANK_TARGET_MISSING"});
});

test("navigation repairs after favourite removal or custom-bank deletion", () => {
    let state = {...blank(), favourites: keys(13)};
    state = apply(state, {type: "navigate", navigation: {kind: "favourites", bankId: null, page: 1}}).state;
    state = apply(state, {type: "favouriteRemove", key: state.favourites[0]}).state;
    assert.deepEqual(state.navigation, {kind: "favourites", bankId: null, page: 0});
    state = apply(state, {type: "createBank", name: "Empty"}).state;
    state = apply(state, {type: "navigate", navigation: {kind: "custom", bankId: id, page: 0}}).state;
    state = apply(state, {type: "deleteBank", bankId: id}).state;
    assert.deepEqual(state.navigation, {kind: "favourites", bankId: null, page: 0});
    assert.throws(() => apply(state, {type: "navigate", navigation: {kind: "custom", bankId: id, page: 0}}), {code: "PERSONAL_BANK_TARGET_MISSING"});
});

test("reorder inserts a bank or exact glyph without changing the other entries", () => {
    const third = "d".repeat(32);
    const original = {
        ...blank(), favourites: ["a2cc", "a451", "41", "42"],
        banks: [id, second, third].map((bankId, index) => ({
            id: bankId, name: `Bank ${index + 1}`, slots: ["41", ...Array(11).fill(null)]
        })),
        navigation: {kind: "custom", bankId: id, page: 0}
    };
    const bankMove = {type: "reorderBank", bankId: id, targetBankId: third, position: "after"};
    const banks = apply(original, bankMove).state;
    assert.deepEqual(banks.banks, [original.banks[1], original.banks[2], original.banks[0]]);
    assert.deepEqual(banks.navigation, original.navigation);
    assert.equal(apply(banks, bankMove).changed, false, "a repeated relative move is a no-op");
    const glyphMove = {type: "reorderFavourite", key: "42", targetKey: "a451", position: "before"};
    const glyphs = apply(banks, glyphMove).state;
    assert.deepEqual(glyphs.favourites, ["a2cc", "42", "a451", "41"]);
    assert.deepEqual(api.captureFavouriteSlots(glyphs.favourites).slice(0, 4), glyphs.favourites);
    assert.equal(apply(glyphs, {...glyphMove, targetKey: "42"}).changed, false);
    assert.throws(() => apply(glyphs, {...glyphMove, targetKey: "43"}), {code: "PERSONAL_BANK_TARGET_MISSING"});
    assert.throws(() => apply(glyphs, {...bankMove, targetBankId: "e".repeat(32)}), {code: "PERSONAL_BANK_TARGET_MISSING"});
    assert.throws(() => apply(glyphs, {...glyphMove, position: "middle"}), invalid);
});

test("moving a glyph inside a named bank shifts the intervening function-key slots", () => {
    const slots = ["41", null, "42", "43", "41", ...Array(7).fill(null)];
    const original = {...blank(), banks: [{id, name: "Slots", slots}]};
    const move = {type: "reorderSlots", bankId: id, fromSlot: 0, toSlot: 3, sourceSlots: slots};
    const moved = apply(original, move).state;
    assert.deepEqual(moved.banks[0].slots, [null, "42", "43", "41", "41", ...Array(7).fill(null)]);
    assert.equal(apply(moved, move).changed, false);
    const back = apply(moved, {...move, fromSlot: 3, toSlot: 0, sourceSlots: moved.banks[0].slots}).state;
    assert.deepEqual(back.banks[0].slots, slots, "Moving backward into an empty slot preserves every glyph");
    assert.throws(() => apply(original, {...move, toSlot: 12}), invalid);
    const changed = apply(original, {type: "assignSlot", bankId: id, slot: 3, key: "44"}).state;
    assert.throws(() => apply(changed, move), {code: "PERSONAL_BANK_CONFLICT"});
});

test("strict capture rejects hidden/accessor/proxy/sparse data without executing traps", () => {
    ready(); let reads = 0;
    const getter = {type: "favouriteAdd"}; Object.defineProperty(getter, "key", {enumerable: true, get() { reads++; return "41"; }});
    const hidden = {type: "favouriteAdd", key: "41"}; Object.defineProperty(hidden, "extra", {value: true});
    const proxy = new Proxy({}, {ownKeys() { reads++; throw Error("trap"); }, getPrototypeOf() { reads++; throw Error("trap"); }});
    for (const op of [getter, hidden, proxy, {type: "favouriteAdd", key: "41", [Symbol()]: 1},
        {type: "favouriteAdd", key: "A440"}, {type: "favouriteAdd", key: "1b"}, {type: "favouriteAdd", key: "817f"},
        {type: "favouriteAdd", key: "a440", colors: []}]) assert.throws(() => api.capturePersonalOperation(op), invalid);
    const root = slots => ({version: 1, profiles: {[hash]: {...blank(), banks: [{id, name: "X", slots}]}}});
    const sparse = Array(12), named = Array(12).fill(null); named.extra = true;
    for (const slots of [sparse, named, Array(11).fill(null), Array(13).fill(null)]) assert.throws(() => api.validatePersonalPreferences(root(slots)), invalid);
    assert.equal(reads, 0);
    const source = {type: "navigate", navigation: {kind: "fixed", bankId: null, page: 0}};
    const captured = api.capturePersonalOperation(source); source.navigation.kind = "custom";
    assert.equal(captured.navigation.kind, "fixed"); assert.ok(Object.isFrozen(captured.navigation));
});

test("names reject controls, malformed Unicode and duplicate trimmed names without normalization", () => {
    let state = apply(blank(), {type: "createBank", name: " X "}).state;
    for (const name of ["", " ", "a\u0000b", "\u007f", "\u0085", "\ud800", "x".repeat(65), "😀".repeat(65)])
        assert.throws(() => apply(state, {type: "createBank", name}), invalid);
    assert.throws(() => apply(state, {type: "createBank", name: "X"}), invalid);
    assert.equal(apply(state, {type: "createBank", name: "😀".repeat(64)}, {createBankId: () => second}).state.banks[1].name.length, 128);
    state = apply(state, {type: "createBank", name: "x"}, {createBankId: () => second}).state;
    assert.deepEqual(state.banks.map(b => b.name), ["X", "x"]);
});

test("limits refuse overflow without eviction and revisions do not wrap", () => {
    ready();
    const state = {...blank(), favourites: keys(1024)};
    assert.equal(apply(state, {type: "favouriteAdd", key: state.favourites[0]}).changed, false);
    assert.throws(() => apply(state, {type: "favouriteAdd", key: keys(1025)[1024]}), limit);
    const banks = Array.from({length: 64}, (_, n) => ({id: n.toString(16).padStart(32, "0"), name: `B${n}`, slots: Array(12).fill(null)}));
    assert.throws(() => apply({...blank(), banks}, {type: "createBank", name: "Overflow"}), limit);
    const profiles = Object.fromEntries(Array.from({length: 32}, (_, n) => [n.toString(16).padStart(64, "0"), blank()]));
    assert.equal(Object.keys(api.validatePersonalPreferences({version: 1, profiles}).profiles).length, 32);
    profiles[hash] = blank(); assert.throws(() => api.validatePersonalPreferences({version: 1, profiles}), limit);
    assert.throws(() => apply({...blank(), revision: Number.MAX_SAFE_INTEGER}, {type: "favouriteAdd", key: "41"}), limit);
    assert.equal(apply({...state, revision: Number.MAX_SAFE_INTEGER}, {type: "favouriteAdd", key: state.favourites[0]}).changed, false);
});

test("retained unknown and missing-glyph identities remain disabled, distinct and removable", () => {
    ready(); const catalog = createCharacterCatalog({profile: profile(), glyphStatus: bytes => ({available: bytes[0] !== 0xa4, reason: bytes[0] === 0xa4 ? "MISSING_GLYPH" : null})});
    const state = {...blank(), favourites: ["8140", "a440", "41"]};
    assert.deepEqual(api.validatePersonalPreferences({version: 1, profiles: {[hash]: state}}).profiles[hash].favourites, state.favourites);
    assert.equal(api.resolvePersonalEntry("8140", catalog).reason, "UNMAPPED_CHARACTER");
    assert.equal(api.resolvePersonalEntry("a440", catalog).reason, "MISSING_GLYPH");
    assert.equal(api.resolvePersonalEntry("41", catalog).available, true);
    assert.deepEqual(api.resolvePersonalEntry("41", catalog).bytes, [65]);
    assert.throws(() => apply(blank(), {type: "favouriteAdd", key: "8140"}, {lookupEntry: () => null}), invalid);
    assert.deepEqual(apply(state, {type: "favouriteRemove", key: "8140"}).state.favourites, ["a440", "41"]);
});

test("the twelfth named favorite is allowed but New, Copy and Cut cannot create a thirteenth", () => {
    const banks = Array.from({length: 11}, (_, n) => ({id: n.toString(16).padStart(32, "0"), name: `B${n}`, slots: Array(12).fill(null)}));
    const favourites = ["41"];
    const sourceSlots = ["41", ...Array(11).fill(null)];
    const state = apply({...blank(), favourites, banks}, {type: "createBank", name: "Twelfth"}).state;
    assert.equal(state.banks.length, 12);
    assert.throws(() => apply(state, {type: "createBank", name: "New"}, {createBankId: () => second}), limit);
    for (const mode of ["copy", "cut"]) {
        assert.throws(() => apply(state, {type: "transferFavourites", mode, name: "New", sourceSlots}, {createBankId: () => second}), limit);
    }
    assert.deepEqual(state.favourites, ["41"]);
    const legacy = {...state, banks: [...state.banks, {id: second, name: "Legacy", slots: Array(12).fill(null)}]};
    assert.equal(apply(legacy, {type: "renameBank", bankId: second, name: "Renamed"}).state.banks[12].name, "Renamed");
});

test("transfer keeps unavailable bytes, aliases and empty positions without filling from the tail", () => {
    const favourites = ["41", "8140", "a440", "a2cc", "a451"];
    const short = {...blank(), favourites};
    const slots = [...favourites, ...Array(7).fill(null)];
    for (const mode of ["copy", "cut"]) {
        const {state} = apply(short, {type: "transferFavourites", mode, name: " Lines ", sourceSlots: slots}, {lookupEntry: () => null});
        assert.deepEqual(state.banks, [{id, name: "Lines", slots}]);
        assert.deepEqual(state.favourites, mode === "copy" ? favourites : []);
        assert.equal(state.revision, 1);
        assert.deepEqual(short.favourites, ["41", "8140", "a440", "a2cc", "a451"]);
        assert.throws(() => apply(state, {type: "assignSlot", bankId: id, slot: 1, key: "8140"}, {lookupEntry: () => null}), invalid);
    }
    const empty = Array(12).fill(null);
    assert.deepEqual(apply(blank(), {type: "transferFavourites", mode: "cut", name: "Empty", sourceSlots: empty}).state.banks[0].slots, empty);
    const first = ["41","42","43","44","45","46","47","48","49","4a","4b","4c"];
    const full = {...blank(), favourites: [...first, "4d","4e","4f"], navigation: {kind: "favourites", bankId: null, page: 1}};
    const {state} = apply(full, {type: "transferFavourites", mode: "cut", name: "Full", sourceSlots: first});
    assert.deepEqual(state.banks[0].slots, first);
    assert.deepEqual(state.favourites, ["4d","4e","4f"]);
    assert.deepEqual(state.navigation, {kind: "favourites", bankId: null, page: 0});
});

test("transfer refuses changed source, forged positions and invalid bank creation", () => {
    const sourceSlots = ["41", "42", ...Array(10).fill(null)], op = {type: "transferFavourites", mode: "cut", name: "New", sourceSlots};
    const before = {...blank(), favourites: ["41", "42"]};
    for (const slots of [["42", "41", ...Array(10).fill(null)], ["41", "42", "43", ...Array(9).fill(null)], ["43", ...sourceSlots.slice(1)]])
        assert.throws(() => apply(before, {...op, sourceSlots: slots}), {code: "PERSONAL_BANK_CONFLICT"});
    for (const change of [{sourceSlots: Array(12)}, {sourceSlots: sourceSlots.slice(1)}, {sourceSlots: ["a44", ...sourceSlots.slice(1)]}, {mode: "move"}, {count: 2}])
        assert.throws(() => apply(before, {...op, ...change}), invalid);
    const banks = Array.from({length: 64}, (_, n) => ({id: n.toString(16).padStart(32, "0"), name: `B${n}`, slots: Array(12).fill(null)}));
    assert.throws(() => apply({...before, banks}, op), limit);
    assert.throws(() => apply({...before, banks}, {...op, name: " B0 "}), invalid);
    assert.deepEqual(before.favourites, ["41", "42"]);
});
