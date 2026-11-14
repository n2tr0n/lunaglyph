const test = require("node:test");
const assert = require("node:assert/strict");
const {spawnSync} = require("node:child_process");
const path = require("node:path");

const validate = (...args) => require("../electron/test-process-result").validateProcessResult(...args);
const marker = "PASS: mode complete";
const child = (source, options = {}) => spawnSync(process.execPath, ["-e", source], {encoding: "utf8", ...options});

test("accepts only a clean child with its one complete terminal marker line", () => {
    const result = child(`console.log(${JSON.stringify(marker)})`);
    assert.equal(result.status, 0);
    assert.equal(validate(result, marker), result);
});

test("rejects an unsuccessful child even when it printed completion", () => {
    const result = child(`console.log(${JSON.stringify(marker)}); process.exitCode = 4`);
    assert.throws(() => validate(result, marker), /status/);
});

test("rejects a missing, wrong-mode, substring, or duplicate completion line", () => {
    for (const output of ["ordinary output\n", "PASS: other mode complete\n", `prefix ${marker}\n`, `${marker}\n${marker}\n`]) {
        const result = {status: 0, signal: null, error: null, stdout: output};
        assert.throws(() => validate(result, marker), /exactly one/);
    }
});

test("rejects process signals", () => {
    const result = child(`process.kill(process.pid, "SIGTERM")\nconsole.log(${JSON.stringify(marker)})`);
    assert.equal(result.signal, "SIGTERM");
    assert.throws(() => validate(result, marker), /signal/);
});

test("rejects bounded spawn timeouts, including status-zero timeout results", () => {
    const timedOut = child("setTimeout(() => {}, 1000)", {timeout: 25});
    assert.ok(timedOut.error);
    assert.throws(() => validate(timedOut, marker), /error/);
    assert.throws(() => validate({status: 0, signal: null, error: new Error("spawnSync timed out"), stdout: marker}, marker), /error/);
});

test("rejects null and nonzero status", () => {
    assert.throws(() => validate({status: null, signal: null, error: null, stdout: marker}, marker), /status/);
    assert.throws(() => validate({status: 2, signal: null, error: null, stdout: marker}, marker), /status/);
});
