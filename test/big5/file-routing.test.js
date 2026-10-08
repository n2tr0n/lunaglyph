const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
test('routes only case-insensitive ANSI sources and editable projects', () => {
    const {classifyFile} = require('../../app/file-routing');
    for (const [file, kind] of [['art.ANS', 'ansi'], ['work.Mb5', 'project']]) {
        assert.deepEqual(classifyFile(file), {path: path.resolve(file), kind});
    }
    for (const file of ['a.txt', 'a.bin', 'a', 'a.ans.bak']) assert.throws(() => classifyFile(file), {code: 'UNSUPPORTED_FORMAT'});
});
test('rejects malformed paths without coercion or silent filtering', () => {
    const {classifyFile} = require('../../app/file-routing');
    for (const file of [null, undefined, 1, {}, [], '', '   ', 'a\0.ans', 'x'.repeat(4097)]) {
        assert.throws(() => classifyFile(file), {code: 'INVALID_PATH'});
    }
});
