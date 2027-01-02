const {openChooser} = require("./chooser-controls");
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const {ipcRenderer} = require("electron");

// These assertions catch artwork selection leaking into typing, settings edits
// mutating history, feedback disappearing on refresh, and unsafe HTML rendering.
async function panel({scratch}) {
    const ui = await require("../../app/big5/controller").ready;
    await ui.idle();
    const $ = id => document.getElementById(id);
    const snap = () => ui.session.snapshot();
    const settings = () => [$("big5-typing-fg")?.dataset.colorIndex, $("big5-typing-bg")?.dataset.colorIndex, snap().editMode];
    const sourceWarnings = () => snap().state.source.diagnostics;
    const inputWarnings = () => [...$("big5-notification-list").querySelectorAll('[data-severity="warning"]')].map(node => node.textContent).join("");
    const ok = async cmd => { const result = await ui.command(cmd); assert.equal(result.ok, true, JSON.stringify(result)); return result; };
    const {selectTool} = require("./tool-controls");
    const stampAt = async (x, y) => {
        const state = snap().state, rect = $("canvas_container").getBoundingClientRect();
        const input = {button: "left", type: "mouseDown", x: Math.round(rect.left + (x + .5) * rect.width / state.columns), y: Math.round(rect.top + (y + .5) * rect.height / state.rows)};
        await ipcRenderer.invoke("p2b-test-native", {events: [input, {...input, type: "mouseUp"}]}); await ui.idle();
    };
    const text = value => ok({type: "commitText", text: value, documentEpoch: snap().documentEpoch});
    const choose = (id, value) => { if (id === "big5-typing-fg") { $("big5-typing-palette").querySelector(`[data-typing-color="${value}"]`).click(); return; } if (id === "big5-typing-bg") { $("big5-typing-palette").querySelector(`[data-typing-color="${value}"]`).dispatchEvent(new MouseEvent("mousedown", {button: 2, bubbles: true})); return; } $(id).value = value; $(id).dispatchEvent(new Event("change", {bubbles: true})); };
    let groups = 0;
    const pass = name => { groups++; console.log(`PASS: panel ${groups} ${name}`); };

    assert.deepEqual(settings(), ["7", "0", "overwrite"], "Production panel must expose independent default typing controls");
    assert.equal($("big5-edit-mode"), null, "Edit mode is controlled by Insert/menu, not a panel dropdown");
    assert.equal($("insert_mode").textContent, "", "Overwrite mode leaves the status slot blank");
    assert.equal($("right_info").contains($("insert_mode")), true, "Insert indicator remains in the far-right status slot");
    assert.notEqual(getComputedStyle($("insert_mode")).display, "none", "Big5 styling leaves the status slot visible");
    assert.deepEqual(await ipcRenderer.invoke("p2b-test-toggle-insert-menu", false), {enabled: true, checked: false}, "Menu starts enabled and reflects overwrite mode");
    assert.ok($("big5-bank-host")?.querySelector("button"), "Production panel mounts the reviewed fixed-bank prototype");
    const bankHost = $("big5-bank-host");
    await require("./chooser-controls").openChooserReady(bankHost);
    require("./chooser-controls").selectCollection("all", bankHost);
    const gridPageInput = bankHost.querySelector("[data-grid-page-input]");
    gridPageInput.value = "2"; gridPageInput.dispatchEvent(new Event("change", {bubbles: true}));
    bankHost.querySelector("[data-chooser-cancel]").click();
    await selectTool("stamp"); await stampAt(0, 0);
    assert.deepEqual(snap().state.cells[0].bytes, [35], "Chooser browsing and Cancel retain the default # drawing brush");
    await ok({type: "undo"});
    const beforeBanks = snap();
    await require("./chooser-controls").openChooserReady(bankHost);
    require("./chooser-controls").selectCollection("all", bankHost);
    $("big5-text-input").focus();
    assert.equal(ui.nativeContext().authorized, false, "Chooser blocks native commands even after forced artwork focus");
    assert.equal((await ui.command({type: "commitText", text: "B", documentEpoch: snap().documentEpoch})).ok, false);
    assert.equal((await ui.command({type: "moveCursor", action: {type: "point", x: 3, y: 0}})).ok, false);
    assert.equal((await ui.command({type: "undo"})).ok, false);
    bankHost.querySelector('[data-grid-entry][data-key="41"]').click();
    await ui.idle();
    assert.deepEqual(snap(), beforeBanks, "Grid navigation/selection must not mutate artwork, context or history");
    assert.equal(bankHost.querySelector('[data-glyph][data-key="41"]').classList.contains("chosen"), true);
    await selectTool("stamp"); await stampAt(0, 0);
    assert.deepEqual(snap().state.cells[0].bytes, [65], "Existing Stamp uses exact selected ASCII with one cell of attributes");
    await ok({type: "undo"});
    const beforeGlyphClick = snap();
    bankHost.querySelector('[data-glyph][data-key="41"]').click(); await ui.idle();
    assert.deepEqual(snap().state.cells[0].bytes, [65], "Bank glyph click types at artwork cursor");
    assert.equal(snap().cursor.x, 1, "Glyph click advances one cell exactly once");
    await ok({type: "undo"});
    assert.deepEqual(snap().state, beforeGlyphClick.state, "One Undo restores glyph-click artwork");
    assert.equal($("big5-typing-fg").dataset.colorIndex, "7", "Foreground preview exposes its selected identity");
    assert.equal($("big5-typing-bg").dataset.colorIndex, "0", "Background preview exposes its selected identity");
    assert.deepEqual(Array.from($("big5-typing-palette").querySelectorAll("[data-typing-color]"), b => Number(b.dataset.typingColor)), [0, 4, 2, 6, 1, 5, 3, 7, 8, 12, 10, 14, 9, 13, 11, 15], "Moebius display order retains all canonical colour identities");
    const beforeBright = snap();
    choose("big5-typing-bg", 8); await ui.idle(); assert.equal(snap().typingColors.bg, 8, "Bright BG remains a raw transient selection");
    assert.deepEqual(snap().state, beforeBright.state); assert.equal(snap().canRedo, beforeBright.canRedo, "Selection alone preserves artwork and Redo");
    choose("big5-typing-bg", 0); await ui.idle();
    pass("independent defaults and valid options");

    // A scratch-only editable fixture gives source diagnostics a distinct,
    // nonempty provenance without modifying any accepted resources or schema.
    const fixture = path.join(scratch, "panel-source.ans");
    const raw = Buffer.from("A\x1b[", "latin1");
    await fs.writeFile(fixture, raw, {flag: "wx"});
    $("big5-dismiss-notifications").click();
    openChooser($("big5-bank-host"));
    await ok({type: "open", path: fixture, kind: "ansi"});
    assert.equal($("big5-bank-host").querySelector("[data-chooser]").hidden, true, "Successful same-profile Open invalidates the chooser");
    assert.equal(ui.nativeContext().authorized, true, "Closed chooser does not strand artwork/native authorization");
    const source = snap().state.source, sourceText = sourceWarnings();
    require('./source-warning-assertions').assertSourceArrival(document, sourceText);
    await ok({type: "colors", x: 0, y: 0, target: "whole", fg: 12, bg: 3});
    assert.deepEqual([snap().state.cells[0].fg, snap().state.cells[0].bg], [12, 3]);
    const beforeNavigation = snap();
    await ok({type: "navigate", dx: 1, dy: 0});
    assert.deepEqual(snap().state, beforeNavigation.state);
    assert.equal(snap().canUndo, beforeNavigation.canUndo); assert.equal(snap().canRedo, beforeNavigation.canRedo);
    assert.deepEqual(settings(), ["7", "0", "overwrite"]);
    assert.deepEqual(snap().typingColors, {fg: 7, bg: 0});
    pass("selected-unit colour edits and movement do not change sidebar typing settings/history");

    await ok({type: "undo"}); assert.equal(snap().canRedo, true);
    const before = snap();
    // Queue all three DOM commands without waiting: fg/bg must retain both
    // choices, rather than deriving the second command from stale session data.
    choose("big5-typing-fg", 6); choose("big5-typing-bg", 2); assert.deepEqual(await ipcRenderer.invoke("p2b-test-toggle-insert-menu"), {enabled: true, checked: true}); await ui.idle();
    await ui.idle();
    assert.deepEqual(snap().typingColors, {fg: 6, bg: 2}); assert.equal(snap().editMode, "insert");
    assert.deepEqual(snap().state, before.state); assert.equal(snap().canRedo, true);
    assert.equal(snap().canUndo, before.canUndo); assert.equal(snap().dirty, before.dirty);
    await ok({type: "redo"}); await text("A");
    assert.deepEqual(snap().state.cells[0].bytes, [65]);
    assert.deepEqual([snap().state.cells[0].fg, snap().state.cells[0].bg], [6, 2], "Typing uses chosen settings, not sampled split colours");
    await ok({type: "undo"}); await ok({type: "redo"});
    assert.deepEqual(settings(), ["6", "2", "insert"]); assert.equal($("insert_mode").textContent, "Ins");
    await ipcRenderer.invoke("p2b-test-toggle-insert-menu"); await ui.idle(); assert.equal($("insert_mode").textContent, "");
    await ipcRenderer.invoke("p2b-test-toggle-insert-menu"); await ui.idle(); assert.equal($("insert_mode").textContent, "Ins");
    pass("ordered settings preserve artwork and redo, survive text/history");

    await ok({type: "moveCursor", action: {type: "point", x: 2, y: 0}});
    await text("😀");
    const warning = inputWarnings();
    assert.match(warning, /SUBSTITUTED_INPUT/); assert.ok(warning.includes("😀"));
    assert.match(warning, /U\+1F600/); assert.match(warning, /position 1\b/);
    assert.match(warning, /column 3\b/); assert.match(warning, /row 1\b/);
    assert.equal($("big5-notification-list").getAttribute("role"), "log");
    assert.equal($("big5-notification-list").getAttribute("aria-live"), "polite");
    assert.equal(getComputedStyle($("big5-notification-list")).overflowY, "auto");
    assert.ok(parseFloat(getComputedStyle($("big5-notification-list")).maxHeight) <= 220);
    assert.equal($("toolbar").contains($("big5-notification-list")), false);
    assert.equal($("big5-notifications").contains($("big5-notification-list")), true);
    assert.equal($("canvas_container").contains($("big5-notification-list")), false);
    assert.ok($("big5-dismiss-notifications").textContent.trim());
    const saved = path.join(scratch, "panel-saved.ans");
    await ok({type: "navigate", dx: 1, dy: 0});
    await ok({type: "saveAs", destination: saved});
    await ok({type: "undo"}); await text("B");
    $("big5-typing-palette").querySelector("[data-typing-color=\"7\"]").focus(); await ui.idle();
    assert.equal(inputWarnings(), warning);
    assert.deepEqual(sourceWarnings(), sourceText); assert.deepEqual(snap().state.source, source);
    pass("warning provenance survives navigation/save/undo/success/focus");

    const submitted = "<script>window.__p2bInjected=true</script>😀";
    await text(submitted);
    assert.equal(snap().inputFeedback.length, 2);
    assert.ok(inputWarnings().includes(warning)); assert.ok(inputWarnings().includes(submitted));
    assert.equal($("big5-notification-list").querySelector("script"), null);
    assert.equal(window.__p2bInjected, undefined);
    assert.deepEqual(sourceWarnings(), sourceText);
    $("big5-dismiss-notifications").click(); await ui.idle();
    assert.equal(inputWarnings(), ""); assert.equal(snap().inputFeedback.length, 2, "Visual dismissal retains core diagnostics");
    assert.deepEqual(sourceWarnings(), sourceText);
    pass("feedback accumulates, renders literal submitted text, dismisses separately");

    await text("😀"); const retained = inputWarnings();
    const rejected = await ui.command({type: "open", path: path.join(scratch, "absent.ans"), kind: "ansi"});
    assert.equal(rejected.ok, false); assert.equal(inputWarnings(), retained);
    const canceled = await ui.command({type: "open", path: fixture, kind: "ansi", confirm: async () => "cancel"});
    assert.equal(canceled.canceled, true); assert.equal(inputWarnings(), retained);
    assert.deepEqual(settings(), ["6", "2", "insert"]);
    await ok({type: "open", path: fixture, kind: "ansi", confirm: async () => "discard"});
    assert.ok(inputWarnings().startsWith(retained), "Activation retains already visible notifications");
    assert.deepEqual(require('./source-warning-assertions').bottomWarnings(document).slice(-sourceText.length), sourceText, 'actual reopen appends source warning');
    assert.equal(snap().inputFeedback.length, 0); assert.deepEqual(settings(), ["6", "2", "overwrite"]);
    assert.equal($("insert_mode").textContent, "", "Successful activation clears the Insert status indicator");
    const resetMenu = await ipcRenderer.invoke("p2b-test-toggle-insert-menu", false);
    assert.equal(resetMenu.checked, false, "Successful activation clears the menu check state");
    assert.deepEqual(sourceWarnings(), sourceText);
    pass("successful activation clears core feedback and resets mode without clearing visible notifications");

    await ok({type: "close"}); assert.equal(snap().closed, true);
    for (const control of document.querySelectorAll("#big5-panel button, #big5-panel select, #big5-panel input")) assert.equal(control.disabled, true, control.id);
    pass("closed session disables settings and editing");
    return {groups, marker: "PASS: P2b panel controls and feedback"};
}
// Catches keydown insertion, missing authorization, composition leakage, stale
// activation delivery, duplicate commits and shortcuts escaping ordinary forms.
async function input({scratch}) {
    const ui = await require("../../app/big5/controller").ready;
    await ui.idle();
    const {ipcRenderer} = require("electron");
    const $ = id => document.getElementById(id), snap = () => ui.session.snapshot();
    const traces = [];
    for (const type of ["keydown", "keyup", "beforeinput", "input", "compositionstart", "compositionupdate", "compositionend", "focusin", "focusout"]) {
        document.addEventListener(type, e => {
        const trace = {type, inputType: e.inputType, data: e.data, isComposing: e.isComposing, key: e.key, keyCode: e.keyCode, repeat: e.repeat,
                focus: document.activeElement?.id, epoch: snap().documentEpoch, cancelable: e.cancelable};
            traces.push(trace); console.log(`INPUT_TRACE: ${JSON.stringify(trace)}`);
        }, true);
    }
    const click = (x = 0, y = 0) => {
        const canvas = $("canvas_container"), rect = canvas.getBoundingClientRect(), s = snap().state;
        canvas.dispatchEvent(new MouseEvent("mousedown", {button: 0, bubbles: true,
            clientX: rect.left + (x + .5) * rect.width / s.columns, clientY: rect.top + (y + .5) * rect.height / s.rows}));
    };
    const native = async action => { await ipcRenderer.invoke("p2b-test-native", action); await ui.idle(); };
    const down = async keyCode => native({events: [{type: "keyDown", keyCode}]});
    const up = async keyCode => native({events: [{type: "keyUp", keyCode}]});
    const key = (key = "a", options = {}) => $("big5-text-input").dispatchEvent(new KeyboardEvent("keydown", {key, bubbles: true, cancelable: true, ...options}));
    const event = (type, options = {}) => $("big5-text-input").dispatchEvent(new InputEvent(type, {bubbles: true, cancelable: true, inputType: "insertText", data: "X", ...options}));
    const pair = options => { event("beforeinput", options); event("input", options); };
    const composition = (type, data = "十") => $("big5-text-input").dispatchEvent(new CompositionEvent(type, {bubbles: true, data}));
    const ok = async cmd => { const r = await ui.command(cmd); assert.equal(r.ok, true, JSON.stringify(r)); return r; };
    const artwork = () => ({state: snap().state, cursor: snap().cursor, selection: snap().selection, dirty: snap().dirty, canUndo: snap().canUndo, canRedo: snap().canRedo});
    const unchanged = async (before, message) => { await ui.idle(); assert.deepEqual(artwork(), before, message); assert.equal($("big5-text-input").value, ""); };
    let groups = 0;
    const pass = name => { groups++; console.log(`PASS: input ${groups} ${name}`); };

    click(); await ui.idle();
    const initial = artwork();
    await down("A"); assert.deepEqual(artwork(), initial, "Printable native keydown never inserts");
    await native({events: [{type: "char", keyCode: "A"}, {type: "keyUp", keyCode: "A"}]});
    assert.equal(document.activeElement?.id, "big5-text-input", "Canvas must focus its owned input sink");
    assert.deepEqual(snap().state.cells[0].bytes, [65]); assert.equal(snap().cursor.x, 1);
    assert.equal(document.querySelectorAll("#big5-text-input").length, 1);
    assert.ok($("big5-text-input").getAttribute("aria-label"));
    assert.notEqual(getComputedStyle($("big5-text-input")).display, "none");
    assert.equal($("big5-text-input").spellcheck, false);
    assert.equal($("big5-text-input").value, "");
    assert.deepEqual(traces.filter(t => ["keydown", "beforeinput", "input", "keyup"].includes(t.type)).map(t => t.type), ["keydown", "beforeinput", "input", "keyup"]);
    await ok({type: "undo"}); assert.deepEqual(snap().state, initial.state); assert.equal(snap().canUndo, false);
    pass("owned focus and native ordinary exactly once");

    const empty = artwork(); await down("B"); await up("B"); assert.deepEqual(artwork(), empty);
    $("big5-typing-palette").querySelector("[data-typing-color=\"7\"]").focus(); click(); await ui.idle();
    await native({text: "十"}); await unchanged(empty, "Unarmed insertText cannot commit");
    await down("A"); await native({text: "一"}); await up("A");
    assert.deepEqual(snap().state.cells[0].bytes, [0xa4, 0x40]); assert.equal(snap().cursor.x, 2);
    await ok({type: "undo"}); assert.deepEqual(snap().state, initial.state); assert.equal(snap().canUndo, false);
    await down("A"); await native({text: "AB一"}); await up("A");
    assert.deepEqual(snap().state.cells.slice(0, 3).map(c => c.bytes), [[65], [66], [0xa4, 0x40]]);
    await ok({type: "undo"}); assert.deepEqual(snap().state, initial.state); assert.equal(snap().canUndo, false);
    const unsupported = "🙂";
    await down("A"); await native({text: unsupported}); await up("A");
    assert.deepEqual(snap().state.cells[0].bytes, [63]); assert.equal(snap().cursor.x, 1);
    const substitution = snap().inputFeedback.at(-1);
    assert.equal(substitution.originalText, unsupported);
    assert.equal(substitution.diagnostics[0].code, "SUBSTITUTED_INPUT");
    assert.equal(substitution.diagnostics[0].original, unsupported);
    assert.ok($("big5-notification-list").textContent.includes(unsupported));
    await ok({type: "undo"}); assert.deepEqual(snap().state, initial.state); assert.equal(snap().canUndo, false);
    pass("native committed Big5 and multi-character one Undo");

    const before = artwork();
    pair(); await unchanged(before, "No fresh key");
    // Ctrl/Cmd+A now legitimately selects artwork; use a non-command printable
    // key to retain the original unarmed-modifier text exclusion assertion.
    for (const options of [{isComposing: true}, {keyCode: 229}, {ctrlKey: true}, {metaKey: true}, {altKey: true}]) { key("q", options); pair(); await unchanged(before, JSON.stringify(options)); }
    for (const name of ["Dead", "Process", "Unidentified"]) { key(name); pair(); await unchanged(before, name); }
    key("A", {shiftKey: true}); pair({data: "A"}); await ui.idle(); assert.deepEqual(snap().state.cells[0].bytes, [65]);
    const once = artwork(); event("input", {data: "A"}); await unchanged(once, "Duplicate input is inert");
    await ok({type: "undo"});
    key(); pair({data: ""}); await unchanged(before, "Empty authorized text is no-op");
    key(); event("beforeinput", {data: "A"}); event("input", {data: "B"}); await unchanged(before, "Input must match stored authorized payload");
    key(); pair({data: null}); await unchanged(before, "Non-string data cannot authorize input");
    pass("fresh eligible key authorization and duplicate exclusion");

    composition("compositionstart"); composition("compositionupdate");
    key("a", {isComposing: true}); pair({isComposing: true});
    key("a", {isComposing: false}); pair({isComposing: false});
    await unchanged(before, "Active composition cannot be released by a falsely noncomposing key");
    composition("compositionend"); pair({data: "十"});
    key("a", {keyCode: 229}); pair({data: "十"});
    await unchanged(before, "End/trailing plain input and 229 remain quarantined");
    key(); pair({data: "B"}); await ui.idle(); assert.deepEqual(snap().state.cells[0].bytes, [66]);
    const released = artwork(); event("input", {data: "B"}); await unchanged(released, "Released composition commit cannot be delivered twice");
    await ok({type: "undo"}); assert.deepEqual(snap().state, initial.state); assert.equal(snap().canUndo, false);
    pass("composition active and trailing quarantine fresh-key release");

    composition("compositionstart"); $("big5-typing-palette").querySelector("[data-typing-color=\"7\"]").focus(); click(); await ui.idle();
    key(); pair(); await unchanged(before, "Blur/refocus during active composition does not release it");
    composition("compositionend", ""); $("big5-typing-palette").querySelector("[data-typing-color=\"7\"]").focus(); click(); await ui.idle(); pair();
    await unchanged(before, "Canceled empty composition stays quarantined across refocus");
    key(); pair({data: "C"}); await ui.idle(); assert.deepEqual(snap().state.cells[0].bytes, [67]); await ok({type: "undo"});
    pass("composition cancellation and focus quarantine");

    for (const inputType of ["insertFromPaste", "insertFromDrop", "insertReplacementText"]) {
        key(); pair({inputType}); await unchanged(before, inputType);
        key(); pair({inputType, cancelable: false}); await unchanged(before, `noncancelable ${inputType}`);
    }
    key("a", {keyCode: 229}); $("big5-text-input").value = "unauthorized"; event("input", {cancelable: false});
    await unchanged(before, "Noncancelable unauthorized input clears sink");
    assert.ok(snap().inputFeedback.some(f => f.diagnostics.some(d => d.code === "INPUT_ROUTE_DISABLED")));
    assert.ok(snap().inputFeedback.some(f => f.diagnostics.some(d => d.code === "IME_NOT_ENABLED")));
    pass("disabled paste drop replacement and noncancelable routes");

    const fixture = path.join(scratch, "input-clean.ans");
    await ok({type: "saveAs", destination: fixture});
    const {assertAnsiGrid} = require("../ansi-grid.cjs");
    const fixtureState = snap().state;
    key(); event("beforeinput", {data: "D"});
    await ok({type: "open", path: fixture, kind: "ansi"});
    assertAnsiGrid(fixtureState.cells, snap().state.cells);
    const activated = artwork(); event("input", {data: "D"}); pair({data: "D"}); await unchanged(activated, "Old pending input cannot replay after activation");
    composition("compositionstart"); await ok({type: "open", path: fixture, kind: "ansi"});
    const during = artwork(); key(); pair(); await unchanged(during, "Activation during active composition retains exclusion");
    composition("compositionend"); pair(); await unchanged(during, "Postactivation trailing input");
    key(); pair({data: "E"}); await ui.idle(); assert.deepEqual(snap().state.cells[0].bytes, [69]); await ok({type: "undo"});
    // Revert is also a document activation: cleanup must happen immediately,
    // before a delayed input happens to clear the sink through its epoch guard.
    key(); event("beforeinput", {data: "R"}); $("big5-text-input").value = "pending-R";
    const revertEpoch = snap().documentEpoch;
    await ok({type: "revert"});
    assert.equal(snap().documentEpoch, revertEpoch + 1);
    assert.equal($("big5-text-input").value, "", "Successful Revert must immediately clear pending sink content");
    const reverted = artwork();
    const revertedState = snap().state;
    event("input", {data: "R"}); pair({data: "R"}); await unchanged(reverted, "Revert rejects stale pending and trailing unarmed text");
    key(); pair({data: "R"}); await ui.idle(); assert.deepEqual(snap().state.cells[0].bytes, [82]);
    await ok({type: "undo"}); assert.deepEqual(snap().state, revertedState); assert.equal(snap().canUndo, false);
    key(); $("big5-text-input").value = "armed-before-revert";
    await ok({type: "revert"});
    assert.equal($("big5-text-input").value, "", "Successful Revert clears the fresh-key arm and sink");
    const rearmed = artwork(); pair({data: "R"}); await unchanged(rearmed, "Prior Revert arm cannot authorize new-epoch input");
    composition("compositionstart"); await ok({type: "revert"});
    const revertedComposition = artwork(); key(); pair(); await unchanged(revertedComposition, "Revert must not release active composition");
    composition("compositionend"); pair(); await unchanged(revertedComposition, "Revert must not release trailing composition input");
    key(); pair({data: "R"}); await ui.idle(); assert.deepEqual(snap().state.cells[0].bytes, [82]);
    await ok({type: "undo"}); assert.equal(snap().canUndo, false);
    console.log("PASS: Revert pending/arm/sink cleanup, stale rejection, fresh-key recovery and composition quarantine");
    pass("document epoch clears pending input without composition release");

    click(); await ui.idle(); key(); event("beforeinput", {data: "F"});
    const epoch = snap().documentEpoch;
    const failed = await ui.command({type: "open", path: path.join(scratch, "absent-input.ans"), kind: "ansi"}); assert.equal(failed.ok, false);
    await ok({type: "saveAs", destination: path.join(scratch, "input-current.ans")}); assert.equal(snap().documentEpoch, epoch);
    event("input", {data: "F"}); await ui.idle(); assert.deepEqual(snap().state.cells[0].bytes, [70]);
    key(); event("beforeinput", {data: "H"});
    const canceled = await ui.command({type: "open", path: fixture, kind: "ansi", confirm: async () => "cancel"});
    assert.equal(canceled.canceled, true); assert.equal(snap().documentEpoch, epoch);
    event("input", {data: "H"}); await ui.idle(); assert.deepEqual(snap().state.cells[1].bytes, [72]);
    await ok({type: "undo"}); await ok({type: "undo"});
    key(); event("beforeinput", {data: "G"}); $("big5-typing-palette").querySelector("[data-typing-color=\"7\"]").focus(); click(); await ui.idle();
    const loss = artwork(); event("input", {data: "G"}); await unchanged(loss, "Focus loss clears pending data");
    key(); event("beforeinput", {data: "I"}); $("big5-text-input").value = "pending-I";
    const retainedEpoch = snap().documentEpoch;
    const activeFixture = snap().savePath;
    const hiddenFixture = activeFixture + ".temporarily-unavailable";
    await fs.rename(activeFixture, hiddenFixture);
    try {
        const failedRevert = await ui.command({type: "revert"}); assert.equal(failedRevert.ok, false);
        assert.equal(snap().documentEpoch, retainedEpoch);
        assert.equal($("big5-text-input").value, "pending-I", "Failed Revert must not reset pending sink");
    } finally { await fs.rename(hiddenFixture, activeFixture); }
    event("input", {data: "I"}); await ui.idle(); assert.deepEqual(snap().state.cells[0].bytes, [73]);
    key(); event("beforeinput", {data: "K"}); $("big5-text-input").value = "pending-K";
    const canceledRevert = await ui.command({type: "revert", confirm: async () => "cancel"});
    assert.equal(canceledRevert.canceled, true); assert.equal(snap().documentEpoch, retainedEpoch);
    assert.equal($("big5-text-input").value, "pending-K", "Canceled Revert must not reset pending sink");
    event("input", {data: "K"}); await ui.idle(); assert.deepEqual(snap().state.cells[1].bytes, [75]);
    await ok({type: "undo"}); await ok({type: "undo"}); assert.deepEqual(snap().state, revertedState);
    console.log("PASS: failed/canceled Revert retains epoch and authorized pending input");
    pass("failed Open and Save preserve epoch focus loss clears pending");

    await ok({type: "commitText", text: "Z", documentEpoch: snap().documentEpoch});
    const edited = artwork(); $("big5-typing-palette").querySelector("[data-typing-color=\"7\"]").focus();
    $("big5-typing-palette").querySelector("[data-typing-color=\"7\"]").dispatchEvent(new KeyboardEvent("keydown", {key: "z", ctrlKey: true, bubbles: true}));
    await ui.handleCommand({type: "undo"}); await unchanged(edited, "Ordinary form cannot invoke artwork undo");
    document.dispatchEvent(new KeyboardEvent("keydown", {key: "z", ctrlKey: true, bubbles: true}));
    await unchanged(edited, "Document-delivered fallback must respect actual ordinary form focus");
    await native({events: [{type: "keyDown", keyCode: "Z", modifiers: ["control"]}, {type: "keyUp", keyCode: "Z", modifiers: ["control"]}]});
    await unchanged(edited, "Native ordinary form accelerator cannot undo artwork");
    $("big5-typing-palette").querySelector("[data-typing-color=\"7\"]").dispatchEvent(new KeyboardEvent("keydown", {key: "a", bubbles: true}));
    $("big5-typing-palette").querySelector("[data-typing-color=\"7\"]").dispatchEvent(new InputEvent("input", {data: "A", inputType: "insertText", bubbles: true}));
    await unchanged(edited, "Ordinary form cannot type artwork");
    click(); await ui.idle(); key("z", {ctrlKey: true}); await ui.idle(); assert.deepEqual(snap().state, revertedState);
    pass("ordinary forms protected owned sink renderer undo fallback");

    await ok({type: "place", x: 0, y: 0, bytes: [0xa4, 0x40]});
    click(1); await ui.idle(); assert.deepEqual(snap().selection, {x: 0, y: 0, half: 0}); assert.equal(snap().cursor.preferredX, 1);
    key("ArrowRight", {shiftKey: true}); await ui.idle(); assert.equal(snap().rectangle.focus.x, 2);
    key("Home"); await ui.idle(); assert.equal(snap().cursor.x, 0);
    key("Insert", {shiftKey: true}); await ui.idle(); assert.equal(snap().editMode, "overwrite"); assert.equal($("insert_mode").textContent, "");
    assert.deepEqual(await ipcRenderer.invoke("p2b-test-toggle-insert-menu", false), {enabled: true, checked: false}, "Keyboard overwrite updates menu check state");
    key("Insert"); await ui.idle(); assert.equal(snap().editMode, "insert"); assert.equal($("insert_mode").textContent, "Ins");
    assert.deepEqual(await ipcRenderer.invoke("p2b-test-toggle-insert-menu", false), {enabled: true, checked: true}, "Keyboard Insert updates menu check state");
    const tab = new KeyboardEvent("keydown", {key: "Tab", bubbles: true, cancelable: true}); $("big5-text-input").dispatchEvent(tab); assert.equal(tab.defaultPrevented, false);
    const outline = $("big5-selection"); await ok({type: "select", x: 1, y: 0}); assert.equal(outline.style.left, "0px"); assert.equal(outline.style.width, "20px");
    assert.deepEqual(snap().selection, {x: 0, y: 0, half: 1}, "Explicit split-half selection remains available");
    const splitBefore = snap().state;
    await ok({type: "colors", x: 0, y: 0, target: "right", fg: 9});
    assert.equal(snap().state.cells[0].fg, 7); assert.equal(snap().state.cells[1].fg, 9);
    await ok({type: "undo"}); assert.deepEqual(snap().state, splitBefore); assert.equal(snap().selection.half, 1);
    key("Delete"); await ui.idle(); assert.deepEqual(snap().state.cells.slice(0, 2).map(c => c.bytes), [[32], [32]]);
    await ok({type: "undo"}); assert.deepEqual(snap().state, splitBefore);
    key("ArrowRight"); await ui.idle(); key("Backspace"); await ui.idle();
    assert.deepEqual(snap().state.cells.slice(0, 2).map(c => c.bytes), [[32], [32]]);
    await ok({type: "undo"}); assert.deepEqual(snap().state, splitBefore);
    key("End", {shiftKey: true}); await ui.idle(); assert.equal(snap().rectangle.focus.x, 79);
    key("Home"); await ui.idle(); key("Enter"); await ui.idle(); assert.deepEqual(snap().cursor, {x: 0, y: 1, preferredX: 0});
    assert.deepEqual(snap().state, splitBefore, "Enter moves only within existing rows");
    pass("whole-unit pointer navigation mode and cursor outline");

    const layers = () => ["ice_color_container", "blink_off_container", "preview"].map(id => [...$(id).querySelectorAll("canvas")]);
    const pixels = canvases => canvases.map(layer => layer.map(canvas =>
        Buffer.from(canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data)));
    for (const rows of [60, 320]) {
        const row = rows === 60 ? 2 : 3, offset = row * 80;
        await ok({type: "resizeCanvas", columns: 80, rows});
        await ok({type: "setEditMode", mode: "overwrite"});
        await ok({type: "place", x: 18, y: row, bytes: [0xa4, 0x40], attrs: [{fg: 7, bg: 1, blink: true}, {fg: 15, bg: 3, blink: true}]});
        await ok({type: "place", x: 30, y: row, bytes: [0xa4, 0x40], attrs: [{fg: 7, bg: 1, blink: true}, {fg: 15, bg: 3, blink: true}]});
        await ok({type: "moveCursor", action: {type: "point", x: 0, y: row}});
        $("big5-text-input").focus();
        const mounted = layers();
        assert.ok(mounted.every(layer => layer.length), "Artwork, blink and preview must be mounted");
        const start = traces.length;
        const events = Array.from({length: 24}, (_, i) => [
            {type: "keyDown", keyCode: "-", modifiers: i ? ["isAutoRepeat"] : []}, {type: "char", keyCode: "-"}
        ]).flat();
        await native({events: [...events, {type: "keyUp", keyCode: "-"}], repeatInterval: 12});
        assert.equal(traces.slice(start).filter(t => t.type === "keydown" && t.key === "-" && t.repeat).length, 23);
        assert.equal(traces.slice(start).filter(t => t.type === "input" && t.data === "-").length, 24);
        assert.deepEqual(snap().state.cells.slice(offset, offset + 24).map(cell => cell.bytes), Array.from({length: 24}, () => [45]));
        assert.equal(snap().cursor.x, 24);
        await ok({type: "setEditMode", mode: "insert"});
        await ok({type: "commitText", text: "-", documentEpoch: snap().documentEpoch});
        assert.deepEqual(snap().state.cells[offset + 31].bytes, [0xa4, 0x40], "Insert shifts the next Big5 glyph as a complete unit");
        assert.ok(layers().every((layer, i) => layer.length === mounted[i].length &&
            layer.every((canvas, j) => canvas === mounted[i][j])), `Typing must keep canvases mounted (${rows} rows)`);
        const patched = pixels(layers());
        if (rows === 320) {
            const viewport = $("viewport");
            const top = viewport.scrollTop;
            const scrollTo = y => { viewport.scrollTop = y; viewport.dispatchEvent(new Event("scroll")); };
            scrollTo(3200);
            assert.ok(layers()[0].every(canvas => !mounted[0].includes(canvas)), "Scrolling away unmounts the edited band");
            scrollTo(top);
            assert.deepEqual(pixels(layers()), patched, "Scrolling back paints the edited state");
        }
        await ok({type: "undo"});
        assert.deepEqual(snap().state.cells[offset + 30].bytes, [0xa4, 0x40]);
        await ok({type: "redo"});
        assert.deepEqual(pixels(layers()), patched, `Incremental pixels must match a full redraw (${rows} rows)`);
    }
    pass("native repeat stays in order and repaints mounted artwork, blink and preview in place");

    await ok({type: "setArtworkDisplay", option: "pttStyle"});
    await ok({type: "setTypingColors", fg: 7, bg: 0});
    const bytesFor = glyph => ui.session.activeResources().profile.entries().find(entry => entry.unicode === glyph).bytes;
    for (const [rows, row] of [[102, 100], [320, 16]]) {
        await ok({type: "resizeCanvas", columns: 80, rows});
        await ok({type: "setEditMode", mode: "overwrite"});
        await ok({type: "place", x: 70, y: row - 1, bytes: bytesFor("▏")});
        await ok({type: "place", x: 74, y: row, bytes: bytesFor("▉"),
            attrs: [{fg: 7, bg: 0, blink: true}, {fg: 7, bg: 0, blink: true}]});
        const viewport = $("viewport");
        viewport.scrollTop = row * 20 - 100;
        viewport.dispatchEvent(new Event("scroll"));
        await ok({type: "moveCursor", action: {type: "point", x: 70, y: row}});
        const mounted = layers();
        assert.ok(mounted[0].length >= 2, "Both sides of the band boundary must be mounted");
        const upper = mounted[0][0];
        const joinPixel = () => upper.getContext("2d").getImageData(708, upper.height - 1, 1, 1).data[0];
        assert.equal(joinPixel(), 0, "Before typing, the narrow block has no join");

        await ok({type: "commitText", text: "▉", documentEpoch: snap().documentEpoch});
        assert.ok(layers().every((layer, i) => layer.length === mounted[i].length &&
            layer.every((canvas, j) => canvas === mounted[i][j])), `Smoothed typing must keep canvases mounted (${rows} rows)`);
        assert.equal(joinPixel(), 192, "Typing updates the join in the preceding band");
        const patched = pixels(layers());
        await ok({type: "undo"});
        await ok({type: "redo"});
        assert.deepEqual(pixels(layers()), patched, `Smoothed artwork, blink and preview must match a full redraw (${rows} rows)`);
    }
    pass("smoothed typing updates both sides of a band boundary in place");
    return {groups, marker: "PASS: P2b input completion"};
}
// Fail if native editing loses a split half, encoded alias, full history context,
// source provenance, exact resource identity, or artwork-only PNG pixels.
async function authentic({id, rawPath, file, expectedProfile}) {
    const ui = await require("../../app/big5/controller").ready; await ui.idle();
    const {ipcRenderer} = require("electron");
    const $ = id => document.getElementById(id), snap = () => ui.session.snapshot();
    const context = () => ({state: snap().state, cursor: snap().cursor, selection: snap().selection});
    const warnings = () => snap().state.source.diagnostics;
    const ok = async cmd => { const r = await ui.command(cmd); assert.equal(r.ok, true, JSON.stringify(r)); return r; };
    const native = async action => { await ipcRenderer.invoke("p2b-test-native", action); await ui.idle(); };
    const key = async keyCode => native({events: [{type: "keyDown", keyCode}, {type: "keyUp", keyCode}]});
    const type = async text => {
        await native({events: [{type: "keyDown", keyCode: "A"}]});
        await native({text}); await native({events: [{type: "keyUp", keyCode: "A"}]});
    };
    const point = async (x, y) => {
        ui.controls.actualSize();
        const rect = $("canvas_container").getBoundingClientRect(), state = snap().state;
        $("canvas_container").dispatchEvent(new MouseEvent("mousedown", {button: 0, bubbles: true,
            clientX: rect.left + (x + .5) * rect.width / state.columns, clientY: rect.top + (y + .5) * rect.height / state.rows}));
        await ui.idle();
    };
    const choose = async (id, value) => {
        if (id === "big5-typing-fg") $("big5-typing-palette").querySelector(`[data-typing-color="${value}"]`).click();
        else if (id === "big5-typing-bg") $("big5-typing-palette").querySelector(`[data-typing-color="${value}"]`).dispatchEvent(new MouseEvent("mousedown", {button: 2, bubbles: true}));
        else { $(id).value = value; $(id).dispatchEvent(new Event("change", {bubbles: true})); }
        await ui.idle();
    };
    const initial = snap().state, raw = await fs.readFile(rawPath), sourceWarnings = warnings();
    require('./source-warning-assertions').assertSourceArrival(document, sourceWarnings);
    assert.equal(snap().sourcePath, rawPath);
    assert.equal(initial.source.bytesBase64, raw.toString("base64"));
    assert.equal(initial.profileHash, expectedProfile);
    assert.equal(ui.session.activeResources().profile.fingerprint, expectedProfile);
    assert.deepEqual(ui.session.activeResources().rendering, initial.rendering);
    assert.deepEqual(sourceWarnings, initial.source.diagnostics);
    const index = initial.cells.findIndex((c, i) => c.bytes?.length === 2 && i % initial.columns < initial.columns - 5);
    assert.ok(index >= 0); const x = index % initial.columns, y = Math.floor(index / initial.columns);
    await point(x + 1, y);
    assert.deepEqual(snap().cursor, {x, y, preferredX: x + 1});
    assert.deepEqual(snap().selection, {x, y, half: 0});
    await choose("big5-typing-fg", 6); await choose("big5-typing-bg", 3);
    const transactions = [];
    const edit = async action => { const before = context(); await action(); const after = context(); assert.notDeepEqual(after.state, before.state); transactions.push({before, after}); };
    await edit(() => type("A"));
    const ascii = structuredClone(initial);
    ascii.cells[index] = {blink: false, owner: index, bytes: [65], fg: 6, bg: 3};
    ascii.cells[index + 1] = {blink: false, owner: index + 1, bytes: [32], fg: initial.cells[index + 1].fg, bg: initial.cells[index + 1].bg};
    assert.deepEqual(snap().state, ascii, "ASCII overwrite preserves exact untouched cells and residual half attributes");
    await ok({type: "undo"}); assert.deepEqual(context(), transactions[0].before);
    await ok({type: "redo"}); assert.deepEqual(context(), transactions[0].after);
    await point(x, y); await key("Insert"); assert.equal(snap().editMode, "insert");
    const beforeInsert = snap().state;
    await edit(() => type("一"));
    const inserted = structuredClone(beforeInsert), rowEnd = (y + 1) * initial.columns;
    // Independently shift captured original cells; never decode/re-encode aliases.
    inserted.cells[index] = {blink: false, owner: index, bytes: [0xa4, 0x40], fg: 6, bg: 3};
    inserted.cells[index + 1] = {blink: false, owner: index, bytes: null, fg: 6, bg: 3};
    for (let i = index; i < rowEnd - 2; i++) {
        const c = beforeInsert.cells[i], owner = beforeInsert.cells[c.owner];
        inserted.cells[i + 2] = c.owner + owner.bytes.length <= rowEnd - 2 ? {...c, owner: c.owner + 2} : {blink: false, owner: i + 2, bytes: [32], fg: 6, bg: 3};
    }
    assert.deepEqual(snap().state, inserted, "Insert retains shifted aliases/half attributes, removes overflowing whole units, never wraps");
    await point(x, y);
    await require('./tool-controls').selectTool('draw-colorize');
    const {changeDrawingControl: change, setColorizeChannels} = require('./draw-controls');
    await change('big5-drawing-split', true); await setColorizeChannels(true, true);
    for (const [id, value] of [['left-fg',9],['left-bg',4],['right-fg',14],['right-bg',2]]) await change('big5-drawing-'+id, value);
    await edit(async () => {
        $('viewport').scrollTop = y * 20;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const rect = $("canvas_container").getBoundingClientRect(), state = snap().state;
        const p = {x:Math.round(rect.left+(x+.5)*rect.width/state.columns),y:Math.round(rect.top+(y+.5)*rect.height/state.rows),button:'left',clickCount:1};
        assert.ok($('canvas_container').contains(document.elementFromPoint(p.x,p.y)), `Native recolour target must hit artwork: ${JSON.stringify({id,x,y,p,hit:document.elementFromPoint(p.x,p.y)?.id,viewport:[$('viewport').scrollTop,innerHeight],tool:$('big5-panel').dataset.activeTool})}`);
        await native({events:[{type:'mouseDown',...p},{type:'mouseUp',...p}]});
    });
    const split = structuredClone(inserted);
    Object.assign(split.cells[index], {fg: 9, bg: 4}); Object.assign(split.cells[index + 1], {fg: 14, bg: 2});
    assert.deepEqual(snap().state, split);
    const beforeRestore = snap();
    await require('./tool-controls').selectTool('select');
    await choose('big5-typing-fg',6); await choose('big5-typing-bg',3);
    assert.deepEqual(snap().state, beforeRestore.state);
    assert.equal(snap().canUndo, beforeRestore.canUndo); assert.equal(snap().canRedo, beforeRestore.canRedo);
    assert.equal(snap().dirty, beforeRestore.dirty, 'Restoring typing context adds no artwork history');
    await edit(() => key("Delete"));
    const deleted = structuredClone(split);
    for (let i = index; i < rowEnd - 2; i++) deleted.cells[i] = {...split.cells[i + 2], owner: split.cells[i + 2].owner - 2};
    for (let i = rowEnd - 2; i < rowEnd; i++) deleted.cells[i] = {blink: false, owner: i, bytes: [32], fg: 6, bg: 3};
    assert.deepEqual(snap().state, deleted, "Delete removes complete pair, shifts exact bytes and attrs, fills typing-colour tail");
    await key("Right"); assert.equal(snap().cursor.x, x + 1, `Native Right must move to the next owner before Backspace: ${JSON.stringify({actual:snap().cursor,x,want:x+1,focus:document.activeElement?.id})}`);
    await edit(() => key("Backspace"));
    const backspaced = structuredClone(deleted);
    for (let i = index; i < rowEnd - 1; i++) backspaced.cells[i] = {...deleted.cells[i + 1], owner: deleted.cells[i + 1].owner - 1};
    backspaced.cells[rowEnd - 1] = {blink: false, owner: rowEnd - 1, bytes: [32], fg: 6, bg: 3};
    assert.deepEqual(snap().state, backspaced);
    const beforeEnter = snap().state; await key("Enter");
    assert.deepEqual(snap().state, beforeEnter); assert.deepEqual(snap().cursor, {x: 0, y: y + 1, preferredX: 0});
    await edit(() => type("B"));
    for (const transaction of [...transactions].reverse()) { await ok({type: "undo"}); assert.deepEqual(context(), transaction.before); }
    assert.deepEqual(snap().state, initial); assert.equal(snap().canUndo, false);
    for (const transaction of transactions) { await ok({type: "redo"}); assert.deepEqual(context(), transaction.after); }
    assert.equal(snap().canRedo, false); assert.deepEqual(snap().typingColors, {fg: 6, bg: 3}); assert.equal(snap().editMode, "insert");
    await type("😀");
    assert.deepEqual(snap().state.cells[(y + 1) * initial.columns + 1].bytes, [63]);
    assert.equal(snap().inputFeedback.at(-1).diagnostics[0].code, "SUBSTITUTED_INPUT");
    assert.deepEqual(snap().state.source, initial.source); assert.deepEqual(warnings(), sourceWarnings);
    await ok({type: "saveAs", destination: file}); assert.equal(snap().dirty, false);
    const saved = snap().state;
    assert.ok((await fs.stat(file)).isFile(), "Production Save As must write an ANSI file");
    assert.deepEqual(await fs.readFile(rawPath), raw);
    console.log(`PASS: ${id} literal native overwrite/insert/delete/backspace/Enter/split and six complete history contexts`);
    return {state: saved, transactions: transactions.length};
}

async function authenticReopen({id, file, expected, scratch}) {
    const ui = await require("../../app/big5/controller").ready; await ui.idle();
    const snap = () => ui.session.snapshot(), {ipcRenderer} = require("electron");
    assert.equal(snap().sourcePath, file);
    const reopenedState = snap().state;
    require("../ansi-grid.cjs").assertAnsiGrid(expected.cells, reopenedState.cells);
    assert.equal(snap().canUndo, false); assert.equal(snap().canRedo, false); assert.equal(snap().dirty, false);
    assert.deepEqual(snap().cursor, {x: 0, y: 0, preferredX: 0}); assert.equal(snap().editMode, "overwrite");
    assert.deepEqual(snap().typingColors, {fg: 7, bg: 0}); assert.deepEqual(snap().inputFeedback, []);
    assert.equal(ui.session.activeResources().profile.fingerprint, reopenedState.profileHash);
    assert.deepEqual(ui.session.activeResources().rendering, reopenedState.rendering);
    require('./source-warning-assertions').assertSourceArrival(document, reopenedState.source.diagnostics);
    const nativeRows = id === "B5-0018" ? [99, 100, 199, 200, 265] : [0];
    for (const y of nativeRows) {
        const canvas = document.getElementById("canvas_container"), rect = canvas.getBoundingClientRect();
        canvas.dispatchEvent(new MouseEvent("mousedown", {button: 0, bubbles: true,
            clientX: rect.left + .5 * rect.width / reopenedState.columns, clientY: rect.top + (y + .5) * rect.height / reopenedState.rows})); await ui.idle();
        const editingBefore = {state: snap().state, cursor: snap().cursor, selection: snap().selection};
        assert.equal(snap().cursor.y, y);
        await ipcRenderer.invoke("p2b-test-native", {events: [{type: "keyDown", keyCode: "A"}]});
        await ipcRenderer.invoke("p2b-test-native", {text: "一"});
        await ipcRenderer.invoke("p2b-test-native", {events: [{type: "keyUp", keyCode: "A"}]}); await ui.idle();
        assert.deepEqual(snap().state.cells[y * reopenedState.columns].bytes, [0xa4, 0x40]); assert.equal(snap().dirty, true);
        assert.equal((await ui.command({type: "undo"})).ok, true);
        require("../ansi-grid.cjs").assertAnsiGrid(editingBefore.state.cells, snap().state.cells);
        assert.deepEqual({cursor: snap().cursor, selection: snap().selection}, {cursor: editingBefore.cursor, selection: editingBefore.selection});
        assert.equal(snap().dirty, false);
    }
    // Compare every RGBA byte with actual production canvas chunks while enabling
    // zoom, cursor, guide and reference overlays.
    const result = await ui.command({type: "exportPng"}); assert.equal(result.ok, true);
    const UPNG = require("upng-js"), png = UPNG.decode(result.bytes.buffer.slice(result.bytes.byteOffset, result.bytes.byteOffset + result.bytes.byteLength));
    ui.controls.zoomIn(); document.getElementById("guide").classList.remove("hidden");
    document.getElementById("reference_image").style.backgroundColor = "red";
    document.getElementById("reference_image").style.opacity = "1";
    const overlayResult = await ui.command({type: "exportPng"}); assert.equal(overlayResult.ok, true);
    const overlay = UPNG.decode(overlayResult.bytes.buffer.slice(overlayResult.bytes.byteOffset, overlayResult.bytes.byteOffset + overlayResult.bytes.byteLength));
    const rgba = new Uint8Array(UPNG.toRGBA8(png)[0]), pixels = new Uint8Array(rgba.length); let offset = 0;
    const chunks = document.querySelectorAll("#ice_color_container canvas");
    for (const c of chunks) { const part = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; pixels.set(part, offset); offset += part.length; }
    assert.equal(png.width, reopenedState.columns * 10); assert.equal(png.height, reopenedState.rows * 20);
    assert.equal(offset, rgba.length); assert.deepEqual(rgba, pixels); assert.deepEqual(new Uint8Array(UPNG.toRGBA8(overlay)[0]), pixels);
    // Controller ruling: B5-0030 is warning-bearing, not tall. B5-0018 is the
    // existing accepted tall fixture; neither document's height is fabricated.
    if (id === "B5-0030") {
        assert.equal(reopenedState.rows, 76); assert.equal(png.width, 800); assert.equal(png.height, 1520); assert.equal(chunks.length, 1);
    }
    if (id === "B5-0018") {
        assert.equal(reopenedState.rows, 266); assert.equal(png.width, 800); assert.equal(png.height, 5320);
        assert.deepEqual(Array.from(chunks, c => [c.width, c.height]), [[800, 2000], [800, 2000], [800, 1320]]);
        for (const y of nativeRows) {
            const local = chunks[Math.floor(y / 100)].getContext("2d").getImageData(0, (y % 100) * 20, 800, 20).data;
            assert.deepEqual(rgba.slice(y * 20 * 800 * 4, (y + 1) * 20 * 800 * 4), new Uint8Array(local), `Tall row ${y}: both chunk boundaries and final lower row`);
        }
        console.log("PASS: B5-0018 native edit/Undo and PNG rows 99/100/199/200/265 across both chunk joins and final lower row");
    }
    require("../ansi-grid.cjs").assertAnsiGrid(reopenedState.cells, snap().state.cells); assert.equal(snap().dirty, false);
    await fs.writeFile(path.join(scratch, `${id}.png`), overlayResult.bytes, {flag: "wx"});
    console.log(`PASS: ${id} exact resources/reopen/reset/native continued edit/undo/complete PNG RGBA (${chunks.length} chunks, ${rgba.length} bytes)`);
    return {chunks: chunks.length, rgbaBytes: rgba.length};
}

async function authenticTallSave({rawPath, file}) {
    const ui = await require("../../app/big5/controller").ready; await ui.idle();
    const before = ui.session.snapshot().state, raw = await fs.readFile(rawPath);
    assert.equal(ui.session.snapshot().sourcePath, rawPath); assert.equal(before.source.bytesBase64, raw.toString("base64"));
    assert.equal(before.rows, 266); assert.equal(before.columns, 80);
    const result = await ui.command({type: "saveAs", destination: file}); assert.equal(result.ok, true);
    assert.equal(ui.session.snapshot().dirty, false); assert.deepEqual(ui.session.snapshot().state, before);
    assert.ok((await fs.stat(file)).isFile(), "Production ANSI Save As must write the tall fixture");
    assert.deepEqual(await fs.readFile(rawPath), raw);
    return {state: before};
}

async function activation({original, expanded, originalState, expandedState}) {
    const ui = await require("../../app/big5/controller").ready; await ui.idle();
    const $ = id => document.getElementById(id), snap = () => ui.session.snapshot();
    const ok = async cmd => { const r = await ui.command(cmd); assert.equal(r.ok, true, JSON.stringify(r)); return r; };
    const event = (type, data = "十") => $("big5-text-input").dispatchEvent(new InputEvent(type, {bubbles: true, cancelable: true, inputType: "insertText", data}));
    const key = () => $("big5-text-input").dispatchEvent(new KeyboardEvent("keydown", {key: "a", bubbles: true}));
    const comp = type => $("big5-text-input").dispatchEvent(new CompositionEvent(type, {bubbles: true, data: "十"}));
    const nativeType = async text => {
        $("big5-text-input").focus(); const {ipcRenderer} = require("electron");
        await ipcRenderer.invoke("p2b-test-native", {events: [{type: "keyDown", keyCode: "A"}]});
        await ipcRenderer.invoke("p2b-test-native", {text});
        await ipcRenderer.invoke("p2b-test-native", {events: [{type: "keyUp", keyCode: "A"}]}); await ui.idle();
    };
    $("big5-text-input").focus(); key(); event("beforeinput");
    await ok({type: "open", path: expanded, kind: "ansi", confirm: async () => "discard"});
    const pending = snap(); event("input"); event("beforeinput"); event("input"); await ui.idle();
    require("../ansi-grid.cjs").assertAnsiGrid(expandedState.cells, snap().state.cells);
    assert.deepEqual(snap().cursor, pending.cursor); assert.equal(snap().canUndo, false);
    await nativeType("一"); assert.deepEqual(snap().state.cells[0].bytes, [0xa4, 0x40]); await ok({type: "undo"});
    openChooser($("big5-bank-host"));
    await ok({type: "open", path: original, kind: "ansi", confirm: async () => "discard"});
    assert.equal($("big5-bank-host").querySelector("[data-chooser]").hidden, true);
    assert.equal(ui.nativeContext().authorized, true, "Same-profile replacement clears outgoing chooser authorization");
    const activeOriginal = snap().state;
    await ok({type: "commitText", text: "A", documentEpoch: snap().documentEpoch});
    await require("electron").ipcRenderer.invoke("p2b-test-native", {events: [{type: "keyDown", keyCode: "Z", modifiers: ["control"]}, {type: "keyUp", keyCode: "Z", modifiers: ["control"]}]});
    await ui.idle();
    require("../ansi-grid.cjs").assertAnsiGrid(activeOriginal.cells, snap().state.cells);
    await ok({type: "open", path: expanded, kind: "ansi", confirm: async () => "discard"});
    comp("compositionstart");
    await ok({type: "open", path: original, kind: "ansi", confirm: async () => "discard"});
    key(); event("beforeinput"); event("input"); comp("compositionend"); event("beforeinput"); event("input"); await ui.idle();
    require("../ansi-grid.cjs").assertAnsiGrid(originalState.cells, snap().state.cells); assert.equal(snap().canUndo, false);
    const baselineOriginal = snap().state;
    await nativeType("😀"); assert.deepEqual(snap().state.cells[0].bytes, [63]); assert.equal(snap().inputFeedback.at(-1).diagnostics[0].code, "SUBSTITUTED_INPUT");
    await ok({type: "setEditMode", mode: "insert"}); await ok({type: "setTypingColors", fg: 6, bg: 3});
    const before = snap(), resources = ui.session.activeResources();
    const notices = () => [...$("big5-notification-list").children].map(node => ({id: node.dataset.notificationId, text: node.textContent}));
    const feedback = notices();
    const failed = await ui.command({type: "open", path: original + ".absent", kind: "ansi"}); assert.equal(failed.ok, false);
    const afterFailure = notices();
    for (const prior of feedback) assert.deepEqual(afterFailure.find(item => item.id === prior.id), prior, "Failed Open retains earlier warnings");
    const added = afterFailure.filter(item => !feedback.some(prior => prior.id === item.id));
    assert.equal(added.length, 1, "Failed Open adds its own notification without replacing prior warnings");
    assert.ok(added[0].text.includes(original + ".absent")); assert.ok(added[0].text.includes(failed.error.code));
    const canceled = await ui.command({type: "open", path: expanded, kind: "ansi", confirm: async () => "cancel"}); assert.equal(canceled.canceled, true);
    const after = snap();
    require("../ansi-grid.cjs").assertAnsiGrid(before.state.cells, after.state.cells);
    for (const field of ["cursor", "selection", "typingColors", "editMode", "inputFeedback", "documentEpoch", "dirty", "canUndo", "canRedo", "sourcePath"]) assert.deepEqual(after[field], before[field], field);
    assert.equal(ui.session.activeResources(), resources); assert.deepEqual(notices(), afterFailure, "Canceled Open adds no error and retains the earlier notices");
    await ok({type: "undo"});
    require("../ansi-grid.cjs").assertAnsiGrid(baselineOriginal.cells, snap().state.cells);
    assert.deepEqual(snap().state.source, baselineOriginal.source); assert.equal(snap().dirty, false);
    console.log("PASS: authentic same-profile pending/composition quarantine, native conversion, failed/canceled activation preservation");
    return {groups: 3};
}
module.exports = {panel, input, authentic, authenticReopen, authenticTallSave, activation};
