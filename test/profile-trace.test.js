const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {createTraceRecorder} = require('../scripts/profile-trace');

function fixture(overrides = {}) {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'moeb5-trace-unit-'));
    const messages = [], calls = [], timers = new Set();
    const contentTracing = {
        async startRecording(config) { calls.push(['start', config]); },
        async stopRecording(file) { calls.push(['stop', file]); fs.writeFileSync(file, '{"traceEvents":[]}'); return file; },
        ...overrides
    };
    const recorder = createTraceRecorder({directory, contentTracing, report: message => messages.push(message),
        schedule: callback => {timers.add(callback); return callback;}, cancel: callback => timers.delete(callback)});
    return {directory, messages, calls, timers, recorder};
}

test('manual captures reserve distinct files and leave earlier traces untouched', async () => {
    const f = fixture(), owner = {};
    assert.deepEqual(fs.readdirSync(f.directory), [], 'Startup must not record or allocate a trace');
    await f.recorder.toggle(owner); await f.recorder.toggle(owner);
    const first = f.messages.find(message => message.startsWith('PROFILE TRACE SAVED ')).slice('PROFILE TRACE SAVED '.length);
    fs.writeFileSync(first, 'keep the first trace exactly');
    await f.recorder.toggle(owner); await f.recorder.toggle(owner);
    const files = f.messages.filter(message => message.startsWith('PROFILE TRACE SAVED ')).map(message => message.slice('PROFILE TRACE SAVED '.length));
    assert.equal(files.length, 2); assert.notEqual(files[0], files[1]);
    assert.equal(fs.readFileSync(first, 'utf8'), 'keep the first trace exactly');
    assert.equal(f.timers.size, 0, 'Stopping cancels the automatic stop timer');
});

test('automatic cap saves a recording without enabling screenshots or unbounded buffering', async () => {
    const f = fixture();
    await f.recorder.toggle({});
    const config = f.calls[0][1];
    assert.equal(config.recording_mode, 'record-until-full');
    assert.equal(config.trace_buffer_size_in_kb, 32768);
    assert.deepEqual(config.excluded_categories, ['*']);
    assert.equal(config.included_categories.includes('disabled-by-default-devtools.screenshot'), false);
    await [...f.timers][0]();
    assert.equal(f.messages.filter(message => message.startsWith('PROFILE TRACE SAVED ')).length, 1);
    assert.equal(f.timers.size, 0);
});

test('repeated toggles while starting or stopping do not start overlapping recordings', async () => {
    let allowStart, allowStop;
    const f = fixture({startRecording() {return new Promise(resolve => {allowStart=resolve;});},
        stopRecording(file) {return new Promise(resolve => {allowStop=() => {fs.writeFileSync(file, '{}');resolve(file);};});}});
    const owner = {}, start = f.recorder.toggle(owner), repeatedStart = f.recorder.toggle(owner);
    allowStart(); await Promise.all([start, repeatedStart]);
    assert.equal(f.messages.filter(message => message.startsWith('PROFILE TRACE STARTED')).length, 1);
    const stop = f.recorder.toggle(owner), repeatedStop = f.recorder.toggle(owner);
    allowStop(); await Promise.all([stop, repeatedStop]);
    assert.equal(f.messages.filter(message => message.startsWith('PROFILE TRACE SAVED ')).length, 1);
});

test('closing the owning document during startup waits for start before requesting stop', async () => {
    let allowStart;
    const f = fixture({startRecording() {return new Promise(resolve => {allowStart=resolve;});}});
    const owner = {}, start = f.recorder.toggle(owner), stop = f.recorder.stop(owner);
    await f.recorder.stop({});
    allowStart(); await Promise.all([start, stop]);
    assert.equal(f.messages.filter(message => message.startsWith('PROFILE TRACE SAVED ')).length, 1);
    assert.equal(f.timers.size, 0);
});

test('failed start reports an error, never claims a saved trace, and requires a fresh launch', async () => {
    const f = fixture({async startRecording() {throw Error('start rejected');}});
    await f.recorder.toggle({}); await f.recorder.toggle({});
    assert.equal(f.messages.filter(message => message.startsWith('PROFILE TRACE ERROR')).length, 1);
    assert.equal(f.messages.some(message => message.startsWith('PROFILE TRACE SAVED')), false);
    assert.equal(f.timers.size, 0);
});

test('failed stop reports an error, cancels the timer and does not signal success or restart', async () => {
    const f = fixture({async stopRecording() {throw Error('write rejected');}});
    const owner = {};
    await f.recorder.toggle(owner); await f.recorder.toggle(owner); await f.recorder.toggle(owner);
    assert.equal(f.messages.filter(message => message.startsWith('PROFILE TRACE ERROR')).length, 1);
    assert.equal(f.messages.some(message => message.startsWith('PROFILE TRACE SAVED')), false);
    assert.equal(f.messages.filter(message => message.startsWith('PROFILE TRACE STARTED')).length, 1);
    assert.equal(f.timers.size, 0);
});

for (const kind of ['empty', 'missing']) test(`a resolved stop with a ${kind} file is not a successful capture`, async () => {
    const f = fixture({async stopRecording(file) {
        if (kind === 'empty') fs.writeFileSync(file, '');
        return file;
    }});
    const owner = {};
    await f.recorder.toggle(owner); await f.recorder.toggle(owner); await f.recorder.toggle(owner);
    assert.equal(f.messages.filter(message => message.startsWith('PROFILE TRACE ERROR')).length, 1);
    assert.equal(f.messages.some(message => message.startsWith('PROFILE TRACE SAVED')), false);
    assert.equal(f.messages.filter(message => message.startsWith('PROFILE TRACE STARTED')).length, 1);
    assert.equal(f.timers.size, 0);
});
