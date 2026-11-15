const assert = require('node:assert/strict');
// Test-only migration of former independent-left controls to real sidebar input.
// All actions use visible artist controls; there is no production state setter.
async function changeDrawingControl(id, value, {root = document, idle, wait = true} = {}) {
    if (!idle) idle = () => require('../../app/big5/controller').ready.then(ui => ui.idle());
    id = id.replace(/^#/, '');
    if (!id.startsWith('big5-drawing-')) return false;
    const suffix = id.slice('big5-drawing-'.length);
    const reachable = node => { assert.ok(node && !node.disabled && !node.closest('[hidden]'), `Artist can use ${id}`); return node; };
    if (suffix === 'split') {
        const node = reachable(root.querySelector('#big5-drawing-split'));
        if ((node.getAttribute('aria-pressed') === 'true') !== value) node.click();
    } else if (suffix.startsWith('left-')) {
        const node = reachable(document.querySelector(`[data-typing-color="${value}"]`));
        node.dispatchEvent(new MouseEvent('click', {ctrlKey: suffix === 'left-bg'}));
    } else if (suffix.startsWith('right-')) {
        reachable(root.querySelector(`#${id}`)).click();
        reachable(root.querySelector(`[data-draw-color="${value}"]`)).click();
    } else return false;
    if (wait) await idle();
    return true;
}
const splitEnabled = (root = document) => root.querySelector('#big5-drawing-split').getAttribute('aria-pressed') === 'true';
const rightIndex = (channel, root = document) => root.querySelector(`#big5-drawing-right-${channel}`).dataset.colorIndex;
async function setColorizeChannels(fg, bg, {family = 'draw', root = document, idle, wait = true} = {}) {
    if (!idle) idle = () => require('../../app/big5/controller').ready.then(ui => ui.idle());
    for (const [channel, value] of [['fg', fg], ['bg', bg]]) {
        const node = root.querySelector(`#big5-${family}-paint-${channel}`);
        assert.ok(node && !node.disabled && !node.closest('[hidden]'), `Visible ${family} ${channel} channel`);
        if ((node.getAttribute('aria-pressed') === 'true') !== value) {
            node.click();
            // Every mask intent owns a generation. Settle sequential changes to
            // avoid the second click retiring the first before it can apply.
            if (wait) await idle();
        }
    }
    if (wait) await idle();
}
module.exports = {changeDrawingControl, splitEnabled, rightIndex, setColorizeChannels};
