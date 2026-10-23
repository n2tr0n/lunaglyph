const assert = require("node:assert/strict");
const {createTypingPalette} = require("../../app/big5/typing-palette");

async function run() {
    const root = document.createElement("div"); root.id = "big5-typing-palette"; document.body.append(root);
    const palette = ["000000", "aa0000", "00aa00", "aaaa00", "0000aa", "aa00aa", "00aaaa", "aaaaaa", "555555", "ff5555", "55ff55", "ffff55", "5555ff", "ff55ff", "55ffff", "ffffff"];
    const events = [], feedback = []; let allowed = true;
    const view = createTypingPalette({root, palette, isAllowed: () => allowed,
        onChange: colors => events.push({...colors}), onFeedback: message => feedback.push(message)});
    const swatches = [...root.querySelectorAll("[data-typing-color]")];
    assert.equal(swatches.length, 16);
    assert.deepEqual(swatches.slice(0, 8).map(button => button.dataset.typingColor), ["0","1","2","3","4","5","6","7"]);
    assert.deepEqual(swatches.slice(8).map(button => button.dataset.typingColor), ["8","9","10","11","12","13","14","15"]);
    assert.deepEqual([swatches[0].getBoundingClientRect().width, swatches[0].getBoundingClientRect().height], [24, 24]);
    assert.equal(swatches[0].getBoundingClientRect().left, swatches[7].getBoundingClientRect().left, "indices 0–7 occupy the left column");
    assert.equal(swatches[8].getBoundingClientRect().left, swatches[15].getBoundingClientRect().left, "indices 8–15 occupy the right column");
    assert.ok(swatches[8].getBoundingClientRect().left > swatches[0].getBoundingClientRect().left, "right column is beside the first");
    assert.equal(swatches[8].getBoundingClientRect().top, swatches[0].getBoundingClientRect().top, "both columns start on the same row");
    assert.ok(swatches[1].getBoundingClientRect().top > swatches[0].getBoundingClientRect().top, "indices advance down each column");
    assert.deepEqual(swatches.map(button => getComputedStyle(button).borderWidth), Array(16).fill("0px"), "palette swatches have no distracting borders");
    for (const [left, right] of [[0, 8], [1, 9], [2, 10], [3, 11], [4, 12], [5, 13], [6, 14], [7, 15]]) {
        assert.equal(swatches[left].getBoundingClientRect().right, swatches[right].getBoundingClientRect().left, "adjacent columns have no horizontal gap");
    }
    for (const [upper, lower] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [14, 15]]) {
        assert.equal(swatches[upper].getBoundingClientRect().bottom, swatches[lower].getBoundingClientRect().top, "adjacent rows have no vertical gap");
    }
    assert.equal(getComputedStyle(swatches[13]).backgroundColor, "rgb(255, 85, 255)", "swatch color matches the configured palette value");
    const fg = root.querySelector("#big5-typing-fg"), bg = root.querySelector("#big5-typing-bg");
    assert.equal(fg.dataset.colorIndex, "7"); assert.equal(bg.dataset.colorIndex, "0");
    assert.equal(fg.getAttribute("role"), "img"); assert.match(fg.getAttribute("aria-label"), /Foreground color 7/);
    assert.match(bg.getAttribute("aria-label"), /Background color 0/);
    assert.equal(swatches[0].getAttribute("aria-describedby"), root.querySelector(".big5-typing-palette-hint").id);
    assert.equal(getComputedStyle(fg).backgroundColor, "rgb(170, 170, 170)");
    assert.ok(fg.getBoundingClientRect().left < bg.getBoundingClientRect().left, "foreground preview overlaps in front of background preview");
    assert.ok(fg.getBoundingClientRect().top < bg.getBoundingClientRect().top, "foreground preview is upper-left of background preview");
    assert.equal(getComputedStyle(fg).borderWidth, "1px", "foreground preview border remains unchanged");
    assert.equal(getComputedStyle(bg).borderWidth, "1px", "background preview border remains unchanged");
    swatches[3].dispatchEvent(new MouseEvent("mousedown", {button: 0, bubbles: true, cancelable: true}));
    assert.deepEqual(events.at(-1), {fg: 3, bg: 0});
    swatches[2].dispatchEvent(new MouseEvent("mousedown", {button: 0, ctrlKey: true, bubbles: true, cancelable: true}));
    assert.deepEqual(events.at(-1), {fg: 3, bg: 2});
    const beforeInvalid = events.length;
    swatches[9].dispatchEvent(new MouseEvent("mousedown", {button: 2, bubbles: true, cancelable: true}));
    assert.equal(events.length, beforeInvalid); assert.equal(feedback.length, 1); assert.match(feedback[0], /background colors 0–7/i);
    swatches[4].dispatchEvent(new MouseEvent("mousedown", {button: 0, bubbles: true, cancelable: true}));
    swatches[6].dispatchEvent(new MouseEvent("mousedown", {button: 0, ctrlKey: true, bubbles: true, cancelable: true}));
    assert.deepEqual(events.slice(-2), [{fg: 4, bg: 2}, {fg: 4, bg: 6}], "rapid changes capture each complete local color pair");
    view.update({colors: {fg: 12, bg: 3}}); assert.equal(events.length, 4); assert.deepEqual(view.getColors(), {fg: 12, bg: 3});
    assert.equal(swatches[12].classList.contains("selected_fg"), true); assert.equal(swatches[3].classList.contains("selected_bg"), true);
    assert.equal(getComputedStyle(swatches[12]).backgroundSize, "24px 24px", "48px selection artwork is scaled to fit the 24px foreground swatch");
    assert.equal(getComputedStyle(swatches[3]).backgroundSize, "24px 24px", "background selection artwork fits its swatch too");
    view.update({disabled: true}); const count = events.length; swatches[1].click();
    swatches[1].dispatchEvent(new MouseEvent("mousedown", {button: 0, bubbles: true, cancelable: true})); assert.equal(events.length, count);
    view.update({disabled: false}); allowed = false; swatches[1].click(); assert.equal(events.length, count);
    allowed = true; swatches[15].click(); assert.deepEqual(events.at(-1), {fg: 15, bg: 3}, "keyboard-style/programmatic primary click selects all foreground indices");
    swatches[1].dispatchEvent(new MouseEvent("click", {ctrlKey: true, detail: 0})); assert.deepEqual(events.at(-1), {fg: 15, bg: 1});
    const rightStart = events.length;
    swatches[5].dispatchEvent(new MouseEvent("mousedown", {button: 2, cancelable: true}));
    swatches[5].dispatchEvent(new MouseEvent("click", {button: 2, detail: 1}));
    const context = new MouseEvent("contextmenu", {button: 2, cancelable: true}); swatches[5].dispatchEvent(context);
    assert.equal(context.defaultPrevented, true); assert.equal(events.length, rightStart + 1, "one right gesture submits one background choice");
    assert.deepEqual(view.getColors(), {fg: 15, bg: 5});
    view.update({colors: {fg: 5, bg: 5}});
    assert.ok(swatches[5].classList.contains("selected_fg") && swatches[5].classList.contains("selected_bg"), "same swatch can indicate both selected channels");
    const stale = swatches[0], beforeDispose = events.length; view.dispose(); stale.click();
    stale.dispatchEvent(new MouseEvent("mousedown", {button: 0}));
    assert.equal(root.childElementCount, 0); assert.equal(events.length, beforeDispose);
    return "PASS: typing palette layout, color selection, accessibility, gating and disposal";
}
module.exports = {run};
