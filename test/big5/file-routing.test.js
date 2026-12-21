const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
test('routes only case-insensitive ANSI artwork', () => {
    const {classifyFile} = require('../../app/file-routing');
    for (const file of ['art.ANS', 'art.ans']) {
        assert.deepEqual(classifyFile(file), {path: path.resolve(file), kind: 'ansi'});
    }
    for (const file of ['work.Mb5', 'a.txt', 'a.bin', 'a', 'a.ans.bak']) assert.throws(() => classifyFile(file), {code: 'UNSUPPORTED_FORMAT'});
});
test('rejects malformed paths without coercion or silent filtering', () => {
    const {classifyFile} = require('../../app/file-routing');
    for (const file of [null, undefined, 1, {}, [], '', '   ', 'a\0.ans', 'x'.repeat(4097)]) {
        assert.throws(() => classifyFile(file), {code: 'INVALID_PATH'});
    }
});
