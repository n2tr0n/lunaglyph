"use strict";
// Preload for the opt-in benchmark only; never loaded by the product.
const assert = require("node:assert/strict");
let trial, batch, panelDetail, inPanelInputRefresh = false;
const now = () => performance.now();
function mark(name) { if (trial.trace) performance.mark(`draw-baseline:${trial.id}:${name}`); }
function wrap(module, key, decorate) { module[key] = decorate(module[key]); }
function sync(key, fn, args) {
    if (!batch) return fn(...args);
    const start = now();
    try { return fn(...args); } finally { batch[key] = (batch[key] ?? 0) + now() - start; }
}
wrap(require("../../app/big5/renderer"), "createRenderer", create => options => {
    const renderer = create(options);
    return Object.freeze({...renderer, render(state) {
        const current = batch, start = now();
        const pending = renderer.render(state);
        if (current) pending.then(() => { current.render = now() - start; }, () => {});
        return pending;
    }});
});
wrap(require("../../app/big5/stroke-edit"), "planFreehandBatch", plan => (...args) => sync("plan", plan, args));
wrap(require("../../app/big5/session-freehand"), "createFreehandCoordinator", create => options => {
    const coordinator = create({...options, publish: () => sync("publish", options.publish, [])});
    return {...coordinator, snapshot: () => sync("strokeSnapshot", coordinator.snapshot, []), execute(command) {
        if (!trial) return coordinator.execute(command);
        assert.ok(!batch, "Only one Freehand command may execute at a time");
        const current = batch = trial.batches.find(b => b.started === undefined && b.type === command.type);
        assert.ok(current, `No Draw input command for ${command.type}`);
        current.started = now();
        const pending = coordinator.execute(command);
        const done = result => { current.done = now(); current.ok = !!result?.ok; batch = undefined; };
        pending.then(done, () => done());
        return pending;
    }};
});
wrap(require("../big5/fixtures/state-identity"), "stateIdentity", identity => (...args) =>
    inPanelInputRefresh ? sync("panelInputHash", identity, args) : identity(...args));
const dirtyCandidates = new WeakMap();
wrap(require("../../app/big5/edit-history"), "createEditHistory", create => (...args) => {
    const history = create(...args);
    return Object.freeze({...history, isDirty(...callArgs) {
        if (!inPanelInputRefresh) return history.isDirty(...callArgs);
        batch.panelInputDirtyCalls = (batch.panelInputDirtyCalls ?? 0) + 1;
        const prior = dirtyCandidates.get(batch);
        if (prior === undefined) dirtyCandidates.set(batch, callArgs[0]);
        else if (prior === callArgs[0]) batch.panelInputSameCandidate = (batch.panelInputSameCandidate ?? 0) + 1;
        return sync("panelInputDirty", history.isDirty, callArgs);
    }});
});
wrap(require("../../app/big5/session"), "createSession", create => options =>
    create({...options, notify: status => sync("notify", options.notify, [status])}));
function viewProbe(file, factory, label) {
    wrap(require(`../../app/big5/${file}`), factory, create => options => {
        const view = create(options);
        let last;
        return {...view, update(data) {
            if (!panelDetail || !batch) return view.update(data);
            const key = JSON.stringify(data);
            const count = batch.panelViews ??= {};
            const record = count[label] ??= {calls: 0, repeatedInputs: 0};
            record.calls++;
            if (last === key) record.repeatedInputs++;
            last = key;
            return sync(label, view.update, [data]);
        }};
    });
}
viewProbe("draw-bar-view", "createDrawBarView", "barUpdate");
viewProbe("typing-palette", "createTypingPalette", "paletteUpdate");
viewProbe("toolbox-view", "createToolboxView", "toolboxUpdate");
wrap(require("../../app/big5/half-block-edit"), "halfBlockAvailability", available => (...args) => {
    if (!panelDetail || !batch) return available(...args);
    batch.halfBlockCalls = (batch.halfBlockCalls ?? 0) + 1;
    return sync("halfBlockProbe", available, args);
});
wrap(require("../../app/big5/character-bank-view"), "createCharacterBankView", create => options => {
    const view = create({...options, renderGlyph(request) {
        if (!panelDetail || !trial) return options.renderGlyph(request);
        const current = trial, start = now();
        current.bankGlyphRequests++;
        try { return options.renderGlyph(request); } finally { current.bankGlyphCallMs += now() - start; }
    }});
    const slotRow = options.root.querySelector(".big5-bank-slots");
    const values = nodes => nodes.map(node => node.querySelector("[data-glyph]")?.dataset.key ?? null);
    let last;
    return {...view, update(status) {
        if (!panelDetail || !batch) return view.update(status);
        const beforeSlots = [...slotRow.children];
        const {documentEpoch, closed, blockedReasons, selectionMode, feedback} = status;
        const context = JSON.stringify([documentEpoch, closed, blockedReasons, selectionMode, feedback,
            view.snapshot(), options.getTypingColors()]);
        const result = sync("bankUpdate", view.update, [status]);
        const afterSlots = [...slotRow.children];
        batch.bankObservation = {sameContextAsPriorMeasuredUpdate: last === context,
            replaced: beforeSlots.filter(node => node.parentNode !== slotRow).length,
            sameKeys: JSON.stringify(values(beforeSlots)) === JSON.stringify(values(afterSlots)),
            chooserOpen: view.snapshot().chooserOpen};
        last = context;
        return result;
    }};
});
wrap(require("../../app/big5/panel"), "createPanel", create => options => {
    const panel = create({...options, onInputStateChanged() {
        if (!panelDetail || !batch) return options.onInputStateChanged();
        batch.inputRefreshCalls = (batch.inputRefreshCalls ?? 0) + 1;
        const wasRefreshing = inPanelInputRefresh;
        inPanelInputRefresh = true;
        try { return sync("panelInputRefresh", options.onInputStateChanged, []); }
        finally { inPanelInputRefresh = wasRefreshing; }
    }});
    return {...panel, update: status => sync("panel", panel.update, [status])};
});
wrap(require("../../app/big5/preview"), "createPreview", create => options =>
    create({...options, showArtwork(render) {
        sync("install", options.showArtwork, [render]);
        if (batch) { batch.installed = now(); mark(`install-${trial.batches.indexOf(batch)}`); }
    }}));
wrap(require("../../app/big5/input"), "bindInput", bind => options => {
    const observed = new WeakMap();
    for (const type of ["pointerdown", "pointermove", "mousemove", "pointerup"]) {
        window.addEventListener(type, event => {
            if (!trial || !event.isTrusted || !options.element.contains(event.target) ||
                (type.endsWith("move") && !(event.buttons & 1))) return;
            const route = {type, capture: now(), timestamp: event.timeStamp};
            trial.events.push(route);
            observed.set(event, route);
        }, true);
    }
    const input = bind({...options, snapshot() {
        if (!inPanelInputRefresh) return options.snapshot();
        batch.panelInputSnapshotCalls = (batch.panelInputSnapshotCalls ?? 0) + 1;
        return sync("panelInputSnapshot", options.snapshot, []);
    }, command(command) {
        if (!trial || !/^(begin|extend|end)Freehand$/.test(command.type)) return options.command(command);
        const record = {type: command.type, targets: command.targets?.length ?? (command.origin ? 1 : 0), submitted: now()};
        trial.batches.push(record);
        const pending = options.command(command);
        record.returned = now();
        return pending;
    }});
    for (const type of ["pointerdown", "pointermove", "mousemove", "pointerup"]) {
        window.addEventListener(type, event => {
            const route = observed.get(event);
            if (route) route.tail = now();
        });
    }
    return input;
});

const uiReady = () => require("../../app/big5/controller").ready;
const frames = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
const snapshot = ui => {
    const {state, cursor, selection, rectangle} = ui.session.snapshot();
    return {state, cursor, selection, rectangle};
};
async function command(ui, request) {
    const result = await ui.command(request);
    assert.equal(result.ok, true, JSON.stringify(result.error));
    await ui.idle();
}
const bytes = [0xa2, 0x62], attrs = [{fg: 12, bg: 1}, {fg: 3, bg: 6}];
async function prepare(file, detailed) {
    panelDetail = detailed;
    const ui = await uiReady();
    await ui.idle();
    if (file) {
        await command(ui, {type: "open", kind: "ansi", path: file});
        assert.equal(ui.session.snapshot().sourcePath, file);
    }
    const chooser = require("./chooser-controls");
    const key = Buffer.from(bytes).toString("hex");
    const index = ui.session.activeResources().profile.entries().findIndex(e => Buffer.from(e.bytes).toString("hex") === key);
    assert.ok(index >= 0);
    await chooser.openChooserReady(); chooser.selectCollection("all");
    const page = document.querySelector("[data-grid-page-input]");
    page.value = String(Math.floor(index / 96) + 1); page.dispatchEvent(new Event("change", {bubbles: true}));
    const entry = document.querySelector(`[data-grid-entry][data-key="${key}"]`);
    assert.ok(entry && !entry.disabled); entry.click(); await ui.idle();
    await require("./tool-controls").selectTool("freehand");
    const change = (suffix, value) => require("./draw-controls").changeDrawingControl(`big5-drawing-${suffix}`, value);
    await change("split", true);
    for (const [side, a] of [["left", attrs[0]], ["right", attrs[1]]]) {
        for (const channel of ["fg", "bg"]) await change(`${side}-${channel}`, a[channel]);
    }
    await frames();
    const {state} = ui.session.snapshot(), box = document.getElementById("canvas_container").getBoundingClientRect();
    const {columns, rows, profileHash, rendering} = state;
    assert.equal(box.width / columns, 10); assert.equal(box.height / rows, 20);
    return {columns, rows, profileHash, rendering, hasBlink: state.cells.some(c => c.blink),
        viewport: [innerWidth, innerHeight], devicePixelRatio, origin: {x: box.left, y: box.top}};
}
let before;
async function start(id, trace) {
    const ui = await uiReady();
    await ui.idle(); await frames();
    before = snapshot(ui);
    assert.equal(ui.session.snapshot().canUndo, false);
    assert.ok(!trial && !batch);
    trial = {id, trace, batches: [], events: [], ...(panelDetail ? {bankGlyphRequests: 0, bankGlyphCallMs: 0} : {})};
    mark("start");
}
async function stop(targets, checkRedo) {
    const ui = await uiReady();
    await ui.idle(); await frames();
    mark("stop");
    const result = trial; trial = undefined;
    assert.ok(!batch);
    assert.ok(result.batches.every(b => b.ok), JSON.stringify(result.batches));
    if (process.env.MOEB5_DRAW_EXPECT_IDLE_HOVER === "1") {
        assert.ok(panelDetail, "Idle-hover assertion requires panel detail");
        const publications = result.batches.filter(b => b.publish !== undefined);
        assert.ok(publications.length, "Expected Draw publications");
        for (const publication of publications) {
            assert.equal(publication.inputRefreshCalls, 2, "Both input callbacks must remain");
            assert.equal(publication.panelInputSnapshotCalls ?? 0, 0,
                `Idle hover fetched ${publication.panelInputSnapshotCalls ?? 0} snapshots`);
        }
    }
    assert.equal(result.batches[0]?.type, "beginFreehand");
    assert.equal(result.batches.at(-1)?.type, "endFreehand");
    assert.equal(result.batches.reduce((n, b) => n + b.targets, 0), targets.length, JSON.stringify(result));
    assert.equal(result.events.filter(e => e.type === "pointerdown").length, 1);
    assert.equal(result.events.filter(e => e.type === "pointerup").length, 1);
    const after = snapshot(ui);
    for (const [x, y] of targets) {
        const owner = y * after.state.columns + x;
        assert.deepEqual(after.state.cells.slice(owner, owner + 2), [
            {owner, bytes, ...attrs[0], blink: false},
            {owner, bytes: null, ...attrs[1], blink: false}
        ]);
    }
    assert.notDeepEqual(after.state, before.state);
    await command(ui, {type: "undo"}); assert.deepEqual(snapshot(ui), before);
    if (checkRedo) {
        await command(ui, {type: "redo"}); assert.deepEqual(snapshot(ui), after);
        await command(ui, {type: "undo"}); assert.deepEqual(snapshot(ui), before);
    }
    return result;
}
module.exports = {prepare, start, stop, frames};
