const assert = require('node:assert/strict');
function bottomWarnings(document, afterId = 0) {
    return [...document.querySelectorAll('#big5-notification-list [data-severity="warning"]')]
        .filter(node => Number(node.dataset.notificationId) > afterId).map(node => node.querySelector('span'))
        .map(node => node.textContent.replace(/^Warning: /, ''));
}
function assertSourceArrival(document, diagnostics, afterId = 0) {
    assert.deepEqual(bottomWarnings(document, afterId), diagnostics, 'source diagnostics arrive as bottom warnings');
    assert.equal(document.getElementById('big5-source-warnings'), null, 'no legacy toolbar warning list');
}
module.exports = {bottomWarnings, assertSourceArrival};
