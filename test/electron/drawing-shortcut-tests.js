const assert = require("node:assert/strict");
const {wait} = require("./setup-tests");

async function run(win, {idle, snapshot, evalInEditor, showNotification, tryOpenCurrent}) {
    const modifier = process.platform === "darwin" ? "meta" : "control";
    const debuggerSession = win.webContents.debugger;
    debuggerSession.attach("1.3");
    const dispatch = (method, params) => debuggerSession.sendCommand(`Input.${method}`, params);
    const primaryKey = modifier === "meta"
        ? {key: "Meta", code: "MetaLeft", windowsVirtualKeyCode: 91}
        : {key: "Control", code: "ControlLeft", windowsVirtualKeyCode: 17};
    const modifierBits = {alt: 1, control: 2, meta: 4, shift: 8};
    const namedKeys = {
        "[": ["BracketLeft", 219], "]": ["BracketRight", 221], F3: ["F3", 114], Enter: ["Enter", 13], " ": ["Space", 32],
        PageUp: ["PageUp", 33], PageDown: ["PageDown", 34], Escape: ["Escape", 27],
        ArrowLeft: ["ArrowLeft", 37], ArrowUp: ["ArrowUp", 38], ArrowRight: ["ArrowRight", 39], ArrowDown: ["ArrowDown", 40],
    };
    function keyParams(keyCode, modifiers) {
        const [code, windowsVirtualKeyCode] = namedKeys[keyCode] ||
            [/^\d$/.test(keyCode) ? `Digit${keyCode}` : `Key${keyCode.toUpperCase()}`, keyCode.toUpperCase().charCodeAt(0)];
        return {key: keyCode, code, windowsVirtualKeyCode, modifiers: modifiers.reduce((bits, name) => bits | modifierBits[name], 0)};
    }
    async function key(keyCode, modifiers = [modifier]) {
        const params = keyParams(keyCode, modifiers);
        const text = !modifiers.length && keyCode.length === 1 ? keyCode : undefined;
        await dispatch("dispatchKeyEvent", {...params, type: text ? "keyDown" : "rawKeyDown", ...(text ? {text} : {})});
        await dispatch("dispatchKeyEvent", {...params, type: "keyUp"});
        await idle(win);
    }
    async function nativeHistoryKey(keyCode, cellByte, modifiers = [modifier]) {
        win.webContents.sendInputEvent({type: "keyDown", keyCode, modifiers});
        win.webContents.sendInputEvent({type: "keyUp", keyCode, modifiers});
        const controller = JSON.stringify(require.resolve("../../app/big5/controller"));
        await wait(win, `require(${controller}).ready.then(ui => ui.session.snapshot().state.cells[2].bytes[0] === ${cellByte})`);
    }
    const activeTool = () => evalInEditor("document.getElementById('big5-panel').dataset.activeTool");
    const width = () => evalInEditor("Number(document.getElementById('big5-draw-brush-number').textContent)");
    const page = () => evalInEditor("Number(document.querySelector('[data-bank-page-input]').value)");
    const focusArtwork = () => evalInEditor("document.getElementById('big5-text-input').focus()");
    const before = await snapshot(win);
    win.focus();
    win.webContents.focus();
    await focusArtwork();
    await key("d");
    assert.equal(await evalInEditor("document.getElementById('big5-split-colour-studio').open"), false);
    assert.match(await evalInEditor("document.getElementById('big5-notification-list').textContent"), /No character to recolour/);
    assert.equal(await evalInEditor("document.activeElement.id"), "big5-text-input");

    for (const modifiers of [[modifier, "alt"], [modifier, "shift"], [modifier === "meta" ? "control" : "meta"]]) {
        await key("2", modifiers);
        assert.equal(await activeTool(), "select", "Tool shortcuts require the exact platform modifier");
    }
    for (const [digit, tool] of [["2", "freehand"], ["3", "fill"], ["4", "eyedropper"], ["5", "line-character"],
        ["6", "rectangle-character"], ["7", "ellipse-character"], ["1", "select"]]) {
        await key(digit);
        assert.equal(await activeTool(), tool, `${modifier}+${digit} selects ${tool}`);
    }

    for (const [arrow, tool] of [["ArrowUp", "ellipse-character"], ["ArrowDown", "select"],
        ["ArrowDown", "freehand"], ["ArrowDown", "blocks-h"], ["ArrowDown", "fill"], ["ArrowDown", "eyedropper"], ["ArrowDown", "line-character"],
        ["ArrowDown", "rectangle-character"], ["ArrowDown", "ellipse-character"], ["ArrowDown", "select"]]) {
        await key(arrow);
        assert.equal(await activeTool(), tool, `${modifier}+${arrow} cycles to ${tool}`);
    }
    const repeat = keyParams("ArrowDown", [modifier]);
    await dispatch("dispatchKeyEvent", {...repeat, type: "rawKeyDown"});
    await idle(win);
    await dispatch("dispatchKeyEvent", {...repeat, type: "rawKeyDown", autoRepeat: true});
    await dispatch("dispatchKeyEvent", {...repeat, type: "keyUp"});
    await idle(win);
    assert.equal(await activeTool(), "freehand", "A held chord selects just one tool");
    await evalInEditor("document.getElementById('big5-draw-half-block').click()");
    await idle(win);
    assert.equal(await activeTool(), "draw-half-block");
    await key("ArrowDown");
    assert.equal(await activeTool(), "blocks-h", "Draw variants cycle from the Draw toolbox position");
    await key("ArrowDown");
    assert.equal(await activeTool(), "fill", "Blocks variants cycle from the Blocks toolbox position");
    await key("5");
    await evalInEditor("document.getElementById('big5-line-half-block').click()");
    await idle(win);
    assert.equal(await activeTool(), "line-half-block");
    await key("ArrowUp");
    assert.equal(await activeTool(), "eyedropper", "Shape variants cycle from their toolbox position");
    await key("1");

    const firstPage = await page();
    await key("PageDown");
    assert.equal(await page(), firstPage + 1);
    await evalInEditor("document.querySelector('[data-bank-page-input]').focus()");
    await key("PageUp");
    assert.equal(await page(), firstPage + 1, "The bank number field retains keyboard ownership");
    await focusArtwork();
    await key("PageUp");
    assert.equal(await page(), firstPage);
    await key("PageUp");
    assert.equal(await page(), await evalInEditor("Number(document.querySelector('[data-bank-page-input]').max)"));
    await key("PageDown");
    assert.equal(await page(), firstPage);

    const down = keyParams("PageDown", [modifier]);
    await dispatch("dispatchKeyEvent", {...down, type: "rawKeyDown"});
    assert.equal(await page(), firstPage + 1, "A held chord starts with one immediate bank step");
    await wait(win, `Number(document.querySelector('[data-bank-page-input]').value) === ${firstPage + 2}`);
    await dispatch("dispatchKeyEvent", {...primaryKey, type: "keyUp"});
    const releasedPage = await page();
    await evalInEditor("new Promise(resolve => setTimeout(resolve, 350))");
    assert.equal(await page(), releasedPage, "Releasing the modifier stops paging even if Page Down remains held");
    await dispatch("dispatchKeyEvent", {...down, type: "keyUp", modifiers: 0});

    const up = keyParams("PageUp", [modifier]);
    const total = await evalInEditor("Number(document.querySelector('[data-bank-page-input]').max)");
    const reverseTarget = ((releasedPage - 3 + total) % total) + 1;
    await dispatch("dispatchKeyEvent", {...up, type: "rawKeyDown"});
    await wait(win, `Number(document.querySelector('[data-bank-page-input]').value) === ${reverseTarget}`);
    await dispatch("dispatchKeyEvent", {...up, type: "keyUp"});
    const afterPageRelease = await page();
    await evalInEditor("new Promise(resolve => setTimeout(resolve, 350))");
    assert.equal(await page(), afterPageRelease, "Releasing Page Up stops paging while the modifier stays held");
    await dispatch("dispatchKeyEvent", {...down, type: "rawKeyDown"});
    await evalInEditor("document.querySelector('[data-bank-page-input]').focus()");
    const afterBlur = await page();
    await evalInEditor("new Promise(resolve => setTimeout(resolve, 350))");
    assert.equal(await page(), afterBlur, "Moving focus to the bank field stops the hold");
    await dispatch("dispatchKeyEvent", {...down, type: "keyUp"});
    await focusArtwork();
    for (let index = afterBlur; index > firstPage; index--) await key("PageUp");
    assert.equal(await page(), firstPage);

    await key("a");
    assert.equal((await snapshot(win)).selectionMode, "rectangle");
    await key("PageDown");
    assert.equal(await page(), firstPage + 1, "Bank navigation remains available with a settled selection");
    await key("ArrowUp", [modifier, "shift"]);
    assert.equal((await snapshot(win)).typingColors.fg, 6, "Sidebar colours can still change with a settled selection");
    await key("c", []);
    assert.equal((await snapshot(win)).selectionMode, "preview", "Selection C still starts floating copy");
    await key("d");
    assert.match(await evalInEditor("document.getElementById('big5-notification-list').textContent"), /Place or cancel the floating block first/);
    await key("2");
    await key("PageUp");
    await key("ArrowDown");
    await key("ArrowDown", [modifier, "shift"]);
    assert.equal(await activeTool(), "select");
    assert.equal(await page(), firstPage + 1);
    assert.equal((await snapshot(win)).typingColors.fg, 6);
    assert.equal((await snapshot(win)).selectionMode, "preview", "Drawing shortcuts leave floating placement alone");
    await key("Escape", []);
    if ((await snapshot(win)).selectionMode === "rectangle") await key("Escape", []);
    await key("PageUp");
    await key("ArrowDown", [modifier, "shift"]);
    assert.equal(await page(), firstPage);
    assert.deepEqual((await snapshot(win)).typingColors, before.typingColors);

    await key("2");
    await key("PageDown");
    assert.equal(await page(), firstPage, "A hidden bank is not paged from Draw");
    await key("]");
    assert.equal(await width(), 2);
    for (let i = 0; i < 8; i++) await key("]");
    assert.equal(await width(), 9);
    for (let i = 0; i < 7; i++) await key("[");
    await key("[");
    await key("[");
    assert.equal(await width(), 1);
    await key("5");
    await key("]");
    assert.equal(await width(), 1, "A shape does not change Draw width");

    const bounds = await evalInEditor(`(() => {
        const r = document.getElementById('canvas_container').getBoundingClientRect();
        return {x: Math.ceil(r.left + 4), y: Math.ceil(r.top + 4)};
    })()`);
    await dispatch("dispatchMouseEvent", {type: "mousePressed", button: "left", buttons: 1, clickCount: 1, ...bounds});
    await idle(win);
    assert.equal((await snapshot(win)).lineActive, true, "The shape gesture is active before pressing the modifier");
    await dispatch("dispatchKeyEvent", {...primaryKey, type: "rawKeyDown", modifiers: modifierBits[modifier]});
    await idle(win);
    assert.equal((await snapshot(win)).lineActive, false, "The modifier has canceled and drained the shape");
    await key("2");
    assert.equal(await activeTool(), "line-character", "A chord started during a shape cannot switch tools after its modifier cancels the shape");
    await key("ArrowDown");
    assert.equal(await activeTool(), "line-character", "Tool cycling also respects the gesture guard");
    await showNotification();
    await evalInEditor("document.getElementById('big5-notification-list').focus()");
    assert.equal(await evalInEditor("document.activeElement.id"), "big5-notification-list");
    await dispatch("dispatchKeyEvent", {...primaryKey, type: "keyUp"});
    await dispatch("dispatchMouseEvent", {type: "mouseReleased", button: "left", clickCount: 1, ...bounds});
    await idle(win);
    await focusArtwork();
    await key("2");
    assert.equal(await activeTool(), "freehand", "A modifier released in Notifications does not latch future artwork shortcuts");

    await key("ArrowUp", [modifier, "shift"]);
    assert.deepEqual((await snapshot(win)).typingColors, {fg: 6, bg: 0});
    await key("ArrowLeft", [modifier, "shift"]);
    assert.deepEqual((await snapshot(win)).typingColors, {fg: 6, bg: 15});
    await key("ArrowDown", [modifier, "shift"]);
    await key("ArrowRight", [modifier, "shift"]);
    const after = await snapshot(win);
    assert.deepEqual(after.typingColors, before.typingColors);
    assert.deepEqual(after.state, before.state, "Drawing settings don't edit artwork");
    assert.equal(after.canUndo, before.canUndo);

    await key("1");
    await key("Escape", []);
    assert.equal(await evalInEditor("document.getElementById('big5-attribute-picker').open"), true);
    await key("2");
    assert.equal(await activeTool(), "select", "The colour picker keeps drawing shortcuts out of artwork");
    await key("Escape", []);
    assert.equal(await evalInEditor("document.activeElement.id"), "big5-text-input");

    await evalInEditor("document.querySelector('[data-bank-page-input]').focus()");
    await key("ArrowDown");
    assert.equal(await activeTool(), "select", "Tool cycling leaves the bank field alone");
    assert.equal(await evalInEditor("document.activeElement.matches('[data-bank-page-input]')"), true);
    await focusArtwork();

    await key("2", []);
    await key("[", []);
    await key("]", []);
    assert.deepEqual((await snapshot(win)).state.cells.slice(0, 3).map(cell => cell.bytes), [[50], [91], [93]]);
    const controller = JSON.stringify(require.resolve("../../app/big5/controller"));
    const placed = await evalInEditor(`require(${controller}).ready.then(async ui => {
        const {documentEpoch, state} = ui.session.snapshot();
        return ui.command({type: "typeEncoded", bytes: [0xa2, 0x62], documentEpoch, profileHash: state.profileHash}).then(({ok}) => ({ok}));
    })`);
    assert.equal(placed.ok, true);
    await idle(win);
    const placedState = (await snapshot(win)).state;
    assert.equal(await evalInEditor(`document.querySelector('[data-browse-favorites]').nextElementSibling?.id`), "big5-open-split-colour-studio");
    await evalInEditor("document.getElementById('big5-open-split-colour-studio').click()");
    assert.equal(await evalInEditor("document.getElementById('big5-split-colour-studio').open"), true);
    assert.equal(await tryOpenCurrent(), false, "Studio owns the native file-action guard");
    await evalInEditor(`require(${controller}).ready.then(ui => ui.openFavoritesManager())`);
    assert.equal(await evalInEditor("document.getElementById('big5-personal-manager').hidden"), true, "Favorites cannot open behind Studio");
    const swatchGap = await evalInEditor(`(() => {
        const rail = document.querySelector('#big5-split-colour-studio .split-colour-rail');
        const fg = rail.querySelector('.fg').getBoundingClientRect();
        const bg = rail.querySelector('.bg button').getBoundingClientRect();
        return bg.left - fg.right;
    })()`);
    assert.ok(swatchGap > 8, "The foreground and background swatches have a clear gutter");
    await key("ArrowRight", []);
    await key("ArrowUp", []);
    const reverseButton = await evalInEditor(`(() => {
        const button = document.activeElement;
        const icon = button.querySelector('svg')?.getBoundingClientRect();
        const label = button.querySelector('span')?.getBoundingClientRect();
        return {
            text: button.textContent,
            iconWidth: icon?.width ?? 0,
            centerOffset: icon && label ? icon.top + icon.height / 2 - (label.top + label.height / 2) : null
        };
    })()`);
    assert.ok(reverseButton.iconWidth >= 12, "Reverse has a clearly sized arrow");
    assert.ok(reverseButton.centerOffset !== null && Math.abs(reverseButton.centerOffset) < 1,
        "Reverse arrow is centered beside its label");
    assert.equal(reverseButton.text, "Reverse");
    await key(" ", []);
    assert.equal(await evalInEditor("document.querySelector('#big5-split-colour-studio button[aria-label^=\"F3 ·\"]').getAttribute('aria-pressed')"), "true");
    await key("r");
    assert.equal(await evalInEditor("document.querySelector('#big5-split-colour-studio button[aria-label^=\"F1 ·\"]').getAttribute('aria-pressed')"), "true",
        "Studio Reverse shortcut toggles the preview back to the original layout");
    await key("Escape", []);
    assert.deepEqual((await snapshot(win)).state, placedState, "Studio previews and Cancel leave the placed glyph alone");
    await evalInEditor(`require(${controller}).ready.then(ui => ui.command({type: "select", x: 10, y: 0}).then(({ok}) => ok))`);
    await key("d");
    assert.equal(await evalInEditor("document.getElementById('big5-split-colour-studio').open"), true);
    assert.match(await evalInEditor("document.querySelector('#big5-split-colour-studio header').textContent"), /Last selected · Row 1 · Col 4–5/);
    await wait(win, "document.querySelector('#big5-split-colour-studio .split-colour-sample canvas')?.width === 20");
    const brightSwatch = await evalInEditor(`(() => {
        const rect = document.querySelector('#big5-split-colour-studio button[aria-label="Left foreground 15"]').getBoundingClientRect();
        return {x: rect.x + rect.width / 2, y: rect.y + rect.height / 2};
    })()`);
    await dispatch("dispatchMouseEvent", {type: "mousePressed", button: "right", buttons: 2, clickCount: 1, ...brightSwatch});
    await dispatch("dispatchMouseEvent", {type: "mouseReleased", button: "right", buttons: 0, clickCount: 1, ...brightSwatch});
    assert.equal(await evalInEditor("document.querySelector('#big5-split-colour-studio button[aria-label^=\"F3 ·\"]').disabled"), true);
    await key("r");
    assert.equal(await evalInEditor("document.querySelector('#big5-split-colour-studio button[aria-label^=\"F1 ·\"]').getAttribute('aria-pressed')"), "true",
        "Studio Reverse shortcut respects the bright-background restriction");
    await evalInEditor("document.querySelector('#big5-split-colour-studio button[aria-label=\"Left foreground 3\"]').focus()");
    await key("ArrowDown", []);
    assert.equal(await evalInEditor("document.activeElement.getAttribute('aria-label')"), "Left foreground 4");
    await key(" ", []);
    assert.equal(await evalInEditor("document.activeElement.getAttribute('aria-pressed')"), "true");
    await key("r");
    await evalInEditor("document.querySelector('#big5-split-colour-studio footer button').focus()");
    await key("ArrowRight", []);
    assert.equal(await evalInEditor("document.activeElement.textContent"), "Apply");
    await key("Enter", []);
    assert.deepEqual((await snapshot(win)).state.cells.slice(3, 5).map(({fg, bg}) => [fg, bg]), [[0, 4], [0, 7]]);
    assert.equal(await evalInEditor("document.activeElement.id"), "big5-text-input");
    await key("z");
    assert.deepEqual((await snapshot(win)).state, placedState);
    await key("z");
    debuggerSession.detach();
    await nativeHistoryKey("Z", 32);
    await nativeHistoryKey(process.platform === "darwin" ? "Z" : "Y", 93, process.platform === "darwin" ? [modifier, "shift"] : [modifier]);
    await evalInEditor(`require(${controller}).ready.then(async ui => {
        await ui.command({type: "select", x: 2, y: 0});
        document.getElementById("big5-open-split-colour-studio").click();
    })`);
    assert.equal(await evalInEditor("document.getElementById('big5-split-colour-studio').open"), true);
    await evalInEditor(`require(${controller}).ready.then(ui =>
        ui.session.dispatch({type: "new", confirm: () => "discard"}).then(({ok}) => ok))`);
    await idle(win);
    assert.equal(await evalInEditor("document.getElementById('big5-split-colour-studio').open"), false, "Document activation closes the old character preview");
    console.log("PASS: trusted drawing shortcuts, focus, gesture admission, typing, and Undo/Redo");
}

module.exports = {run};
